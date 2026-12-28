// Roadmap1095Manager — Lộ trình 1.095 bài học (3 năm) của Yêu Tiếng Trung, port sang Mandarin Bloom.
// Nguồn: public/roadmap/chunk-NN.json do tools/build-roadmap-chunks.mjs sinh từ
// yeutiengtrung/lesson-data/extracted (mỗi bài ~2KB slim). Lazy-load theo cụm 30 bài,
// cache trong phiên — game khởi động tức thì, chỉ tải cụm chứa bài đang học.
//
// Mỗi "Cấp game" = 1 bài học: mọi nội dung trong nông trại (thẻ từ, quiz, vẽ nét,
// hội thoại) chỉ xoay quanh vocab/dialogue của bài hiện tại + tối đa ~20% từ SRS cũ.
// Tiến độ nằm trong progress.roadmap { level, gate, review } — tách theo pid (co-op an toàn).

const BASE = '/roadmap';
const CHUNK = 30;
const TOTAL = 1095;

const chunkCache = new Map();   // chunkNo -> Promise<days[]>
let manifestPromise = null;

function fetchJson(url) {
  return fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`roadmap ${r.status}`))));
}

/** manifest.json: meta nhẹ của 1095 bài (id, theme, tháng/tuần, band, số từ) cho HUD + gate. */
export function manifest() {
  manifestPromise ??= fetchJson(`${BASE}/manifest.json`).catch((e) => { manifestPromise = null; throw e; });
  return manifestPromise;
}

/** Nạp cụm 30 bài chứa ngày `day` (1..1095); cache promise theo cụm. */
export function chunkOf(day) {
  const n = Math.min(Math.max(1, Math.ceil(day / CHUNK)), Math.ceil(TOTAL / CHUNK));
  if (!chunkCache.has(n)) {
    chunkCache.set(n, fetchJson(`${BASE}/chunk-${String(n).padStart(2, '0')}.json`)
      .then((j) => j.days ?? []).catch((e) => { chunkCache.delete(n); throw e; }));
  }
  return chunkCache.get(n);
}

/** Một bài học đầy đủ (slim). null nếu lỗi mạng. */
export async function day(dayId) {
  const n = Math.min(Math.max(1, dayId | 0), TOTAL);
  const days = await chunkOf(n);
  return days.find((d) => d.d === n) ?? days[0] ?? null;
}

/** Meta nhanh từ manifest (không cần tải chunk). */
export async function metaOf(dayId) {
  const m = await manifest();
  return m[dayId - 1] ?? null;
}

// ---- nội dung đầy đủ của 1 bài (exercises/deep_sections/…) — lazy theo ngày ----------------------
const dayCache = new Map();   // dayId -> Promise<fullDay|null>

/** Bài học FULL (~30-50KB): exercises, deep_sections, srs_review, pinyin_focus, strokes,
 *  radicals, grammar_points, objectives, summary… fetch /roadmap/days/day-NNNN.json 1 lần/ngày. */
export function dayFull(dayId) {
  const n = Math.min(Math.max(1, dayId | 0), TOTAL);
  if (!dayCache.has(n)) {
    dayCache.set(n, fetchJson(`${BASE}/days/day-${String(n).padStart(4, '0')}.json`)
      .catch((e) => { dayCache.delete(n); throw e; }));
  }
  return dayCache.get(n);
}

// ---- chuẩn hóa sang shape từ vựng của pool (dùng chung poolQuestion/recordAnswer/SRS) ---------

/** Từ của bài `d` -> word objects {id, hanzi, pinyin, meaning, level, lessonDay}.
 *  id `rm<day>:<hanzi>` để wordStates/SRS nhận diện theo bài; level = band (1..9) cho LEVEL_KINDS. */
