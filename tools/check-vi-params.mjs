// Compare vi catalog keys/params against en for a given area file.
const file = process.argv[2];
const en = (await import('../public/js/i18n/en/' + file)).default;
const vi = (await import('../public/js/i18n/vi/' + file)).default;
const params = (v) => {
  const collect = (s) => { const m = s.match(/\{[^}]+\}/g); return m ? m.sort().join(',') : ''; };
  if (typeof v === 'string') return collect(v);
  if (v && typeof v === 'object') return Object.values(v).map(collect).sort().join('|');
  return '';
};
let bad = 0;
for (const k of Object.keys(vi)) {
  if (!(k in en)) { console.log('EXTRA', k); bad++; continue; }
  if (params(en[k]) !== params(vi[k])) { console.log('PARAM', k, 'EN:', params(en[k]), 'VI:', params(vi[k])); bad++; }
}
for (const k of Object.keys(en)) if (!(k in vi)) { console.log('MISSING', k); bad++; }
console.log(file, 'en:', Object.keys(en).length, 'vi:', Object.keys(vi).length, 'bad:', bad);
