import fs from 'node:fs';
const files = ['view-learn.js', 'view-play.js', 'view-read.js', 'view-talk.js'];
for (const f of files) {
  const p = `public/js/ui/panels/mandarin/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  const n = (s.match(/`\+\$\{[^}]*\} XP`/g) || []).length;
  s = s.replace(/`\+\$\{([^}]*)\} XP`/g, "t('mandarin.xpGain', { n: $1 })");
  fs.writeFileSync(p, s);
  console.log(f, n);
}
