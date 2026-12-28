// Shared Google gtx translation helper for the i18n MT scripts (catalogs, names, texts).
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE_FILE = path.join(ROOT, 'tools', '.mt-cache.json');
const TL = { vi: 'vi', zh: 'zh-CN' };

const cache = existsSync(CACHE_FILE) ? JSON.parse(await readFile(CACHE_FILE, 'utf8')) : {};
for (const l of Object.keys(TL)) cache[l] ??= {};
let cacheDirty = false;
export const saveCache = async () => { if (cacheDirty) { await writeFile(CACHE_FILE, JSON.stringify(cache)); cacheDirty = false; } };

const PH = /\{[^{}]*\}/g;
const paramsOf = (s) => new Set(String(s).match(PH) ?? []);
const sameParams = (a, b) => { const pb = paramsOf(b); for (const p of paramsOf(a)) if (!pb.has(p)) return false; return true; };
// gtx sometimes translates the NAME inside {…} ({name} -> {tên}), which breaks sameParams and silently keeps English.
// Mask every {param(:form)} as ⟦i⟧ before sending and restore after; ⟦i⟧ survives both vi and zh-CN.
const MASK = /⟦(\d+)⟧/g;
const maskOf = (s) => {
  const toks = [];
  const masked = String(s).replace(/\{[A-Za-z_$][\w$]*(?::[\w-]+)?\}/g, (m) => `⟦${toks.push(m) - 1}⟧`);
  return { masked, toks };
};
const unmask = (s, toks) => String(s).replace(MASK, (m, i) => toks[Number(i)] ?? m);
const sentinelsOk = (s) => { const n = (String(s).match(MASK) ?? []).length; return n === 0 || new Set(String(s).match(MASK)).size === n; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gtxOnce(texts, tl) {
  const q = texts.join('\n');
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${tl}&dt=t&q=${encodeURIComponent(q)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`gtx ${r.status}`);
  const j = await r.json();
  return j[0].map((s) => s[0]).join('');
}

async function gtxBatch(texts, tl) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const out = await gtxOnce(texts, tl);
      if (texts.length === 1) return [out];
      const parts = out.split('\n');
      return parts.length === texts.length ? parts : null;
    } catch {
      if (attempt === 3) return null;
      await sleep(800 * (attempt + 1));
    }
  }
  return null;
}

/** English strings -> Map(src -> tr) for a game language ('vi' | 'zh'); untranslated/failed keep English. */
export async function translateAll(strings, lang, { log = console.log } = {}) {
  const tlCode = TL[lang] ?? lang;
  cache[lang] ??= {};
  const todo = [...new Set(strings.filter(Boolean))];
  const out = new Map();
  // a cached value identical to the source means an earlier run failed to translate it: retry
  for (const s of todo) { const c = cache[lang]?.[s]; if (c !== undefined && c !== s) out.set(s, c); }
  const missing = todo.filter((s) => !out.has(s));
  const items = missing.map((s) => ({ s, ...maskOf(s) }));
  const batches = [];
  let cur = [], len = 0;
  for (const it of items) {
    if (it.masked.includes('\n') || it.masked.length > 1200) { if (cur.length) { batches.push(cur); cur = []; len = 0; } batches.push([it]); continue; }
    if (len + it.masked.length + 1 > 2800 && cur.length) { batches.push(cur); cur = []; len = 0; }
    cur.push(it); len += it.masked.length + 1;
  }
  if (cur.length) batches.push(cur);
  let done = 0, idx = 0;
  const CONC = 4;
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (idx < batches.length) {
      const b = batches[idx++];
      const parts = await gtxBatch(b.map((x) => x.masked), tlCode);
      if (parts) {
        for (let i = 0; i < b.length; i++) {
          const { s, toks } = b[i];
          let t = unmask(parts[i], toks);
          if (t.includes('⟦') || !sameParams(s, t) || !t.trim()) {
            const solo = await gtxBatch([b[i].masked], tlCode);
            if (solo) {
              const t2 = unmask(solo[0], toks);
              if (!t2.includes('⟦') && sameParams(s, t2) && t2.trim()) t = t2;
            }
          }
          if (!t.includes('⟦') && sameParams(s, t) && t.trim()) { out.set(s, t); cache[lang][s] = t; cacheDirty = true; }
          else { out.set(s, s); cache[lang][s] = s; cacheDirty = true; }
        }
      } else for (const { s } of b) { out.set(s, s); cache[lang][s] = s; cacheDirty = true; }
      done += b.length;
      if (done % 300 < b.length) { await saveCache(); log(`  ${tlCode}: ${done}/${missing.length}`); }
      await sleep(60);
    }
  }));
  await saveCache();
  return out;
}
export { TL };
