// build-stroke-chunks.mjs — sinh public/strokes/chunk-NN.json: path dữ liệu nét chữ Hán
// (makemeahanzi, viewBox 1024) cho mọi chữ Hán xuất hiện trong từng cụm 30 bài roadmap.
// Nguồn: hanzi-writer-data.json của yeutiengtrung (9565 chữ, full coverage 2999 chữ roadmap).
// Chạy lại: node tools/build-stroke-chunks.mjs [đường-dẫn-hanzi-writer-data.json]
// Mặc định đọc ../yeutiengtrung/public/data/hanzi-writer-data.json (repo anh em).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2]
  ?? join(ROOT, '..', 'yeutiengtrung', 'public', 'data', 'hanzi-writer-data.json');
const ROADMAP = join(ROOT, 'public', 'roadmap');
const OUT = join(ROOT, 'public', 'strokes');
const CHUNK = 30;

const hw = JSON.parse(readFileSync(SRC, 'utf8'));
const isHan = (ch) => ch >= '一' && ch <= '鿿';

const chunkFiles = readdirSync(ROADMAP).filter((f) => /^chunk-\d+\.json$/.test(f)).sort();
mkdirSync(OUT, { recursive: true });

let totalChars = 0, totalFiles = 0;
for (const file of chunkFiles) {
  const n = Number(file.match(/\d+/)[0]);
  const days = JSON.parse(readFileSync(join(ROADMAP, file), 'utf8')).days ?? [];
  const chars = new Set();
  for (const day of days) {
    for (const w of day.v ?? []) for (const ch of String(w[0] ?? '')) if (isHan(ch)) chars.add(ch);
    for (const l of day.dlg ?? []) for (const ch of String(l[1] ?? '')) if (isHan(ch)) chars.add(ch);
    for (const s of day.sp ?? []) for (const ch of String(s[0] ?? '')) if (isHan(ch)) chars.add(ch);
  }
  const c = {};
  for (const ch of chars) {
    const g = hw[ch];
    if (g?.strokes?.length) c[ch] = g.strokes;
  }
  const out = { c };
  writeFileSync(join(OUT, file.replace('chunk-', 'chunk-')), JSON.stringify(out));
  totalChars += Object.keys(c).length;
  totalFiles++;
}
console.log(`stroke chunks: ${totalFiles} files, ${totalChars} chars -> ${OUT}`);