export function wordsOf(d, fallbackDays = []) {
  const src = (d?.v?.length ? d.v : fallbackDays.flatMap((x) => x.v ?? [])).filter((w) => w?.[0]);
  const seen = new Set();
  const out = [];
  for (const [hanzi, pinyin, meaning, strokes] of src) {
    if (seen.has(hanzi)) continue;
    seen.add(hanzi);
    out.push({
      id: `rm${d.d}:${hanzi}`, hanzi, pinyin, meaning, strokes: strokes || 0,
      level: d.b || 1, lessonDay: d.d,
    });
  }
  return out;
}

/** Bài "ôn" (review/relax/boss… 0 từ mới): lấy từ của các bài cùng tuần trước đó (tối đa ~15). */
export async function lessonWords(d) {
  if (d?.v?.length) return wordsOf(d);
  const prev = [];
  for (let i = d.d - 1; i >= 1 && prev.length < 3; i--) {
    const pd = await day(i).catch(() => null);
    if (pd?.v?.length) prev.unshift(pd);
    if (pd && pd.wk !== d.wk) break;    // chỉ gom trong cùng tuần
  }
  return wordsOf(d, prev);
}

/** Câu hỏi hội thoại của bài: cặp line kề nhau (prompt=line k, đáp án=line k+1). */
export function dialoguePairs(d) {
  const lines = (d?.dlg ?? []).filter((l) => l?.[1]);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    pairs.push({ prompt: lines[i], answer: lines[i + 1], tag: d.t });
  }
  return pairs;
}

// ---- tiến độ cấp độ trong progress store ---------------------------------------------------------

export const ROADMAP_TOTAL = TOTAL;
export const roadLevel = (p) => Math.min(TOTAL, Math.max(1, p?.roadmap?.level ?? 1));
export const roadReview = (p) => Math.min(TOTAL, Math.max(0, p?.roadmap?.review ?? 0));
export const roadActiveDay = (p) => roadReview(p) || roadLevel(p);

export function roadGate(p, dayId) {
  return p?.roadmap?.gate?.[dayId] ?? null;
}

/** Cập nhật 1 ô tiến độ gate của bài (w=seen word, q=quiz ok, d=dialogue). Trả về progress mới. */
export function bumpRoadGate(p, dayId, field, ok) {
  const road = { ...(p.roadmap ?? { level: 1, gate: {}, review: 0 }) };
  const gate = { ...(road.gate ?? {}) };
  const g = { ...(gate[dayId] ?? { w: {}, q: { ok: 0, tot: 0 }, d: false }) };
  if (field === 'w') g.w = { ...(g.w ?? {}), [ok]: true };
  else if (field === 'q') g.q = { ok: (g.q?.ok ?? 0) + (ok ? 1 : 0), tot: (g.q?.tot ?? 0) + 1 };
  else if (field === 'd') g.d = true;
  gate[dayId] = g;
  return { ...p, roadmap: { ...road, gate } };
}

/** Tiến độ gate của bài: { words:{seen,total,pct}, quiz:{ok,tot}, dlg:bool, ready:bool }. */
export function gateStatus(p, d, words) {
  const g = roadGate(p, d.d) ?? { w: {}, q: { ok: 0, tot: 0 }, d: false };
  const total = words.length || 1;
  const seen = Object.keys(g.w ?? {}).length;
  const wordsPct = Math.min(100, Math.round((seen / total) * 100));
  const quizOk = g.q?.ok ?? 0;
  const quizTot = g.q?.tot ?? 0;
  const QUIZ_MIN = 20;
  const QUIZ_RATIO = 0.7;
  // Bài thi chốt cấp = 20 câu (levelUpChallenge) — bản thân bài thi là bằng chứng quiz,
  // nên gate chỉ còn đòi: đã xem ≥80% từ bài + (nếu có) xong hội thoại.
  const quizReady = quizTot >= QUIZ_MIN && quizOk >= Math.ceil(quizTot * QUIZ_RATIO);
  const needDlg = (d.dlg ?? []).length > 0;
  const ready = wordsPct >= 80 && (!needDlg || g.d === true);
  return { seen, total: words.length, wordsPct, quizOk, quizTot, quizReady, QUIZ_MIN, QUIZ_RATIO, needDlg, dlgDone: g.d === true, ready };
}
