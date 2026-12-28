// Generate public/js/i18n/{vi,zh}/text.js: the content texts (descriptions, letters, tips, feature cards...)
// machine-translated from the English content tables, keyed exactly like bg/text.js ({ family: { id: { field } } }).
// Leaves that have no English source are omitted (ctext() then shows English).   node tools/i18n-mt-text.mjs [vi|zh]
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { translateAll, TL } from './mt-lib.mjs';
import BG from '../public/js/i18n/bg/text.js';
import * as SC from '../shared/content/index.js';
import { CONTENT } from '../shared/content/index.js';
import { COLLECTIONS } from '../shared/content/collections.js';
import { TITLES } from '../shared/content/titles.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const langs = process.argv.slice(2).filter((a) => TL[a]);
const runLangs = langs.length ? langs : Object.keys(TL);

// ---- English source per (family, id) ----------------------------------------------------------------------------
const deepFind = (id) => {
  const named = (n) => {
    const t = n && typeof n === 'object' ? (n.name ?? n.title ?? n.card?.title ?? n.text ?? n.desc) : null;
    return typeof t === 'string' && t ? n : null;
  };
  const seen = new Set();
  const q = [];
  for (const v of Object.values(SC)) if (v && typeof v === 'object') q.push(v);
  for (const m of Object.values(CONTENT)) if (m instanceof Map) for (const d of m.values()) q.push(d);
  let steps = 0;
  while (q.length && steps++ < 60000) {
    const o = q.shift();
    if (!o || typeof o !== 'object' || seen.has(o)) continue;
    seen.add(o);
    if (o instanceof Map) { for (const v of o.values()) q.push(v); continue; }
    if (o.id === id) { const h = named(o); if (h) return h; }
    if (Object.hasOwn(o, id)) { const h = named(o[id]); if (h) return h; }
    for (const v of Object.values(o)) if (v && typeof v === 'object') q.push(v);
  }
  return null;
};

const findItem = (id) => {
  for (const c of COLLECTIONS ?? []) for (const it of c.items ?? []) {
    if (it?.id === id || it?.[0] === id) return { name: it.name ?? it[1] };
  }
  return null;
};

function srcFor(family, id) {
  const cm = CONTENT[family];
  if (cm instanceof Map && cm.has(id)) {
    const v = cm.get(id);
    if (family === 'expansions' && v && v.proofText === undefined) {
      const p = CONTENT.parcels?.get?.(v.parcel);
      if (p?.proofText) return { ...v, proofText: p.proofText };
    }
    return v;
  }
  if (family === 'finds') return findItem(id);
  if (family === 'titles') return TITLES.find((t) => String(t.level) === String(id)) ?? null;
  if (family === 'RELICS' || family === 'null') return (SC.RELICS ?? []).find((r) => r.id === id) ?? null;
  if (family === 'DUEL' && String(id).startsWith('kind.')) return (SC.DUEL?.kinds ?? []).find((x) => x.id === String(id).slice(5)) ?? null;
  if (family === 'FISHING' && String(id).startsWith('fish.')) {
    const f = String(id).slice(5);
    const F = SC.FISHING?.fish;
    if (Array.isArray(F)) return F.find((x) => x.id === f) ?? null;
    if (F && typeof F === 'object') return F[f] ?? F[id] ?? null;
    return null;
  }
  if (family === 'upgrades') {
    const [base, n] = String(id).split('.');
    const u = SC.UPGRADES?.[base];
    if (!u) return null;
    if (n === undefined) return u;
    return u.tiers?.[Number(n) - 1] ?? null;
  }
  if (family === 'PETS' && String(id).startsWith('kind.'))
    return SC.PETS?.kinds?.find((k) => k.id === String(id).slice(5)) ?? null;
  if (family === 'PETS' && String(id).startsWith('breed.')) {
    const b = String(id).slice(6);
    for (const k of SC.PETS?.kinds ?? []) { const hit = k.breeds?.find((x) => x.id === b); if (hit) return hit; }
    return null;
  }
  if (family === 'coats') {
    const c = [...(SC.BREEDING?.coats ?? []), ...(SC.BREEDING?.seasonCoats ?? [])].find((x) => x.id === id);
    return c ? { ...c, name: c.name ?? id } : { name: id };
  }
  if (family === 'personalities') return { name: id };
  if (family === 'specialties') {
    const x = SC.NURSERY?.specialties?.find((s) => s.id === id);
    return x ? { ...x, name: x.name ?? id } : { name: id };
  }
  if (family === 'nurseSteps') return { name: id };
  if (family === 'FAIR') {
    const sid = String(id);
    if (sid.startsWith('medal.')) return SC.FAIR?.medals?.find((x) => x.id === sid.slice(6)) ?? null;
    if (sid.startsWith('league.')) {
      const n = SC.FAIR?.league?.names?.[Number(sid.slice(7)) - 1];
      return n ? { name: n } : null;
    }
    if (sid.startsWith('npc.')) {
      const slug = sid.slice(4);
      const f = (SC.FAIR?.league?.farms ?? []).find((x) => x.toLowerCase() === slug.replace(/_/g, ' '));
      // farmer/motto are Bulgarian-only flavor: null leaves stay untranslated (no English source)
      return f ? { name: f, farmer: null, motto: null } : null;
    }
    return null;
  }
  if (family === 'FESTIVAL_PAVILION' && String(id).startsWith('tier.'))
    return SC.FESTIVAL_PAVILION?.tiers?.[Number(String(id).slice(5)) - 1] ?? null;
  if (family === 'ALMANAC' && String(id).startsWith('together.'))
    return SC.ALMANAC?.together?.templates?.find?.((x) => x.id === String(id).slice(9)) ?? null;
  if (family === 'RIBBON_WALL')
    return (SC.RIBBON_WALL ?? []).find?.((x) => x.unlock === id || x.id === id) ?? null;
  if (family === 'TUTORIAL') {
    const sid = String(id);
    if (sid.startsWith('firstUse.'))
      return SC.TUTORIAL?.firstUse?.find?.((s) => s.id === sid.slice(9)) ?? null;
    if (sid.startsWith('step.')) {
      const stepId = sid.slice(5);
      for (const k of ['start', 'fields', 'barnyard', 'together']) {
        const hit = SC.TUTORIAL?.[k]?.find?.((s) => s.id === stepId);
        if (hit) return hit;
      }
    }
    return null;
  }
  const root = SC[family];
  if (root && typeof root === 'object') {
    let node = root;
    for (const seg of String(id).split('.')) { node = node?.[seg]; if (node === undefined) break; }
    if (node !== undefined) return node;
    if (Object.hasOwn(root, id)) return root[id];
  }
  return deepFind(id);
}

