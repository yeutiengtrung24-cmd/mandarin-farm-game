import fs from 'node:fs';
const f = 'public/js/i18n/bg/mandarin.js';
let s = fs.readFileSync(f, 'utf8');
// values only: strip "key": prefix per line first
const vals = s.split('\n').map((l) => l.replace(/^\s*"[^"]+":\s*/, '')).join('\n');
const count = (re) => (vals.match(re) || []).length;
console.log('values: em-dash', count(/—/g), 'inner-dquote', count(/"[^"]*"/g), 'XP', count(/\bXP\b/g), 'Lv', count(/\bLv\b/g));
s = s.replace(/\bXP\b/g, 'опит').replace(/—/g, '–');
fs.writeFileSync(f, s);
