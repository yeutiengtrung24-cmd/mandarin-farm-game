// "Học từ vựng tăng tốc (学习加速)" — nút tăng tốc miễn phí đổi bằng một câu đố từ vựng tiếng Trung:
//   · từ vựng tra theo ID vật phẩm đang chờ (ô cây, cây ăn quả, vật nuôi, xưởng/barn); không khớp -> từ ngẫu nhiên
//   · < 3 lần trả lời đúng: Hanzi + Pinyin + âm thanh -> chọn nghĩa đúng trong 4 đáp án
//   · >= 3 lần đúng: ẩn Pinyin (chỉ Hanzi + âm thanh) -> chọn nghĩa đúng
//   · đúng: +1 thành thạo (localStorage), +1 điểm ngày; timer <= 5 phút xong ngay, dài hơn giảm 50% mỗi câu
//   · sai: rung đỏ, chọn lại hoặc "Đổi từ"
// Audio: window.speechSynthesis lang zh-CN (tự phát khi mở + nút nghe lại).
// Mọi import nặng (CROP_ZH trong mandarin-tutor, kho từ vocab-pool ~11k) đều dynamic để không phình eager graph.
import { h, ensureStylesheet, fmtDuration } from './dom.js';
import { t } from '../i18n/index.js';
import { hurryTarget } from '../../../shared/rules/actions/boosts.js';

const CSS_HREF = '/css/mandarin-tutor.css';
const LS_KEY = 'hh-vocab-hurry-v1';
const DAILY_KEY = 'hh-vocab-daily-v1';
const HSK_KEY = 'hh-vocab-hsk-v1';
const MASTERY_SHOW_PINYIN_UNTIL = 3;   // < 3 đúng: hiện Pinyin; >= 3: ẩn
const DAILY_GOAL = 10;                 // lượt học mục tiêu mỗi ngày (học không giới hạn; đủ goal -> 丰收时刻 + bonus toast)
const UNLOCK_SEEN = 8;                 // tối thiểu số từ đã gặp ở 1 cấp trước khi tính tỉ lệ mở khóa
const UNLOCK_RATIO = 0.7;              // >= 70% từ cấp hiện tại "Đã thuộc" -> mở cấp kế
// HSK 3.0: 0 nhập môn -> 1..6 -> 9 (gom HSK 7-9); khớp vocab-pool.js HSK_LEVELS
export const HSK_LEVELS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 9]);
export const hskLabel = (n) => (n === 0 ? 'HSK 0' : n === 9 ? 'HSK 7-9' : `HSK ${n}`);
const hskNext = (n) => (n === 6 ? 9 : n < 6 ? n + 1 : null);

// ---- từ vựng theo ID vật phẩm ----------------------------------------------------------------------------
// Cây trồng lấy từ CROP_ZH của mandarin-tutor (lazy import — module đó nằm ngoài eager graph).
const ANIMAL_ZH = {
  chicken: { hanzi: '鸡', pinyin: 'jī', meaning: 'Con gà' },
  cow: { hanzi: '牛', pinyin: 'niú', meaning: 'Con bò' },
  sheep: { hanzi: '羊', pinyin: 'yáng', meaning: 'Con cừu' },
  bee: { hanzi: '蜜蜂', pinyin: 'mìfēng', meaning: 'Con ong' },
  rabbit: { hanzi: '兔子', pinyin: 'tùzi', meaning: 'Con thỏ' },
  quail: { hanzi: '鹌鹑', pinyin: 'ānchún', meaning: 'Con cút' },
  pig: { hanzi: '猪', pinyin: 'zhū', meaning: 'Con lợn' },
  bison: { hanzi: '野牛', pinyin: 'yěniú', meaning: 'Bò rừng' },
  duck: { hanzi: '鸭', pinyin: 'yā', meaning: 'Con vịt' },
  goat: { hanzi: '山羊', pinyin: 'shānyáng', meaning: 'Con dê' },
  horse: { hanzi: '马', pinyin: 'mǎ', meaning: 'Con ngựa' },
  alpaca: { hanzi: '羊驼', pinyin: 'yángtuó', meaning: 'Lạc đà alpaca' },
};
const TREE_ZH = {
  apple_tree: { hanzi: '苹果树', pinyin: 'píngguǒ shù', meaning: 'Cây táo' },
  pine: { hanzi: '松树', pinyin: 'sōngshù', meaning: 'Cây thông' },
  cherry_tree: { hanzi: '樱桃树', pinyin: 'yīngtáo shù', meaning: 'Cây anh đào' },
  orange_tree: { hanzi: '橙树', pinyin: 'chéngshù', meaning: 'Cây cam' },
  pomegranate_tree: { hanzi: '石榴树', pinyin: 'shíliú shù', meaning: 'Cây lựu' },
  lemon_tree: { hanzi: '柠檬树', pinyin: 'níngméng shù', meaning: 'Cây chanh' },
  peach_tree: { hanzi: '桃树', pinyin: 'táoshù', meaning: 'Cây đào' },
  pear_tree: { hanzi: '梨树', pinyin: 'líshù', meaning: 'Cây lê' },
  cinnamon_tree: { hanzi: '肉桂树', pinyin: 'ròuguì shù', meaning: 'Cây quế' },
  plum_tree: { hanzi: '梅树', pinyin: 'méishù', meaning: 'Cây mận' },
  walnut_tree: { hanzi: '核桃树', pinyin: 'hétao shù', meaning: 'Cây óc chó' },
  olive_tree: { hanzi: '橄榄树', pinyin: 'gǎnlǎn shù', meaning: 'Cây ô liu' },
  maple_tree: { hanzi: '枫树', pinyin: 'fēngshù', meaning: 'Cây phong' },
  cocoa_tree: { hanzi: '可可树', pinyin: 'kěkě shù', meaning: 'Cây ca cao' },
  fig_tree: { hanzi: '无花果树', pinyin: 'wúhuāguǒ shù', meaning: 'Cây sung' },
  rainbow_tree: { hanzi: '彩虹树', pinyin: 'cǎihóng shù', meaning: 'Cây cầu vồng' },
};
const PLACE_ZH = {
  // nhà ở vật nuôi
  coop: { hanzi: '鸡舍', pinyin: 'jīshè', meaning: 'Chuồng gà' },
  cow_barn: { hanzi: '牛棚', pinyin: 'niúpén', meaning: 'Chuồng bò' },
  pasture: { hanzi: '牧场', pinyin: 'mùchǎng', meaning: 'Đồng cỏ' },
  beehive: { hanzi: '蜂箱', pinyin: 'fēngxiāng', meaning: 'Tổ ong' },
  hutch: { hanzi: '兔笼', pinyin: 'tùlóng', meaning: 'Chuồng thỏ' },
  quail_coop: { hanzi: '鹌鹑舍', pinyin: 'ānchún shè', meaning: 'Chuồng cút' },
  pig_pen: { hanzi: '猪圈', pinyin: 'zhūjuàn', meaning: 'Chuồng lợn' },
  bison_range: { hanzi: '野牛场', pinyin: 'yěniú chǎng', meaning: 'Chuồng bò rừng' },
  duck_pond: { hanzi: '鸭池', pinyin: 'yāchí', meaning: 'Ao vịt' },
  goat_yard: { hanzi: '羊圈', pinyin: 'yángjuàn', meaning: 'Chuồng dê' },
  stable: { hanzi: '马厩', pinyin: 'mǎjiù', meaning: 'Chuồng ngựa' },
  paddock: { hanzi: '围场', pinyin: 'wéichǎng', meaning: 'Bãi chăn thả' },
  // xưởng chế biến
  feed_mill: { hanzi: '饲料厂', pinyin: 'sīliào chǎng', meaning: 'Xưởng thức ăn' },
  mill: { hanzi: '磨坊', pinyin: 'mófáng', meaning: 'Cối xay' },
  bakery: { hanzi: '面包房', pinyin: 'miànbāofáng', meaning: 'Tiệm bánh mì' },
  sawmill: { hanzi: '锯木厂', pinyin: 'jùmù chǎng', meaning: 'Xưởng cưa gỗ' },
  dairy: { hanzi: '牛奶厂', pinyin: 'niúnǎi chǎng', meaning: 'Xưởng sữa' },
  compost_bin: { hanzi: '堆肥箱', pinyin: 'duīféi xiāng', meaning: 'Thùng ủ phân' },
  kitchen: { hanzi: '厨房', pinyin: 'chúfáng', meaning: 'Nhà bếp' },
  preserves: { hanzi: '果酱厂', pinyin: 'guǒjiàng chǎng', meaning: 'Xưởng mứt' },
  weaver: { hanzi: '织布机', pinyin: 'zhībù jī', meaning: 'Máy dệt' },
  sewing: { hanzi: '缝纫机', pinyin: 'fèngrèn jī', meaning: 'Máy may' },
  pie_oven: { hanzi: '派炉', pinyin: 'pàilú', meaning: 'Lò bánh pie' },
  juice_press: { hanzi: '果汁机', pinyin: 'guǒzhī jī', meaning: 'Máy ép nước' },
  chandlery: { hanzi: '蜡烛厂', pinyin: 'làzhú chǎng', meaning: 'Xưởng nến' },
  spice_mill: { hanzi: '香料磨坊', pinyin: 'xiāngliào mófáng', meaning: 'Xưởng xay gia vị' },
  packing: { hanzi: '包装厂', pinyin: 'bāozhuāng chǎng', meaning: 'Xưởng đóng gói' },
  oil_press: { hanzi: '榨油机', pinyin: 'zhàyóu jī', meaning: 'Máy ép dầu' },
  sugar_shack: { hanzi: '制糖坊', pinyin: 'zhìtáng fáng', meaning: 'Xưởng đường' },
  chocolatier: { hanzi: '巧克力厂', pinyin: 'qiǎokèlì chǎng', meaning: 'Xưởng sô-cô-la' },
};

