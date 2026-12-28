import fs from 'node:fs';
import path from 'node:path';

const dir = 'public/js/ui/panels/mandarin';
const used = new Set();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  for (const m of s.matchAll(/t\('(mandarin\.[a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/t\(`(mandarin\.[a-zA-Z0-9_.$]+)`/g)) used.add(m[1]);
}
const en = await import('../public/js/i18n/en/mandarin.js');
const keys = new Set(Object.keys(en.default ?? en));
const staticUsed = [...used].filter((k) => !k.includes('$'));
const missing = staticUsed.filter((k) => !keys.has(k));
console.log('missing:', missing);
const dyn = [...used].filter((k) => k.includes('$'));
for (const d of dyn) {
  const pre = d.split('$')[0];
  const hits = [...keys].filter((k) => k.startsWith(pre));
  console.log(d, '->', hits.length, 'keys:', hits.slice(0, 6));
}
