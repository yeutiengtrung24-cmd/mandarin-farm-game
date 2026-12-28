// Machine-translate the English i18n catalogs into vi/ and zh/ (Google gtx endpoint, free).
//   node tools/i18n-mt.mjs            all areas, both languages
//   node tools/i18n-mt.mjs core hud   only these areas
//   node tools/i18n-mt.mjs --langs vi only Vietnamese
// Catalogs only (public/js/i18n/<lang>/<area>.js). names/text tables: tools/i18n-mt-names.mjs, i18n-mt-text.mjs.
// Resumable: translations are cached in tools/.mt-cache.json; a failed string keeps its English.
import { readdir, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { translateAll } from './mt-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const EN_DIR = path.join(ROOT, 'public/js/i18n/en');
const TL = { vi: 'vi', zh: 'zh-CN' };
const args = process.argv.slice(2);
const li = args.indexOf('--langs');
const onlyLangs = li >= 0 ? args[li + 1].split(',') : Object.keys(TL);
const onlyAreas = args.filter((a, i) => !a.startsWith('--') && i !== li + 1);

// ---- walk a catalog value: strings to translate, structure preserved -----------------------------------------
function leaves(v, fn) {
  if (typeof v === 'string') fn(v);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) leaves(x, fn);
}
function collectStrings(obj, set) {
  for (const v of Object.values(obj)) leaves(v, (s) => set.add(s));
}
function trValue(v, map) {
  if (typeof v === 'string') return map.get(v) ?? v;
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = trValue(x, map);
    return o;
  }
  return v;
}
const emitVal = (v) => (typeof v === 'string' ? JSON.stringify(v)
  : `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${emitVal(x)}`).join(', ')} }`);

const files = (await readdir(EN_DIR)).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, ''));
const areas = onlyAreas.length ? files.filter((a) => onlyAreas.includes(a)) : files;
for (const area of areas) {
  const en = (await import(pathToFileURL(path.join(EN_DIR, `${area}.js`)).href)).default;
  const strings = new Set();
  collectStrings(en, strings);
  console.log(`${area}: ${Object.keys(en).length} keys, ${strings.size} unique strings`);
  for (const l of onlyLangs) {
    const map = await translateAll([...strings], l);
    const out = {};
    for (const [k, v] of Object.entries(en)) out[k] = trValue(v, map);
    const dir = path.join(ROOT, 'public/js/i18n', l);
    await mkdir(dir, { recursive: true });
    const body = Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${emitVal(v)},`).join('\n');
    await writeFile(path.join(dir, `${area}.js`),
      `// ${l} catalog, area '${area}': machine-translated from en/${area}.js (tools/i18n-mt.mjs). Same keys and {params}.\nexport default {\n${body}\n};\n`);
    console.log(`  -> ${l}/${area}.js`);
  }
}
console.log('done');
