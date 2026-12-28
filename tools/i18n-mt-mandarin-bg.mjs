// One-off: machine-translate en/mandarin.js -> bg/mandarin.js (Bulgarian is not in TL of mt-lib,
// so pass the raw gtx code).   node tools/i18n-mt-mandarin-bg.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { translateAll } from './mt-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const en = (await import(pathToFileURL(path.join(ROOT, 'public/js/i18n/en/mandarin.js')).href)).default;
const strings = Object.values(en);
const map = await translateAll(strings, 'bg', { log: (m) => console.log(m) });
const out = {};
for (const [k, v] of Object.entries(en)) out[k] = map.get(v) ?? v;
const dir = path.join(ROOT, 'public/js/i18n/bg');
await mkdir(dir, { recursive: true });
const body = Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n');
await writeFile(path.join(dir, 'mandarin.js'),
  `// bg catalog, area 'mandarin': machine-translated from en/mandarin.js (tools/i18n-mt-mandarin-bg.mjs). Same keys and {params}.\nexport default {\n${body}\n};\n`);
console.log('wrote bg/mandarin.js');
