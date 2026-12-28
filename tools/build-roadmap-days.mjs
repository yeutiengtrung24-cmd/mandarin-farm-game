// Sinh public/roadmap/days/day-NNNN.json — NGUYÊN VẸN nội dung 1 bài của yeutiengtrung
// (exercises, deep_sections, srs_review, pinyin_focus, strokes, radicals, objectives, summary…).
// Khác chunk-NN.json (slim, để duyệt lộ trình): file này chỉ fetch KHI mở đúng bài đó (~30KB/lần).
// Chạy 1 lần: node tools/build-roadmap-days.mjs [đường-dẫn-yeutiengtrung]
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2] ?? 'C:/Users/USER/Downloads/yeutiengtrung/lesson-data/extracted';
const OUT = path.resolve(import.meta.dirname, '../public/roadmap/days');
const TOTAL = 1095;

fs.mkdirSync(OUT, { recursive: true });
let bytes = 0, n = 0;
for (let i = 1; i <= TOTAL; i++) {
  const src = path.join(SRC, `${String(i).padStart(4, '0')}.json`);
  if (!fs.existsSync(src)) { console.warn('missing', src); continue; }
  const raw = fs.readFileSync(src);
  fs.writeFileSync(path.join(OUT, `day-${String(i).padStart(4, '0')}.json`), raw);
  bytes += raw.length; n++;
}
console.log(`${n} ngày -> public/roadmap/days/ (${(bytes / 1048576).toFixed(1)} MB)`);
