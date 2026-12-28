// Fill missing 'mandarin' keys in zh/mandarin.js and bg/mandarin.js by machine-translating
// the English source (only keys absent from the target are sent to the translator).
//   node tools/i18n-mt-mandarin-fill.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { translateAll } from './mt-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const en = (await import(pathToFileURL(path.join(ROOT, 'public/js/i18n/en/mandarin.js')).href)).default;

for (const lang of ['zh', 'bg']) {
  const file = path.join(ROOT, `public/js/i18n/${lang}/mandarin.js`);
  const src = await readFile(file, 'utf8');
  const missing = Object.keys(en).filter((k) => !src.includes(`${JSON.stringify(k)}:`) && !src.includes(`'${k}':`));
  if (!missing.length) { console.log(`${lang}: nothing missing`); continue; }
  const strings = missing.map((k) => en[k]);
  const map = await translateAll(strings, lang, { log: (m) => console.log(`${lang}: ${m}`) });
  const lines = missing.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(map.get(en[k]) ?? en[k])},`).join('\n');
  const next = src.replace(/\};\s*$/, `${lines}\n};\n`);
  await writeFile(file, next);
  console.log(`${lang}: +${missing.length} keys`);
}
