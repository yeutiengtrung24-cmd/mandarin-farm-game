// Sinh public/roadmap/chunk-*.json + manifest.json từ lesson-data/extracted của yeutiengtrung.
// Chạy 1 lần: node tools/build-roadmap-chunks.mjs [đường-dẫn-yeutiengtrung]
// Mỗi chunk = 30 bài (37 chunk). Day slim: chỉ giữ field game cần (vocab/speaking/dialogue/grammar).
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2] ?? 'C:/Users/USER/Downloads/yeutiengtrung/lesson-data/extracted';
const OUT = path.resolve(import.meta.dirname, '../public/roadmap');
const CHUNK = 30;
const TOTAL = 1095;

const bandOf = (lv) => {
  const m = /Band\s*(\d)/.exec(lv ?? '');
  return m ? Math.min(9, Number(m[1])) : 1;
};

const slimWord = (w) => [w.hanzi, w.pinyin ?? '', w.vietnamese ?? '', w.strokes ?? 0];
const slimDay = (j) => {
  const d = j.deep_sections ?? [];
  const dlg = d.find((s) => s.kind === 'dialogue');
  const gp = (j.grammar_points ?? j.grammar ?? [])
    .map((g) => (typeof g === 'string' ? g : g?.title ?? g?.rule ?? '')).filter(Boolean).slice(0, 4);
  return {
    d: j.meta.day_id,
    t: j.meta.theme ?? '',
    lv: j.meta.level ?? '',
    b: bandOf(j.meta.level),
    ty: j.meta.day_type ?? 'new',
    mo: j.meta.month ?? 1,
    wk: j.meta.week ?? 1,
    v: (j.vocab ?? []).filter((w) => w?.hanzi).map(slimWord),
    sp: (j.speaking_targets ?? []).filter((s) => s?.hanzi).map((s) => [s.hanzi, s.pinyin ?? '']).slice(0, 12),
    dlg: (dlg?.lines ?? []).filter((l) => l?.hanzi).map((l) => [l.speaker ?? '', l.hanzi, l.pinyin ?? '', l.vietnamese ?? '']).slice(0, 14),
    gp,
    ex: (j.exercises ?? []).length,
  };
};

fs.mkdirSync(OUT, { recursive: true });
const manifest = [];
for (let c = 0; c < Math.ceil(TOTAL / CHUNK); c++) {
  const days = [];
  for (let i = c * CHUNK + 1; i <= Math.min(TOTAL, (c + 1) * CHUNK); i++) {
    const f = path.join(SRC, `${String(i).padStart(4, '0')}.json`);
    if (!fs.existsSync(f)) { console.warn('missing', f); continue; }
    const day = slimDay(JSON.parse(fs.readFileSync(f, 'utf8')));
    days.push(day);
    manifest.push({ d: day.d, t: day.t, ty: day.ty, mo: day.mo, wk: day.wk, lv: day.b, nv: day.v.length });
  }
  fs.writeFileSync(path.join(OUT, `chunk-${String(c + 1).padStart(2, '0')}.json`), JSON.stringify({ days }));
  console.log(`chunk-${String(c + 1).padStart(2, '0')}.json: ${days.length} ngày`);
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest));
console.log(`manifest.json: ${manifest.length} ngày`);
