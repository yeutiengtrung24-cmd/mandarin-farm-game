import fs from 'node:fs';
import zlib from 'node:zlib';
import { StaticFiles, fileOf } from '../server/static.js';
const ROOT = process.cwd();
const quiet = { info() {}, warn() {}, error() {}, log() {} };
const page = new StaticFiles({ root: ROOT, log: quiet }).indexHtml();
const urls = ['/js/main.js', ...[...String(page.body).matchAll(/<link rel="modulepreload" href="([^"]+)/g)].map((m) => m[1].split('?')[0])];
const codeOnly = (s) => s.replace(/^\s*\/\*\*?[\s\S]*?\*\/\s*$/gm, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const gz = (s) => zlib.gzipSync(s, { level: 6 }).length;
let all = 0, code = 0;
for (const u of urls) {
  const f = fileOf(ROOT, u);
  const src = fs.readFileSync(f.abs, 'utf8');
  all += gz(src);
  code += gz(codeOnly(src));
}
console.log(JSON.stringify({ gzipKB: +(all / 1024).toFixed(2), codeKB: +(code / 1024).toFixed(2), modules: urls.length }));