// ---- cấp độ HSK của một từ ----------------------------------------------------------------------------
/** Phân tầng nhanh cho từ nông trại tự điển (chưa có `level`/`hsk`): 1 chữ -> HSK 0, 2 chữ -> HSK 1, dài hơn -> HSK 2+. */
function farmHsk(hanzi) {
  const n = [...String(hanzi ?? '')].length;
  return n <= 1 ? 0 : n === 2 ? 1 : n <= 4 ? 2 : 3;
}
/** level = cấp HSK (pool vocab-pool: 0-6, 9=HSK7-9); fallback đoán theo độ dài cho từ bản đồ tĩnh. */
export function hskOf(word) {
  if (Number.isInteger(word?.hsk)) return word.hsk;
  if (Number.isInteger(word?.level) && HSK_LEVELS.includes(word.level)) return word.level;
  return farmHsk(word?.hanzi);
}

// ---- tiến độ học (localStorage, theo key từ) --------------------------------------------------------------
// Mỗi key lưu { c: số lần đúng, h/p/m: hanzi/pinyin/meaning, l: cấp HSK } — Sổ tay từ vựng đọc lại
// h/p/m/l để vẽ dòng mà không cần tra lại các bảng map.
function loadMastery() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') || {}; } catch { return {}; }
}
function mastery(key) { return loadMastery()[key]?.c ?? 0; }
function saveMastery(m) { try { localStorage.setItem(LS_KEY, JSON.stringify(m)); } catch { /* private window */ } }
/** Cộng `n` điểm thành thạo (mặc định 1); lưu h/p/m/l lần đầu gặp — thử thách đọc câu dùng n=2. */
export function bumpMasteryBy(key, word, n = 1) {
  try {
    const m = loadMastery();
    const cur = m[key] ?? {};
    m[key] = { c: (cur.c ?? 0) + n, h: word?.hanzi ?? cur.h, p: word?.pinyin ?? cur.p, m: word?.meaning ?? cur.m,
      l: Number.isInteger(cur.l) ? cur.l : hskOf(word) };
    saveMastery(m);
  } catch { /* private window */ }
}
const bumpMastery = (key, word) => bumpMasteryBy(key, word, 1);
/** Số lần đúng hiện tại của một từ (0 nếu chưa học) — order-quiz ẩn pinyin của từ đã thuộc. */
export function masteryOf(key) { return mastery(key); }
/** Ghi nhận từ đã gặp (vào Sổ tay) mà không cộng điểm — thử thách đọc câu gọi trước khi cộng. */
export function noteVocabSeen(key, word) { noteSeen(key, word); }
/** Từ "đã gặp" (hiện trong sổ tay kể cả chưa trả lời đúng); không đè số đúng cũ. */
function noteSeen(key, word) {
  try {
    const m = loadMastery();
    const cur = m[key];
    if (cur) {
      let dirty = false;
      if (word?.hanzi && !cur.h) { cur.h = word.hanzi; cur.p = word.pinyin; cur.m = word.meaning; dirty = true; }
      if (!Number.isInteger(cur.l)) { cur.l = hskOf(word); dirty = true; }
      if (dirty) saveMastery(m);
      return;
    }
    m[key] = { c: 0, h: word?.hanzi, p: word?.pinyin, m: word?.meaning, l: hskOf(word) };
    saveMastery(m);
  } catch { /* private window */ }
}

// ---- mở khóa cấp HSK -------------------------------------------------------------------------------------
function hskLoad() { try { return JSON.parse(localStorage.getItem(HSK_KEY) ?? '{}') || {}; } catch { return {}; } }
function hskSave(s) { try { localStorage.setItem(HSK_KEY, JSON.stringify(s)); } catch { /* private window */ } }
/** Cấp mục tiêu hiện tại: chọn tay (manual) hoặc theo tiến độ tự động (unlocked). */
export function hskTarget() {
  const s = hskLoad();
  return Number.isInteger(s.manual) ? s.manual : (s.unlocked ?? 0);
}
/** Thống kê mở khóa theo cấp: { level -> {seen, known} } từ record mastery (l = cấp HSK). */
export function hskProgress() {
  const s = hskLoad();
  const m = loadMastery();
  const per = {};
  for (const n of HSK_LEVELS) per[n] = { seen: 0, known: 0 };
  for (const rec of Object.values(m)) {
    const l = rec.l;
    if (!HSK_LEVELS.includes(l)) continue;
    per[l].seen += 1;
    if ((rec.c ?? 0) >= MASTERY_SHOW_PINYIN_UNTIL) per[l].known += 1;
  }
  return { unlocked: s.unlocked ?? 0, manual: s.manual ?? null, target: hskTarget(), per };
}
/** Sau mỗi câu đúng: đủ UNLOCK_SEEN từ gặp ở cấp hiện tại và >= 70% Đã thuộc -> mở cấp kế (chuỗi). */
function checkUnlock() {
  const s = hskLoad();
  if (Number.isInteger(s.manual)) return;                    // đang chọn tay: auto tạm dừng
  const per = hskProgress().per;
  let lvl = s.unlocked ?? 0;
  for (;;) {
    const next = hskNext(lvl);
    if (next === null) break;
    const st = per[lvl];
    if (!st || st.seen < UNLOCK_SEEN || st.known / st.seen < UNLOCK_RATIO) break;
    lvl = next;
  }
  if (lvl !== (s.unlocked ?? 0)) { s.unlocked = lvl; hskSave(s); }
}

// ---- chuỗi ngày học + mục tiêu ngày ---------------------------------------------------------------------
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dailyLoad() { try { return JSON.parse(localStorage.getItem(DAILY_KEY) ?? '{}') || {}; } catch { return {}; } }
/** Một lượt studyHurry được server chấp nhận: đếm hôm nay, cập nhật streak, trả {count, streak, harvestNow}. */
function recordStudy() {
  const d0 = dailyLoad();
  const today = dayStr();
  const yest = dayStr(new Date(Date.now() - 86400e3));
  if (d0.day !== today) {
    d0.streak = (d0.last === yest ? (d0.streak ?? 0) : 0) + 1;
    d0.day = today;
    d0.count = 0;
  }
  d0.count = (d0.count ?? 0) + 1;
  d0.last = today;
  const goal = Number.isInteger(d0.goal) ? d0.goal : DAILY_GOAL;
  const harvestNow = d0.count === goal;
  if (harvestNow) d0.harvest = today;
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(d0)); } catch { /* private window */ }
  return { count: d0.count, goal, streak: d0.streak ?? 0, harvestNow };
}
/** Dòng tiến độ cho HUD/menu: "🔥 3 ngày · Hôm nay 7/10" (+ 🌾 khi đã đủ mục tiêu hôm nay). */
export function dailyInfo() {
  const d0 = dailyLoad();
  const today = dayStr();
  const yest = dayStr(new Date(Date.now() - 86400e3));
  const alive = d0.last === today || d0.last === yest;
  const streak = alive ? (d0.streak ?? 0) : 0;
  const count = d0.day === today ? (d0.count ?? 0) : 0;
  const goal = Number.isInteger(d0.goal) ? d0.goal : DAILY_GOAL;
  const harvest = d0.harvest === today || count >= goal;
  const line = t('farm.study.dailyLine', { s: streak, c: count, g: goal });
  return { line: line + (harvest ? ' 🌾' : ''), harvest, count, goal, streak };
}

