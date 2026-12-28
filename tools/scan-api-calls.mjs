import fs from 'node:fs';
import path from 'node:path';
const hits = new Set();
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!['node_modules', 'i18n', 'data'].includes(e.name)) walk(p); continue; }
    if (!e.name.endsWith('.js')) continue;
    const s = fs.readFileSync(p, 'utf8');
    for (const m of s.matchAll(/['"`](\/api\/[^'"`\s]+)['"`]/g)) hits.add(m[1]);
    for (const m of s.matchAll(/\.api\('([^']+)'\)/g)) hits.add('api-call:' + m[1]);
    for (const m of s.matchAll(/fetch\(([^)]{0,80})/g)) { const x = m[1]; if (/api|farm/i.test(x)) hits.add('fetch:' + x.slice(0, 70)); }
  }
}
walk('public/js');
console.log([...hits].sort().join('\n'));
