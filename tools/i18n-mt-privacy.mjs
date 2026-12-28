// Adds Vietnamese and Simplified Chinese articles to public/privacy.html, machine-translated
// from the English article (text nodes + translatable attributes). Run: node tools/i18n-mt-privacy.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { translateAll, saveCache } from './mt-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const FILE = path.join(ROOT, 'public', 'privacy.html');
const html = await readFile(FILE, 'utf8');

const articles = [...html.matchAll(/<article\b[\s\S]*?<\/article>/g)].map((m) => m[0]);
const enArt = articles.find((a) => /id="en"/.test(a.slice(0, 400)));
if (!enArt) throw new Error('English article not found');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// ---- collect every translatable string ------------------------------------------------------------------
// NOTE: 'value' is NOT translated (radio values idea/farm/copy/other are data, not words).
const ATTRS = ['aria-label', 'placeholder', 'title', 'data-title', 'alt'];
const strings = [];
const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g;
let m;
while ((m = re.exec(enArt))) {
  const tok = m[0];
  if (tok.startsWith('<!--') || tok.startsWith('</') || /^<\?[a-z]/.test(tok) || !tok.startsWith('<') === false && tok.startsWith('<')) {
    if (tok.startsWith('<') && !tok.startsWith('</') && !tok.startsWith('<!--')) {
      for (const am of tok.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
        if (ATTRS.includes(am[1])) {
          const raw = unesc(am[2]);
          if (raw.trim() && /[A-Za-z]{2,}/.test(raw)) strings.push(raw);
        }
      }
    }
    continue;
  }
  const raw = unesc(tok);
  if (raw.trim() && /[A-Za-z]{2,}/.test(raw)) strings.push(raw);
}
const uniq = [...new Set(strings)];
console.log(`${uniq.length} unique strings`);

// ---- translate --------------------------------------------------------------------------------------------
const maps = {};
for (const l of ['vi', 'zh']) {
  maps[l] = await translateAll(uniq, l);
  console.log(`${l}: done`);
}

const enTitle = unesc(enArt.match(/data-title="([^"]*)"/)[1]);

// ---- rebuild an article for each language -----------------------------------------------------------------
function buildArticle(lang, tag) {
  const map = maps[lang];
  const tr = (s) => map.get(s) ?? s;
  let res = '';
  const re2 = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g;
  let mm;
  while ((mm = re2.exec(enArt))) {
    const tok = mm[0];
    if (tok.startsWith('<!--') || tok.startsWith('</') || /^<\?[a-z]/.test(tok)) { res += tok; continue; }
    if (tok.startsWith('<')) {
      res += tok.replace(/([a-zA-Z-]+)="([^"]*)"/g, (whole, name, val) => {
        const raw = unesc(val);
        if (ATTRS.includes(name) && raw.trim() && /[A-Za-z]{2,}/.test(raw)) return `${name}="${esc(tr(raw))}"`;
        return whole;
      });
    } else {
      const raw = unesc(tok);
      if (!raw.trim() || !/[A-Za-z]{2,}/.test(raw)) { res += tok; continue; }
      const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
      const core = raw.slice(lead.length, raw.length - trail.length);
      res += lead + esc(tr(core)) + trail;
    }
  }
  const langTag = tag === 'zh' ? 'zh-CN' : tag;
  return res
    .replace(/id="en"/, `id="${tag}"`)
    .replace(/lang="en"/, `lang="${langTag}"`)
    .replace(/data-lang="en"/g, `data-lang="${tag}"`)
    .replace(/aria-labelledby="en-title"/, `aria-labelledby="${tag}-title"`)
    .replace(/id="en-title"/, `id="${tag}-title"`)
    .replace(/data-title="[^"]*"/, `data-title="${esc(tr(enTitle))}"`)
    // element ids the labels/descriptions point at must be unique per article
    .replace(/\bid="en-/g, `id="${tag}-`)
    .replace(/\bfor="en-/g, `for="${tag}-`)
    .replace(/aria-describedby="en-/g, `aria-describedby="${tag}-`)
    .replace(/aria-labelledby="en-/g, `aria-labelledby="${tag}-`);
}

const viArt = buildArticle('vi', 'vi');
const zhArt = buildArticle('zh', 'zh');

// ---- insert into the page -------------------------------------------------------------------------------
const navAdd = '      <a href="?lang=vi" lang="vi" hreflang="vi" data-lang="vi">Tiếng Việt</a>\n' +
  '      <a href="?lang=zh" lang="zh" hreflang="zh" data-lang="zh">简体中文</a>\n';
let out1 = html.replace(/<a href="\?lang=bg"[^\n]*<\/a>\n/, (x) => x + navAdd);
const ins = '\n<!-- ================================================ VIETNAMESE =============================================== -->\n' + viArt +
  '\n\n<!-- ================================================ 简体中文 =============================================== -->\n' + zhArt + '\n';
out1 = out1.replace(/<\/main>/, ins + '</main>');
await writeFile(FILE, out1);
await saveCache();
console.log('privacy.html updated');