/** Một "điểm tiến độ ngày" từ thử thách đọc câu đơn hàng (không tốn lượt studyHurry phía server). */
export function studyPoint() {
  const d = recordStudy();
  checkUnlock();
  return d;
}

// ---- audio ------------------------------------------------------------------------------------------------
// Ưu tiên speech.js của panel Mandarin (có fallback stream Google TTS khi máy không có giọng zh —
// điện thoại thường câm nếu chỉ dùng speechSynthesis); module nặng nên import lazy.
let speechModP = null;
function speechMod() {
  speechModP ??= import('./panels/mandarin/speech.js').catch(() => null);
  return speechModP;
}
function speakZhNative(text, { rate = 0.9 } = {}) {
  try {
    if (!('speechSynthesis' in window) || !text) return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const zh = voices.find((v) => v.lang === 'zh-CN') ?? voices.find((v) => v.lang?.startsWith('zh'));
    if (zh) u.voice = zh;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
export function speakZh(text, { rate = 0.9 } = {}) {
  if (!text) return false;
  speechMod().then((s) => {
    if (s?.speak) s.speak(text, { rate });
    else speakZhNative(text, { rate });
  }).catch(() => speakZhNative(text, { rate }));
  return true;
}

/** Có giọng zh-CN/zh nào trong speechSynthesis không (voices có thể nạp trễ -> caller nghe voiceschanged). */
function hasZhVoice() {
  try {
    if (!('speechSynthesis' in window)) return false;
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    return voices.some((v) => v.lang === 'zh-CN' || v.lang?.startsWith('zh'));
  } catch { return false; }
}
/** Dòng báo nhỏ khi máy chưa có giọng tiếng Trung: nút loa vẫn thử phát (vài engine tự fallback). */
function ttsNoteEl() {
  const note = h('div.mft-vh-tts', { hidden: true }, t('farm.study.ttsNote'));
  const show = () => { note.hidden = hasZhVoice(); };
  show();
  try {
    window.speechSynthesis?.addEventListener?.('voiceschanged', show);
    note._vhVoicesOff = () => window.speechSynthesis?.removeEventListener?.('voiceschanged', show);
  } catch { /* noop */ }
  return note;
}

// ---- chọn từ ------------------------------------------------------------------------------------------------
let tutorPromise = null;
function cropZh() {
  tutorPromise ??= import('./mandarin-tutor.js').then((m) => m.CROP_ZH ?? {}).catch(() => ({}));
  return tutorPromise;
}
let farmWordsPromise = null;
function farmWords() {
  farmWordsPromise ??= import('./panels/mandarin/data/ytt-farm.js').then((m) => m.FARM_WORDS ?? []).catch(() => []);
  return farmWordsPromise;
}
let poolPromise = null;
/** Kho HSK đầy đủ (~11k từ, vocab-pool.js) — nạp lazy một lần, file nặng ~1.7 MB. */
function hskPool() {
  poolPromise ??= Promise.all([import('./panels/mandarin/vocab-pool.js'), import('./panels/mandarin/ytt.js')])
    .then(([pool, ytt]) => pool.loadPool().then((p) => ({ pool, p })))
    .catch(() => null);
  return poolPromise;
}
/**
 * Từ ngẫu nhiên trong kho ~11k từ, giới hạn theo cấp mục tiêu (hskTarget): 60% rút từ đúng cấp đang
 * mở, 40% từ bất kỳ cấp đã mở thấp hơn — người mới chỉ gặp HSK 0-1, cấp cao mở dần theo tiến độ.
 */
async function randomPoolWord() {
  const got = await hskPool();
  const pool = got?.p;
  const max = hskTarget();
  const allowed = HSK_LEVELS.filter((n) => n <= max);
  if (pool?.byLevel && allowed.length) {
    let lvl = max;
    if (Math.random() < 0.4) lvl = allowed[Math.floor(Math.random() * allowed.length)];
    let words = pool.byLevel.get(lvl) ?? [];
    if (!words.length) {
      for (const n of [...allowed].reverse()) { words = pool.byLevel.get(n) ?? []; if (words.length) break; }
    }
    if (words.length) return words[Math.floor(Math.random() * words.length)];
  }
  const fw = await farmWords();
  const w = fw[Math.floor(Math.random() * fw.length)];
  return w ? { id: `farm:${w.hanzi}`, hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning, level: 0 } : null;
}

/** Mọi nghĩa đã biết — nguồn nhiễu cho 3 đáp án sai. */
async function distractors(correct) {
  const out = [];
  const push = (w) => { if (w?.meaning && w.meaning !== correct && !out.includes(w.meaning)) out.push(w.meaning); };
  for (const m of [ANIMAL_ZH, TREE_ZH, PLACE_ZH, await cropZh()]) for (const w of Object.values(m)) push(w);
  for (const w of await farmWords()) push(w);
  return out;
}

/** Nhiễu cho dạng "nghe -> chọn chữ Hán" (c >= 5): 3 chữ Hán khác, ưu tiên cùng cấp HSK. */
async function hanziDistractors(correct, level) {
  const out = [];
  const push = (w) => { if (w?.hanzi && w.hanzi !== correct && !out.includes(w.hanzi)) out.push(w.hanzi); };
  for (const m of [ANIMAL_ZH, TREE_ZH, PLACE_ZH, await cropZh()]) for (const w of Object.values(m)) push(w);
  for (const w of await farmWords()) push(w);
  const got = await hskPool();
  const byLevel = got?.p?.byLevel;
  if (byLevel) {
    const peers = [...(byLevel.get(level) ?? []), ...(byLevel.get(hskTarget()) ?? [])];
    for (const w of peers) push(w);
    if (out.length < 3) for (const w of got.p.all ?? []) push(w);
  }
  return out;
}

/**
 * Từ vựng cho object `id` đang chờ (+ `hint` = id item trong queue xưởng, vd 'wheat'/'milk').
 * Trả về { key, hanzi, pinyin, meaning } hoặc null (caller fallback randomPoolWord).
 */
export async function wordForObject(state, id, hint = null) {
  const o = state?.farm?.objects?.[id];
  if (!o) return null;
  const def = o.def;
  const crops = await cropZh();
  const pick = (map, key) => (key && map?.[key] ? { key: `item:${key}`, ...map[key] } : null);
  // ô đất đang lớn: theo cây đang trồng
  if (o.crop?.def) {
    const w = pick(crops, o.crop.def) ?? pick(ANIMAL_ZH, o.crop.def) ?? pick(TREE_ZH, o.crop.def);
    if (w) return w;
  }
  const direct = pick(ANIMAL_ZH, def) ?? pick(TREE_ZH, def) ?? pick(PLACE_ZH, def) ?? pick(crops, def)
    ?? pick(ANIMAL_ZH, hint) ?? pick(TREE_ZH, hint) ?? pick(PLACE_ZH, hint) ?? pick(crops, hint);
  if (direct) return direct;
  return null;
}

// ---- modal quiz ---------------------------------------------------------------------------------------------
let root = null;
let openEl = null;
let summaryTimer = null;
let pendingOut = null;   // resolver của phiên học đang mở — closeQuiz phải trả nó, không để promise treo

function ensureRoot() {
  if (root) return root;
  ensureStylesheet(CSS_HREF);
  root = h('div.mft-root');
  document.body.append(root);
  return root;
}
function closeQuiz() {
  clearTimeout(summaryTimer);
  summaryTimer = null;
  openEl?.remove();
  openEl = null;
  const pend = pendingOut;
  pendingOut = null;
  if (pend) pend({ ok: false, code: 'CLOSED' });
  try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
}

const rand = (a) => a[Math.floor(Math.random() * a.length)];

function shake(el) {
  el.classList.remove('mft-vh-shake');
  void el.offsetWidth;
  el.classList.add('mft-vh-shake');
}

/** Chọn từ cho một phiên học theo ngữ cảnh (object id + hint queue, hoặc null -> từ pool ngẫu nhiên). */
async function pickStudyWord(state, id, hint) {
  let word = id != null ? await wordForObject(state, id, hint).catch(() => null) : null;
  if (!word) word = await randomPoolWord().catch(() => null);
  if (!word) return null;
  word.key ??= word.id ?? `w:${word.hanzi}`;   // pool/farm words carry id, not key
  // các dạng < 5 cần nghĩa Việt làm đáp án: pool HSK cao nhiều từ không có gloss -> rút lại tối đa 2 lần
  for (let i = 0; i < 2 && mastery(word.key) < 5 && !word.meaning; i++) {
    const alt = await randomPoolWord().catch(() => null);
    if (alt?.meaning || (alt && mastery(alt.key ?? alt.id ?? `w:${alt.hanzi}`) >= 5)) {
      alt.key ??= alt.id ?? `w:${alt.hanzi}`;
      word = alt;
    }
  }
  return word;
}

/** Còn lại bao lâu object `id` (+ queue item `k`) phải chờ theo rules — null khi đã xong/không còn timer. */
function studyRemaining(getState, id, k) {
  try {
    const o = getState()?.farm?.objects?.[id];
    if (!o) return null;
    const t = hurryTarget(o, Date.now(), k);
    return t && !t.code && Number.isFinite(t.rest) && t.rest > 0 ? t.rest : null;
  } catch { return null; }
}

/**
 * Một phiên học thống nhất (modal + streak/daily/HSK chung): mỗi vòng một câu đố, trả lời đúng ->
 * `send()` (action server) -> nếu `remaining()` còn ms thì mời "Học tiếp" (giảm 50%/câu), hết thì đóng.
 * `pickWord()` chọn từ mỗi vòng; `send()` trả {ok} của act; `remaining()` -> ms | null.
 */
async function studySession({ pickWord, send, remaining = null, toast = null }) {
  closeQuiz();
  ensureStylesheet(CSS_HREF);
  const r = ensureRoot();

  let word = await pickWord();
  if (!word) { toast?.(t('farm.study.noWord'), { kind: 'info' }); return { ok: false, code: 'NO_WORD' }; }
  word.key ??= word.id ?? `w:${word.hanzi}`;

  let resolveOut = null;
  const out = new Promise((res) => { resolveOut = res; });
  pendingOut = resolveOut;
  const done = (res) => { pendingOut = null; closeQuiz(); resolveOut?.(res); return res; };
  let finished = false;
  let anyOk = false;

  const build = async () => {
    finished = false;
    noteSeen(word.key, word);
    const c = mastery(word.key);
    // 4 dạng bài theo số lần đúng: easy (Hán tự + Pinyin + nghĩa mờ) -> pinyin -> ẩn pinyin -> listen (chỉ audio -> chọn chữ)
    const mode = c >= 5 ? 'listen' : c >= 3 ? 'nopinyin' : c >= 1 ? 'pinyin' : 'easy';
    const answer = mode === 'listen' ? word.hanzi : word.meaning;
    const lvl = hskOf(word);
    let options;
    if (mode === 'listen') {
      const pool = await hanziDistractors(word.hanzi, lvl).catch(() => []);
      const wrong = [];
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      for (const x of shuffled) { if (wrong.length < 3 && !wrong.includes(x)) wrong.push(x); }
      while (wrong.length < 3) wrong.push('？');
      options = [word.hanzi, ...wrong].sort(() => Math.random() - 0.5);
    } else {
      const pool = await distractors(word.meaning).catch(() => []);
      const wrong = [];
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      for (const m of shuffled) { if (wrong.length < 3 && !wrong.includes(m)) wrong.push(m); }
      while (wrong.length < 3) wrong.push('—');
      options = [word.meaning, ...wrong].sort(() => Math.random() - 0.5);
    }

    const el = h('div.mft-pop.mft-quiz.mft-vh', { role: 'dialog', 'aria-label': t('farm.study.title') });
    const hanziBtn = mode === 'listen' ? null : h('button.mft-vh-hanzi', {
      type: 'button', title: t('farm.study.listenAgain'), on: { click: () => speakZh(word.hanzi) },
    }, word.hanzi);
    const optsEl = h('div.mft-opts');
    const footEl = h('div.mft-vh-foot');
    const cardEl = h('div.mft-vh-card');
    let phase = 'quiz';   // 'quiz' -> 'summary' (the 1.2 s word card) -> 'continue' (còn giờ: học tiếp) | done

    const sendDone = () => {
      if (finished) return;
      finished = true;
      const res = send();
      if (res && res.ok === false) { toast?.(t('farm.study.noHurry'), { kind: 'info' }); done(res); return; }
      anyOk = true;
      const d = recordStudy();
      checkUnlock();
      if (d.harvestNow) toast?.(t('farm.study.harvest', { n: d.goal }), { kind: 'info' });
      const rem = remaining?.() ?? null;
      if (rem == null) { done(res ?? { ok: true }); return; }
      showContinue(rem);
    };

    /** Đã giảm 50% nhưng timer vẫn còn: mời học tiếp ngay trong modal (mỗi câu đúng -50% nữa). */
    const showContinue = (rem) => {
      phase = 'continue';
      optsEl.hidden = true;
      footEl.hidden = true;
      cardEl.replaceChildren(
        h('div.mft-vh-ok', t('farm.study.reduced')),
        h('div.mft-vh-meaning', t('farm.study.remain', { d: fmtDuration(rem, { trim: true }) })),
        h('div.mft-vh-actions', {},
          h('button.mft-opt.mft-vh-next', { type: 'button', on: { click: () => nextRound() } }, t('farm.study.continue')),
          h('button.mft-skip', { type: 'button', on: { click: () => done({ ok: true }) } }, t('farm.study.done'))),
      );
    };

    /** Vòng mới sau "Học tiếp": từ mới theo pickWord (cùng ngữ cảnh), cùng modal flow. */
    const nextRound = async () => {
      const nw = await pickWord().catch(() => null);
      if (!nw) { done({ ok: anyOk }); return; }
      word = nw;
      word.key ??= word.id ?? `w:${word.hanzi}`;
      el.remove();
      openEl = null;
      const sub = await build();
      if (pendingOut !== resolveOut) { sub.remove(); return; }   // phiên đã đóng trong lúc build
      r.append(sub);
      openEl = sub;
      speakZh(word.hanzi);
    };

    /** Đúng: thẻ tóm tắt ~1.2 s (Hán tự lớn + Pinyin + Nghĩa + đọc lại 1 lần) rồi mới đóng + gửi studyHurry. */
    const showSummary = () => {
      phase = 'summary';
      bumpMastery(word.key, word);
      el.querySelectorAll('.mft-opt').forEach((b) => {
        b.disabled = true;
        if (b.dataset.v === answer) b.classList.add('mft-right');
      });
      optsEl.hidden = true;
      footEl.hidden = true;
      cardEl.replaceChildren(
        h('div.mft-vh-ok', t('farm.study.right')),
        h('button.mft-vh-hanzi.mft-vh-hanzi-lg', { type: 'button', title: t('farm.study.listenAgain'), on: { click: () => speakZh(word.hanzi) } }, word.hanzi),
        h('div.mft-pinyin', word.pinyin || '—'),
        h('div.mft-vh-meaning', word.meaning || '—'),
      );
      speakZh(word.hanzi);   // đọc lại đúng 1 lần trong thẻ tóm tắt
      summaryTimer = setTimeout(sendDone, 1200);
    };

    const finish = (ok) => {
      if (finished || phase !== 'quiz') return;
      if (ok) showSummary();
      else shake(el);
    };

    const rerender = async () => {
      // "Đổi từ": random từ khác trong các bảng map (không random cả pool nặng)
      const maps = [ANIMAL_ZH, TREE_ZH, PLACE_ZH, await cropZh()];
      const all = maps.flatMap((m) => Object.entries(m)).filter(([key]) => key !== word.key.replace('item:', ''));
      if (!all.length) return;
      const [key, w] = rand(all);
      word = { key: `item:${key}`, ...w };
      el.remove();
      openEl = null;
      const sub = await build();
      if (pendingOut !== resolveOut) { sub.remove(); return; }
      r.append(sub);
      openEl = sub;
      speakZh(word.hanzi);
    };

    if (mode === 'listen') {
      // c >= 5: chỉ nghe audio -> chọn chữ Hán; nút gợi ý lộ Hán tự + Pinyin khi bí
      const hintEl = h('div.mft-vh-hint', {},
        h('div.mft-vh-hanzi-sm', word.hanzi), h('div.mft-pinyin', word.pinyin || '—'));
      hintEl.hidden = true;
      cardEl.append(
        h('button.mft-vh-spkbig', { type: 'button', title: t('farm.study.listenAgain'), on: { click: () => speakZh(word.hanzi) } }, '🔊'),
        h('div.mft-meaning', t('farm.study.listenQ')),
        hintEl,
        h('button.mft-vh-hintbtn', {
          type: 'button',
          on: { click: (e) => { hintEl.hidden = false; e.currentTarget.disabled = true; e.currentTarget.textContent = t('farm.study.hintDone'); } },
        }, t('farm.study.hint')),
      );
    } else {
      cardEl.append(hanziBtn);
      if (mode !== 'nopinyin') cardEl.append(h('div.mft-pinyin', word.pinyin || '—'));
      if (mode === 'easy') {
        // từ mới tinh: nghĩa gợi ý mờ (bấm để xem) giúp người từ con số 0 không bị ngợp
        const blur = h('span.mft-vh-blur', { title: t('farm.study.hint'), on: { click: (e) => { e.currentTarget.classList.add('mft-vh-blur-off'); } } }, word.meaning || '—');
        cardEl.append(h('div.mft-vh-hintrow', {}, blur), h('div.mft-meaning', t('farm.study.meaningQHint')));
      } else {
        cardEl.append(h('div.mft-meaning', t('farm.study.meaningQ')));
      }
    }
    footEl.append(
      h('button.mft-skip', { type: 'button', on: { click: () => rerender() } }, t('farm.study.change')),
      h('span.mft-vh-count', t('farm.study.count', { lvl: hskLabel(lvl), c })),
    );
    el.append(
      h('div.mft-quiz-head', {},
        h('button.mft-x', { type: 'button', 'aria-label': t('farm.study.close'), on: { click: () => (phase === 'summary' ? sendDone() : done(anyOk ? { ok: true } : { ok: false, code: 'CANCELLED' })) } }, '✕')),
      h('div.mft-tag', t('farm.study.tag', { lvl: hskLabel(lvl) })),
      cardEl,
      optsEl,
      footEl,
      ttsNoteEl(),
    );

    for (const o of options) {
      optsEl.append(h('button.mft-opt', {
        type: 'button', dataset: { v: o },
        on: { click: (e) => {
          const b = e.currentTarget;
          if (b.disabled || b.classList.contains('mft-wrong')) return;
          if (o === answer) finish(true);
          else {
            b.classList.add('mft-wrong'); shake(b); speakZh(word.hanzi);
            // Sai 1 lần = khóa câu này: hiện đáp án đúng, KHÔNG cho đoán tiếp;
            // ~1.4s sau tự chuyển từ mới (hoặc đóng nếu hết giờ chờ).
            phase = 'wrong';
            optsEl.querySelectorAll('.mft-opt').forEach((x) => {
              x.disabled = true;
              if (x.dataset.v === answer) x.classList.add('mft-right');
            });
            footEl.hidden = true;
            cardEl.replaceChildren(
              h('div.mft-vh-ok', t('farm.study.wrong')),
              ...(hanziBtn ? [h('div.mft-vh-hanzi', word.hanzi)] : []),
              h('div.mft-pinyin', word.pinyin || '—'),
              h('div.mft-vh-meaning', word.meaning || '—'),
            );
            summaryTimer = setTimeout(() => {
              const rem = remaining?.() ?? null;
              if (rem != null && rem > 0) nextRound();
              else done({ ok: anyOk });
            }, 1400);
          }
        } },
      }, o));
    }
    speakZh(word.hanzi);   // tự phát âm khi câu hỏi xuất hiện
    return el;
  };

  const el = await build();
  r.append(el);
  openEl = el;
  return out;
}

/**
 * Mở quiz tăng tốc cho object `id` (k = key queue item của xưởng; hint = id item đang chế biến).
 * `act(type, args)` = controller.do / ctx.act; `getState()` trả state mới nhất; `toast` tuỳ chọn.
 * Trả về Promise<{ok, code?}> — ok=true khi một lượt studyHurry được rules chấp nhận.
 */
export async function openStudyHurry({ act, getState, id, k = undefined, hint = null, toast = null }) {
  return studySession({
    pickWord: () => pickStudyWord(getState(), id, hint),
    send: () => act('studyHurry', k === undefined ? { id } : { id, k }),
    remaining: () => studyRemaining(getState, id, k),
    toast,
  });
}

/**
 * Quiz tăng tốc cho một slot đơn hàng đang chờ refill (`studyRush`): cùng modal/engine với openStudyHurry,
 * chỉ khác action server và bộ đếm "còn bao lâu đến đơn mới".
 */
export async function openStudyRush({ act, getState, slot, toast = null }) {
  return studySession({
    pickWord: () => pickStudyWord(getState(), null, null),
    send: () => act('studyRush', { slot }),
    remaining: () => {
      try {
        const s = getState()?.farm?.orders?.slots?.[String(slot)];
        return s && !s.order && Number.isSafeInteger(s.availableAt) && s.availableAt > Date.now()
          ? s.availableAt - Date.now() : null;
      } catch { return null; }
    },
    toast,
  });
}

/** Quiz tăng tốc cho cặp ghép đang chờ của một home (`studyPair {home}`): cùng engine, action khác. */
export async function openStudyPair({ act, getState, home, toast = null }) {
  return studySession({
    pickWord: () => pickStudyWord(getState(), home, null),
    send: () => act('studyPair', { home }),
    remaining: () => {
      try {
        const p = getState()?.farm?.objects?.[home]?.pair;
        return p && Number.isSafeInteger(p.readyAt) && p.readyAt > Date.now() ? p.readyAt - Date.now() : null;
      } catch { return null; }
    },
    toast,
  });
}

/** Quiz tăng tốc cho baby đang ấp của Breeding Barn (`studyBreed`): cùng engine, action khác. */
export async function openStudyBreed({ act, getState, toast = null }) {
  return studySession({
    pickWord: () => pickStudyWord(getState(), null, null),
    send: () => act('studyBreed', {}),
    remaining: () => {
      try {
        const r = getState()?.farm?.breed?.cur?.readyAt;
        return Number.isSafeInteger(r) && r > Date.now() ? r - Date.now() : null;
      } catch { return null; }
    },
    toast,
  });
}

// ---- Sổ tay từ vựng ---------------------------------------------------------------------------------------
let nbEl = null;
function closeNotebook() {
  nbEl?.remove();
  nbEl = null;
}

/** key -> {hanzi,pinyin,meaning} cho các record cũ chỉ có {c} (chưa lưu h/p/m). */
async function vocabLookup() {
  const map = new Map();
  const put = (key, w) => { if (w?.hanzi) map.set(key, { hanzi: w.hanzi, pinyin: w.pinyin ?? '', meaning: w.meaning ?? '' }); };
  for (const src of [ANIMAL_ZH, TREE_ZH, PLACE_ZH, await cropZh().catch(() => ({}))]) {
    for (const [k, w] of Object.entries(src)) put(`item:${k}`, w);
  }
  for (const w of await farmWords().catch(() => [])) {
    put(`farm:${w.hanzi}`, w);
    put(`w:${w.hanzi}`, w);
  }
  return map;
}

async function notebookItems() {
  const m = loadMastery();
  const lookup = await vocabLookup();
  const items = [];
  for (const [key, rec] of Object.entries(m)) {
    const w = (rec.h ? { hanzi: rec.h, pinyin: rec.p ?? '', meaning: rec.m ?? '' } : null) ?? lookup.get(key) ?? null;
    const word = { hanzi: w?.hanzi ?? key, pinyin: w?.pinyin ?? '', meaning: w?.meaning ?? '', level: rec.l };
    items.push({ key, c: rec.c ?? 0, hanzi: word.hanzi, pinyin: word.pinyin, meaning: word.meaning, l: hskOf(word) });
  }
  items.sort((a, b) => b.c - a.c || a.hanzi.localeCompare(b.hanzi, 'zh'));
  return items;
}

/**
 * Modal "Sổ tay từ vựng": mọi từ đã gặp/đã đúng, lọc Tất cả / Đang học / Đã thuộc, nút loa nghe lại.
 * Đọc tiến độ từ localStorage (hh-vocab-hurry-v1); không đụng server.
 */
export async function openVocabNotebook({ toast = null } = {}) {
  closeNotebook();
  ensureStylesheet(CSS_HREF);
  const r = ensureRoot();
  const items = await notebookItems().catch(() => []);

  let filter = 'all';    // 'all' | 'learning' | 'mastered'
  const prog = hskProgress();
  let levelSel = prog.manual === null ? 'auto' : String(prog.manual);   // 'auto' | '0'..'6' | '9'
  const el = h('div.mft-pop.mft-vh.mft-vocab', { role: 'dialog', 'aria-label': t('farm.study.notebook') });
  const listEl = h('div.mft-vocab-list');
  const countEl = h('span.mft-vh-count');
  const selEl = h('select.mft-vh-select', {
    'aria-label': t('farm.study.levelLabel'), title: t('farm.study.levelLabel'),
    on: { change: (e) => {
      const v = e.currentTarget.value;
      levelSel = v;
      const s = hskLoad();
      s.manual = v === 'auto' ? null : Number(v);
      hskSave(s);
      draw();
    } },
  },
    h('option', { value: 'auto' }, t('farm.study.levelAuto', { lvl: hskLabel(prog.target) })),
    ...HSK_LEVELS.map((n) => h('option', { value: String(n) }, hskLabel(n))));
  selEl.value = levelSel;

  const draw = () => {
    const byLevel = levelSel === 'auto' ? items : items.filter((w) => String(w.l) === levelSel);
    const shown = byLevel.filter((w) => (filter === 'all' ? true : filter === 'learning' ? w.c < MASTERY_SHOW_PINYIN_UNTIL : w.c >= MASTERY_SHOW_PINYIN_UNTIL));
    const mastered = byLevel.filter((w) => w.c >= MASTERY_SHOW_PINYIN_UNTIL).length;
    countEl.textContent = t('farm.study.masteredN', { a: mastered, b: byLevel.length });
    listEl.replaceChildren(...(shown.length ? shown.map((w) => h('div.mft-vocab-row', {},
      h('span.mft-vocab-hsk', hskLabel(w.l)),
      h('button.mft-vh-hanzi.mft-vocab-hanzi', { type: 'button', title: t('farm.study.listenAgain'), on: { click: () => speakZh(w.hanzi) } }, w.hanzi),
      h('div.mft-vocab-mid', {},
        h('div.mft-pinyin', w.pinyin || '—'),
        h('div.mft-vocab-meaning', w.meaning || '—')),
      w.c >= MASTERY_SHOW_PINYIN_UNTIL ? h('span.mft-vocab-badge', t('farm.study.badge')) : h('span.mft-vocab-c', `${w.c}×`),
      h('button.mft-vocab-spk', { type: 'button', 'aria-label': t('farm.study.speakAria', { h: w.hanzi }), on: { click: () => speakZh(w.hanzi) } }, '🔊'),
    )) : [h('p.mft-vocab-empty', levelSel === 'auto'
      ? t('farm.study.emptyAll')
      : t('farm.study.emptyLvl', { lvl: hskLabel(Number(levelSel)) }))]));
  };

  const chip = (key, label) => h('button.mft-vh-chip', {
    type: 'button', 'aria-pressed': String(filter === key),
    on: { click: () => { filter = key; el.querySelectorAll('.mft-vh-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === key))); draw(); } },
    dataset: { f: key },
  }, label);
  const fAll = chip('all', t('farm.study.filterAll'));
  const fLearn = chip('learning', t('farm.study.filterLearn'));
  const fMaster = chip('mastered', t('farm.study.filterMaster'));

  // Xuất/Nhập toàn bộ tiến độ học (đổi trình duyệt, xóa cache vẫn giữ được)
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', hidden: true,
    on: { change: async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      try {
        const r = restoreVocabBackup(await f.text());
        if (r.ok) { toast?.(t('farm.study.imported'), { kind: 'info' }); items.splice(0, items.length, ...(await notebookItems().catch(() => []))); draw(); }
        else toast?.(t('farm.study.badBackup'), { kind: 'info' });
      } catch { toast?.(t('farm.study.badBackupRead'), { kind: 'info' }); }
    } } });
  const footEl = h('div.mft-vocab-foot', {},
    h('button.mft-vh-chip', { type: 'button', title: t('farm.study.exportTip'), on: { click: () => {
      try {
        const blob = new Blob([vocabBackup()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'harvest-mandarin-backup.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      } catch { toast?.(t('farm.study.exportFail'), { kind: 'info' }); }
    } } }, t('farm.study.export')),
    h('button.mft-vh-chip', { type: 'button', title: t('farm.study.importTip'), on: { click: () => fileIn.click() } }, t('farm.study.import')),
    fileIn);

  el.append(
    h('div.mft-quiz-head', {},
      h('button.mft-x', { type: 'button', 'aria-label': t('farm.study.close'), on: { click: () => { closeNotebook(); } } }, '✕')),
    h('div.mft-tag', t('farm.study.notebook')),
    h('div.mft-vocab-filters', {}, selEl,
      fAll, fLearn, fMaster,
      countEl),
    listEl,
    footEl,
    ttsNoteEl(),
  );
  r.append(el);
  nbEl = el;
  draw();
  return el;
}

// ---- sao lưu / khôi phục tiến độ học ---------------------------------------------------------------------
const BACKUP_KEYS = [LS_KEY, HSK_KEY, DAILY_KEY];
/** Toàn bộ tiến độ học (thành thạo từng từ + từ đã gặp + HSK + streak/goal) thành một file JSON. */
export function vocabBackup() {
  const data = {};
  for (const k of BACKUP_KEYS) {
    try { const v = localStorage.getItem(k); if (v) data[k] = JSON.parse(v); } catch { /* key hỏng: bỏ qua */ }
  }
  return JSON.stringify({ v: 1, app: 'harvest-hollow', savedAt: Date.now(), data });
}
/** Ghi đè tiến độ bằng nội dung file backup; trả { ok:true, keys } hoặc { ok:false, error }. */
export function restoreVocabBackup(json) {
  try {
    const b = typeof json === 'string' ? JSON.parse(json) : json;
    if (!b || typeof b !== 'object' || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return { ok: false, error: 'bad-shape' };
    const keys = [];
    for (const k of BACKUP_KEYS) {
      const v = b.data[k];
      if (v === undefined) continue;
      if (v === null || typeof v !== 'object' || Array.isArray(v)) return { ok: false, error: `bad-${k}` };
      localStorage.setItem(k, JSON.stringify(v));
      keys.push(k);
    }
    return keys.length ? { ok: true, keys } : { ok: false, error: 'empty' };
  } catch { return { ok: false, error: 'parse' }; }
}

/**
 * Nút "Học từ vựng tăng tốc" gọn cho các panel/hud. `act`/`getState` như openStudyHurry.
 * Trả về button element (caller tự đặt vào layout); null-safe.
 */
export function studyHurryButton({ act, getState, id, k = undefined, hint = null, toast = null, cls = 'pn-xs btn--paper', label = null, title = null }) {
  label ??= t('farm.study.btnLabel');
  title ??= t('farm.study.btnTitle');
  return h('button.btn', {
    type: 'button', class: cls, title, 'aria-label': label,
    dataset: { studyHurry: k === undefined ? id : `${id}:${k}` },
    on: { click: (e) => {
      e.stopPropagation();
      openStudyHurry({ act, getState, id, k, hint, toast }).catch(() => {});
    } },
  }, h('span.pn-btn-label', label));
}

/**
 * Nút ⚡ 学习加速 thống nhất cho MỌI tác vụ có timer:
 *   target = { id, k?, hint? }                 -> object farm (ô đất/cây/vật nuôi/xưởng): studyHurry
 *   target = { slot }                          -> slot đơn hàng đang chờ refill: studyRush
 *   target = { pair: homeId }                  -> cặp ghép đang chờ của home: studyPair
 *   target = { breed: true }                   -> baby Breeding Barn đang ấp: studyBreed
 *   target = { items }                         -> thử thách đọc câu của một đơn (không tốn lượt server)
 */
export function studyAccelerateButton({ act, getState, target, toast = null, cls = 'pn-xs btn--paper', label = null } = {}) {
  const kind = target?.slot !== undefined ? 'order' : target?.items ? 'challenge'
    : target?.pair !== undefined ? 'pair' : target?.breed ? 'breed' : 'object';
  const ds = kind === 'object' ? (target.k === undefined ? target.id : `${target.id}:${target.k}`) : kind;
  label ??= t('farm.study.accelLabel');
  return h('button.btn', {
    type: 'button', class: cls, title: t('farm.study.accelTitle'), 'aria-label': label,
    dataset: { studyAccelerate: ds },
    on: { click: (e) => {
      e.stopPropagation();
      if (kind === 'order') openStudyRush({ act, getState, slot: target.slot, toast }).catch(() => {});
      else if (kind === 'challenge') openOrderChallenge({ items: target.items, toast }).catch(() => {});
      else if (kind === 'pair') openStudyPair({ act, getState, home: target.pair, toast }).catch(() => {});
      else if (kind === 'breed') openStudyBreed({ act, getState, toast }).catch(() => {});
      else openStudyHurry({ act, getState, id: target.id, k: target.k, hint: target.hint, toast }).catch(() => {});
    } },
  }, h('span.pn-btn-label', label));
}

// ---- thử thách đọc hiểu đơn hàng (gộp từ order-quiz.js — cùng modal/streak/HSK) ------------------------------
// Từ vựng gắn với item id của đơn hàng: nông sản + thành phẩm thường gặp.
const ITEM_ZH = {
  wheat: { hanzi: '小麦', pinyin: 'xiǎomài', meaning: 'Lúa mì' },
  carrot: { hanzi: '胡萝卜', pinyin: 'húluóbo', meaning: 'Cà rốt' },
  corn: { hanzi: '玉米', pinyin: 'yùmǐ', meaning: 'Ngô' },
  strawberry: { hanzi: '草莓', pinyin: 'cǎoméi', meaning: 'Dâu tây' },
  potato: { hanzi: '土豆', pinyin: 'tǔdòu', meaning: 'Khoai tây' },
  tomato: { hanzi: '番茄', pinyin: 'fānqié', meaning: 'Cà chua' },
  sugarcane: { hanzi: '甘蔗', pinyin: 'gānzhè', meaning: 'Mía' },
  pumpkin: { hanzi: '南瓜', pinyin: 'nánguā', meaning: 'Bí ngô' },
  sunflower: { hanzi: '向日葵', pinyin: 'xiàngrìkuí', meaning: 'Hướng dương' },
  cabbage: { hanzi: '白菜', pinyin: 'báicài', meaning: 'Bắp cải' },
  raspberry: { hanzi: '树莓', pinyin: 'shǔméi', meaning: 'Phúc bồn tử' },
  oats: { hanzi: '燕麦', pinyin: 'yànmài', meaning: 'Yến mạch' },
  rose: { hanzi: '玫瑰', pinyin: 'méiguī', meaning: 'Hoa hồng' },
  blueberry: { hanzi: '蓝莓', pinyin: 'lánméi', meaning: 'Việt quất' },
  cotton: { hanzi: '棉花', pinyin: 'miánhua', meaning: 'Bông' },
  coffee: { hanzi: '咖啡', pinyin: 'kāfēi', meaning: 'Cà phê' },
  paprika: { hanzi: '红椒', pinyin: 'hóngjiāo', meaning: 'Ớt chuông đỏ' },
  savory: { hanzi: '牛至', pinyin: 'niúzhì', meaning: 'Xô thơm' },
  lavender: { hanzi: '薰衣草', pinyin: 'xūnyīcǎo', meaning: 'Oải hương' },
  chili: { hanzi: '辣椒', pinyin: 'làjiāo', meaning: 'Ớt' },
  cumin: { hanzi: '孜然', pinyin: 'zīrán', meaning: 'Thì là' },
  onion: { hanzi: '洋葱', pinyin: 'yángcōng', meaning: 'Hành tây' },
  watermelon: { hanzi: '西瓜', pinyin: 'xīguā', meaning: 'Dưa hấu' },
  pepper: { hanzi: '甜椒', pinyin: 'tiánjiāo', meaning: 'Ớt chuông' },
  rice: { hanzi: '水稻', pinyin: 'shuǐdào', meaning: 'Lúa nước' },
  egg: { hanzi: '鸡蛋', pinyin: 'jīdàn', meaning: 'Trứng gà' },
  quail_egg: { hanzi: '鹌鹑蛋', pinyin: 'ānchún dàn', meaning: 'Trứng cút' },
  milk: { hanzi: '牛奶', pinyin: 'niúnǎi', meaning: 'Sữa tươi' },
  honey: { hanzi: '蜂蜜', pinyin: 'fēngmì', meaning: 'Mật ong' },
  wool: { hanzi: '羊毛', pinyin: 'yángmáo', meaning: 'Lông cừu' },
  truffle: { hanzi: '松露', pinyin: 'sōnglù', meaning: 'Nấm truffle' },
  wood: { hanzi: '木材', pinyin: 'mùcái', meaning: 'Gỗ' },
  flour: { hanzi: '面粉', pinyin: 'miànfěn', meaning: 'Bột mì' },
  cornmeal: { hanzi: '玉米粉', pinyin: 'yùmǐ fěn', meaning: 'Bột ngô' },
  sugar: { hanzi: '糖', pinyin: 'táng', meaning: 'Đường' },
  butter: { hanzi: '黄油', pinyin: 'huángyóu', meaning: 'Bơ' },
  bread: { hanzi: '面包', pinyin: 'miànbāo', meaning: 'Bánh mì' },
  corn_bread: { hanzi: '玉米面包', pinyin: 'yùmǐ miànbāo', meaning: 'Bánh ngô' },
  pancakes: { hanzi: '薄饼', pinyin: 'bóbing', meaning: 'Bánh kếp' },
  cheese: { hanzi: '奶酪', pinyin: 'nǎilào', meaning: 'Phô mai' },
  yogurt: { hanzi: '酸奶', pinyin: 'suānnǎi', meaning: 'Sữa chua' },
  ice_cream: { hanzi: '冰淇淋', pinyin: 'bīngqílín', meaning: 'Kem' },
  popcorn: { hanzi: '爆米花', pinyin: 'bàomǐhuā', meaning: 'Bỏng ngô' },
  chocolate: { hanzi: '巧克力', pinyin: 'qiǎokèlì', meaning: 'Sô-cô-la' },
  apple_pie: { hanzi: '苹果派', pinyin: 'píngguǒ pài', meaning: 'Bánh táo' },
  pumpkin_pie: { hanzi: '南瓜派', pinyin: 'nánguā pài', meaning: 'Bánh bí ngô' },
  cherry_pie: { hanzi: '樱桃派', pinyin: 'yīngtáo pài', meaning: 'Bánh anh đào' },
  blueberry_pie: { hanzi: '蓝莓派', pinyin: 'lánméi pài', meaning: 'Bánh việt quất' },
  apple_juice: { hanzi: '苹果汁', pinyin: 'píngguǒ zhī', meaning: 'Nước ép táo' },
  orange_juice: { hanzi: '橙汁', pinyin: 'chéngzhī', meaning: 'Nước cam' },
  carrot_juice: { hanzi: '胡萝卜汁', pinyin: 'húluóbo zhī', meaning: 'Nước cà rốt' },
  watermelon_juice: { hanzi: '西瓜汁', pinyin: 'xīguā zhī', meaning: 'Nước dưa hấu' },
  strawberry_jam: { hanzi: '草莓酱', pinyin: 'cǎoméi jiàng', meaning: 'Mứt dâu' },
  blueberry_jam: { hanzi: '蓝莓酱', pinyin: 'lánméi jiàng', meaning: 'Mứt việt quất' },
  coffee_cake: { hanzi: '咖啡蛋糕', pinyin: 'kāfēi dàngāo', meaning: 'Bánh cà phê' },
};
const ITEM_IDS = Object.keys(ITEM_ZH);
const qtyOf = (items, id) => Math.max(1, Math.min(99, Math.trunc(items?.[id] ?? 1)));

/** Chọn tối đa 2 món trong đơn có từ tiếng Trung; đơn không món nào khớp -> 1-2 từ nông trại ngẫu nhiên. */
function pickOrderParts(items) {
  const known = Object.keys(items ?? {}).filter((id) => ITEM_ZH[id]);
  const parts = known.slice(0, 2).map((id) => ({ key: `item:${id}`, id, qty: qtyOf(items, id), ...ITEM_ZH[id] }));
  if (parts.length) return parts;
  const ids = [...ITEM_IDS].sort(() => Math.random() - 0.5).slice(0, 1 + (Math.random() < 0.5 ? 1 : 0));
  return ids.map((id) => ({ key: `item:${id}`, id, qty: 1 + Math.floor(Math.random() * 5), ...ITEM_ZH[id] }));
}
/** Pinyin của một từ trong câu: ẩn (＿＿) khi cấp >= 2 và từ đã "Đã thuộc" (>= 3 lần đúng). */
const orderPyOf = (w, level) => (level >= 2 && masteryOf(w.key) >= MASTERY_SHOW_PINYIN_UNTIL ? '＿＿' : w.pinyin);

/**
 * Sinh thử thách đọc câu theo cấp HSK mục tiêu. Trả { zh, pinyin, answer, options[4], words } —
 * answer/options là gloss tiếng Việt của món khách cần; words = các từ xuất hiện trong câu.
 */
export function buildOrderChallenge(items, level = hskTarget()) {
  const parts = pickOrderParts(items);
  if (!parts.length) return null;
  const [a, b] = parts;
  const qa = `${a.qty}`;
  const qb = b ? `${b.qty}` : null;
  const pa = orderPyOf(a, level);
  const pb = b ? orderPyOf(b, level) : null;
  let zh; let py;
  if (level <= 1) {
    zh = b ? `我要${qa}个${a.hanzi}和${qb}个${b.hanzi}。` : `我要${qa}个${a.hanzi}。`;
    py = b ? `wǒ yào ${qa} gè ${pa} hé ${qb} gè ${pb}.` : `wǒ yào ${qa} gè ${pa}.`;
  } else if (level <= 3) {
    zh = b ? `你好！请帮我准备${qa}份${a.hanzi}和${qb}个${b.hanzi}，谢谢！` : `你好！请给我${qa}份${a.hanzi}，谢谢！`;
    py = b ? `nǐ hǎo! qǐng bāng wǒ zhǔnbèi ${qa} fèn ${pa} hé ${qb} gè ${pb}, xièxie!` : `nǐ hǎo! qǐng gěi wǒ ${qa} fèn ${pa}, xièxie!`;
  } else {
    zh = b ? `由于最近天气转凉，我想订购一批新鲜的${a.hanzi}和${b.hanzi}来招待客人。` : `由于最近天气转凉，我想订购一批新鲜的${a.hanzi}，请在明天之前送到。`;
    py = b ? `yóuyú zuìjìn tiānqì zhuǎn liáng, wǒ xiǎng dìnggòu yī pī xīnxiān de ${pa} hé ${pb} lái zhāodài kè rén.`
      : `yóuyú zuìjìn tiānqì zhuǎn liáng, wǒ xiǎng dìnggòu yī pī xīnxiān de ${pa}, qǐng zài míngtiān zhīqián sòngdào.`;
  }
  const gloss = (p) => `${p.qty} ${p.meaning}`;
  const answer = parts.map(gloss).join(' + ');
  const used = new Set(parts.map((p) => p.id));
  const wrong = [];
  for (const id of [...ITEM_IDS].sort(() => Math.random() - 0.5)) {
    if (wrong.length >= 3) break;
    if (used.has(id)) continue;
    const w = ITEM_ZH[id];
    const alt = { ...w, id, qty: 1 + Math.floor(Math.random() * 6) };
    const g = gloss(alt);
    if (g !== answer && !wrong.includes(g)) wrong.push(g);
  }
  while (wrong.length < 3) wrong.push(`？ ${ITEM_ZH[rand(ITEM_IDS)].meaning}`);
  return { zh, pinyin: py, answer, options: [answer, ...wrong].sort(() => Math.random() - 0.5), words: parts };
}

/**
 * Modal thử thách đọc hiểu cho một đơn `{ items: {id: qty} }` — cùng engine với phiên học:
 * modal .mft-vh, streak/dailyGoal chung (studyPoint), +2 thành thạo mỗi từ trong câu khi đúng.
 * Không gửi action server — thưởng nằm ở localStorage + tiến độ ngày.
 */
export async function openOrderChallenge({ items, toast = null } = {}) {
  closeQuiz();
  ensureStylesheet(CSS_HREF);
  const r = ensureRoot();
  const level = hskTarget();
  const ch = buildOrderChallenge(items, level);
  if (!ch) { toast?.(t('farm.study.noSentence'), { kind: 'info' }); return { ok: false, code: 'NO_SENTENCE' }; }

  let resolveOut = null;
  const out = new Promise((res) => { resolveOut = res; });
  pendingOut = resolveOut;
  let finished = false;
  let phase = 'quiz';   // 'quiz' -> 'summary' (thẻ tóm tắt ~1.2 s) -> done
  const done = (res) => { pendingOut = null; closeQuiz(); resolveOut?.(res); return res; };

  const el = h('div.mft-pop.mft-quiz.mft-vh.mft-oq', { role: 'dialog', 'aria-label': t('farm.study.orderTitle') });
  const optsEl = h('div.mft-opts');
  const cardEl = h('div.mft-vh-card');
  const footEl = h('div.mft-vh-foot');

  const sendDone = () => {
    if (finished) return;
    finished = true;
    for (const w of ch.words) {
      noteVocabSeen(w.key, w);
      bumpMasteryBy(w.key, w, 2);
    }
    const d = studyPoint();
    if (d.harvestNow) toast?.(t('farm.study.harvest', { n: d.goal }), { kind: 'info' });
    else toast?.(t('farm.study.pointToast', { c: d.count, g: d.goal }), { kind: 'info' });
    done({ ok: true });
  };

  cardEl.append(
    h('button.mft-vh-spkbig', { type: 'button', title: t('farm.study.listenAgain'), on: { click: () => speakZh(ch.zh) } }, '🔊'),
    h('div.mft-oq-zh', ch.zh),
    h('div.mft-pinyin', ch.pinyin),
    h('div.mft-meaning', t('farm.study.orderQ')),
  );
  footEl.append(h('span.mft-vh-count', t('farm.study.orderFoot', { lvl: hskLabel(level) })));
  el.append(
    h('div.mft-quiz-head', {},
      h('button.mft-x', { type: 'button', 'aria-label': t('farm.study.close'), on: { click: () => (phase === 'summary' ? sendDone() : done({ ok: false, code: 'CANCELLED' })) } }, '✕')),
    h('div.mft-tag', t('farm.study.orderTag', { lvl: hskLabel(level) })),
    cardEl,
    optsEl,
    footEl,
    ttsNoteEl(),
  );

  for (const o of ch.options) {
    optsEl.append(h('button.mft-opt', {
      type: 'button', dataset: { v: o },
      on: { click: (e) => {
        const b = e.currentTarget;
        if (b.disabled || b.classList.contains('mft-wrong') || phase !== 'quiz') return;
        if (o === ch.answer) {
          phase = 'summary';
          optsEl.querySelectorAll('.mft-opt').forEach((x) => {
            x.disabled = true;
            if (x.dataset.v === ch.answer) x.classList.add('mft-right');
          });
          optsEl.hidden = true;
          footEl.hidden = true;
          cardEl.replaceChildren(
            h('div.mft-vh-ok', t('farm.study.right')),
            h('div.mft-oq-zh', ch.zh),
            h('div.mft-pinyin', ch.pinyin),
            h('div.mft-vh-meaning', t('farm.study.customerNeed', { a: ch.answer })),
          );
          speakZh(ch.zh);
          summaryTimer = setTimeout(sendDone, 1200);
        } else {
          // Sai 1 lần = khóa câu: hiện đáp án đúng ~1.4s rồi đóng, KHÔNG cộng điểm thành thạo.
          b.classList.add('mft-wrong'); shake(b); speakZh(ch.zh);
          phase = 'wrong';
          optsEl.querySelectorAll('.mft-opt').forEach((x) => {
            x.disabled = true;
            if (x.dataset.v === ch.answer) x.classList.add('mft-right');
          });
          optsEl.hidden = true;
          footEl.hidden = true;
          cardEl.replaceChildren(
            h('div.mft-vh-ok', t('farm.study.wrong')),
            h('div.mft-oq-zh', ch.zh),
            h('div.mft-pinyin', ch.pinyin),
            h('div.mft-vh-meaning', t('farm.study.customerNeed', { a: ch.answer })),
          );
          summaryTimer = setTimeout(() => done({ ok: false, code: 'WRONG' }), 1400);
        }
      } },
    }, o));
  }
  speakZh(ch.zh);
  r.append(el);
  openEl = el;
  return out;
}

/**
 * Tự gắn nút ⚡ 学习加速 ngay cạnh thanh đếm ngược `el` (tìm phần tử timer trong el hoặc chính el).
 * Idempotent qua `data-study-attached`; trả về nút đã gắn (null khi el rỗng). `ctx` = { act, getState, toast }.
 */
export function attachStudyAccelerate(el, ctx, target) {
  if (!el || el.dataset?.studyAttached === '1') return null;
  const timerEl = el.querySelector?.('.pn-timer, .hud-timer, [data-ends], .timer') ?? el;
  const host = timerEl.parentElement && timerEl.parentElement !== el ? timerEl.parentElement : el;
  const btn = studyAccelerateButton({
    act: ctx.act, getState: ctx.getState, target, toast: ctx.toast,
    cls: 'pn-chipbtn',
  });
  btn.dataset.studyAttached = '1';
  host.append(btn);
  el.dataset.studyAttached = '1';
  return btn;
}
