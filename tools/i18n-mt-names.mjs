// Generate public/js/i18n/{vi,zh}/names.js from the English content names (bg/names.js supplies the key set).
// Entries are minimal: { name } — vi/zh need no gender cases (i18n/names.js qty() uses 'count'/'clf' when present).
//   node tools/i18n-mt-names.mjs [vi|zh]
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { translateAll, TL } from './mt-lib.mjs';
import BG from '../public/js/i18n/bg/names.js';
import * as I18N from '../public/js/i18n/index.js';
import * as SC from '../shared/content/index.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const langs = process.argv.slice(2).filter((a) => TL[a]);
const runLangs = langs.length ? langs : Object.keys(TL);

// English label per bg names key ('family:id' overrides an id shared by families)
const enLabel = (key) => {
  const [fam, id] = key.includes(':') ? key.split(/:(.*)/s).filter(Boolean) : [null, key];
  let s = I18N.name(id, fam ? { family: fam } : {});
  const bare = String(id).replace(/_/g, ' ');
  if (!s || s.toLowerCase() === bare.toLowerCase()) {
    const hit = findNamed(id);
    s = hit ?? bare;
  }
  return s;
};
/** Deep-search the content exports for a node keyed `id` with a display name (features' card titles, albums...). */
const findNamed = (id) => {
  for (const r of SC.RELICS ?? []) if (r.id === id) return r.name ?? r.title;
  const seen = new Set();
  const q = [];
  for (const v of Object.values(SC)) if (v && typeof v === 'object') q.push(v);
  for (const m of Object.values(SC.CONTENT ?? {})) if (m instanceof Map) for (const d of m.values()) q.push(d);
  const named = (n) => {
    const t = n && typeof n === 'object' ? (n.name ?? n.title ?? n.card?.title ?? n.text) : null;
    return typeof t === 'string' && t ? t : null;
  };
  let steps = 0;
  while (q.length && steps++ < 40000) {
    const o = q.shift();
    if (!o || typeof o !== 'object' || seen.has(o)) continue;
    seen.add(o);
    if (o instanceof Map) { for (const v of o.values()) q.push(v); continue; }
    if (o.id === id) { const t = named(o); if (t) return t; }
    if (Object.hasOwn(o, id)) { const t = named(o[id]); if (t) return t; }
    for (const v of Object.values(o)) if (v && typeof v === 'object') q.push(v);
  }
  return null;
};

const keys = Object.keys(BG.names ?? BG);
const labels = [...new Set(keys.map(enLabel))];
console.log(`${keys.length} keys, ${labels.length} unique English labels`);

const capFirst = (s) => (s ? s[0].toLocaleUpperCase('vi') + s.slice(1) : s);

for (const l of runLangs) {
  const map = await translateAll(labels, l);
  const entries = keys.map((k) => {
    const en = enLabel(k);
    let tr = map.get(en) ?? en;
    if (l === 'vi') tr = capFirst(tr);
    return `  ${JSON.stringify(k)}: { name: ${JSON.stringify(tr)} },`;
  });
  const dir = path.join(ROOT, 'public/js/i18n', l);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'names.js'),
    `// ${l} content names, machine-translated from the English defs (tools/i18n-mt-names.mjs). Keyed like bg/names.js.\n` +
    `export const names = {\n${entries.join('\n')}\n};\n\nexport default { names };\n`);
  console.log(`-> ${l}/names.js`);
}