const walk = (node, segs) => {
  let v = node;
  for (const s of segs) {
    if (v == null) return undefined;
    if (Array.isArray(v)) {
      const i = Number(s);
      v = Number.isInteger(i) && String(i) === s ? v[i] : v.find((x) => x && typeof x === 'object' && x.id === s);
    } else if (typeof v === 'object') v = v[s];
    else return undefined;
  }
  return v;
};
/** English twin of a bg leaf: same path; 'desc' falls back to 'text' (relics); objects give their text-ish field. */
const enLeaf = (enNode, path) => {
  let v = walk(enNode, path);
  if (v === undefined && path[path.length - 1] === 'desc') v = walk(enNode, [...path.slice(0, -1), 'text']);
  if (v && typeof v === 'object' && !Array.isArray(v)) v = v[path[path.length - 1]] ?? v.text ?? v.name ?? v.title;
  return typeof v === 'string' ? v : null;
};

// ---- collect path -> english --------------------------------------------------------------------------------------
const SEP = '';
const enByPath = new Map();   // 'fam<SEP>id<SEP>path.to.leaf' -> english string (ids may contain dots)
const missing = [];
function walkBg(node, fam, id, path, enNode) {
  if (typeof node === 'string') {
    const en = enLeaf(enNode, path);
    const key = `${fam}${SEP}${id}${SEP}${path.join('.')}`;
    if (en) enByPath.set(key, en); else missing.push(key);
    return;
  }
  if (Array.isArray(node)) { node.forEach((x, i) => walkBg(x, fam, id, [...path, String(i)], enNode)); return; }
  if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walkBg(v, fam, id, [...path, k], enNode);
}
for (const [fam, ids] of Object.entries(BG)) {
  for (const [id, node] of Object.entries(ids)) {
    const enNode = srcFor(fam, id);
    if (!enNode) { missing.push(`${fam}.${id} (no source)`); continue; }
    walkBg(node, fam, id, [], enNode);
  }
}
console.log(`${enByPath.size} leaves with English, ${missing.length} unresolved`);
if (missing.length) console.log('unresolved sample:', missing.slice(0, 30).join(' | '));

const uniq = [...new Set(enByPath.values())];

// ---- rebuild bg-shaped object with translations --------------------------------------------------------------------
const emitVal = (v, ind) => {
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => emitVal(x, ind)).join(', ')}]`;
  const pad = '  '.repeat(ind);
  const pad2 = '  '.repeat(ind + 1);
  const inner = Object.entries(v).map(([k, x]) => `${pad2}${JSON.stringify(k)}: ${emitVal(x, ind + 1)},`).join('\n');
  return `{\n${inner}\n${pad}}`;
};

for (const l of runLangs) {
  const map = await translateAll(uniq, l);
  const out = {};
  for (const [key, en] of enByPath) {
    const tr = map.get(en) ?? en;
    const segs = key.split(SEP);
    const fam = segs[0], id = segs[1];
    const rel = segs[2] ? segs[2].split('.') : [];
    if (!rel.length) { (out[fam] ??= {})[id] = tr; continue; }   // the whole node is one string
    // containers mirror BG: an array where the BG node at that position is an array
    let bgSrc = BG[fam]?.[id];
    let o = (out[fam] ??= {})[id] ??= {};
    for (let i = 0; i < rel.length - 1; i++) {
      const s = rel[i];
      const wantArr = Array.isArray(bgSrc) ? true : (bgSrc && typeof bgSrc === 'object' ? Array.isArray(bgSrc[s]) : false);
      o[s] ??= wantArr || /^\d+$/.test(rel[i + 1]) ? [] : {};
      o = o[s];
      bgSrc = bgSrc?.[s];
    }
    const last = rel[rel.length - 1];
    if (Array.isArray(o)) o[Number(last)] = tr; else o[last] = tr;
  }
  const fams = Object.entries(out).map(([f, ids]) => {
    const inner = Object.entries(ids).map(([id, node]) => `    ${JSON.stringify(id)}: ${emitVal(node, 3)},`).join('\n');
    return `  ${JSON.stringify(f)}: {\n${inner}\n  },`;
  }).join('\n');
  const dir = path.join(ROOT, 'public/js/i18n', l);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'text.js'),
    `// ${l} content texts, machine-translated from the English content tables (tools/i18n-mt-text.mjs).\n` +
    `// Shape: { [family]: { [id]: { [field]: value } } } like bg/text.js; read through i18n/names.js ctext().\nexport default {\n${fams}\n};\n`);
  console.log(`-> ${l}/text.js`);
}
