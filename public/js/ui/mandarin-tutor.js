// Mandarin Tutor — lớp "học tiếng Trung từ con số 0" cấy vào Harvest Hollow.
// Nghe các sự kiện nông trại (store 'fx') và bật popup học nhỏ gọn:
//   gieo hạt          -> batch từ mới theo cấp HSK (12 từ/ngày) + thẻ từ cây lần đầu
//   tưới nước         -> mini-quiz 1 câu theo cấp HSK (nghĩa/Pinyin/chữ/thanh điệu/nghe/cloze)
//   thu hoạch/đơn hàng -> ưu tiên ôn SRS các từ sắp quên + thẻ từ
// Dữ liệu: panels/mandarin (port từ yeutiengtrung) + vocab-pool.js (~11k từ HSK 0→7-9).
// Dữ liệu: panels/mandarin (port từ yeutiengtrung) + FARM_WORDS (ytt-farm.js).
// Tiến độ học: localStorage của Mandarin Bloom (store.js) — sống sót qua reload,
// tách theo farmer slot; thưởng nông trại đi qua action `mandarinStudy` (server-side).
// Mọi module panels/mandarin nạp BẰNG DYNAMIC IMPORT: chúng kéo ~9MB data course,
// import tĩnh sẽ thổi phồng eager graph (test integrate.eager-graph).
import { ensureStylesheet, h } from './dom.js';
import { assetUrl } from '../net/asset-base.js';

const CSS_HREF = '/css/mandarin-tutor.css';
const LS_KEY = 'hh-mandarin-tutor-v1';
const PILL_MS = 4000;               // thẻ từ nổi tự biến mất sau 4s — không chặn màn chơi
// Nhịp độ học theo 3 chế độ người chơi tự chọn trên HUD:
//   chill     — chỉ thẻ nổi + phát âm, KHÔNG bao giờ tự bật quiz
//   balanced  — thẻ nổi thường xuyên, quiz thưởng hiếm (>=4 phút VÀ >=5 thao tác)
//   hardcore  — quiz gần như mỗi thao tác (>=12s) để cày SRS nhanh
const QUIZ_GAP_MS = { chill: Infinity, balanced: 240000, hardcore: 12000 };
const QUIZ_ACTIONS = { balanced: 5, hardcore: 1 };   // số thao tác nông trại tối thiểu giữa 2 quiz tự động
const CARD_MS = 9000;              // thẻ thông tin tự đóng sau 9s

// ---- từ điển cây trồng -> tiếng Trung -------------------------------------------------------------
// crop id (shared/content/crops.js) -> từ Hán/Pinyin/nghĩa. Nguồn: FARM_WORDS + bổ sung.
const CROP_ZH = {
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
};

// ---- modules của Mandarin Bloom (lazy) --------------------------------------------------------------
// { speech, store: progress, logic: getLevelInfo, ytt: {loadYtt, vocabMap, farmStudy}, FARM_WORDS }
let modsPromise = null;
function mods() {
  modsPromise ??= Promise.all([
    import('./panels/mandarin/speech.js'),
    import('./panels/mandarin/store.js'),
    import('./panels/mandarin/logic.js'),
    import('./panels/mandarin/ytt.js'),
    import('./panels/mandarin/vocab-pool.js'),
    import('./panels/mandarin/data/ytt-farm.js'),
    import('./panels/mandarin/daily-quests.js'),
    import('./panels/mandarin/roadmap.js'),
    import('./panels/mandarin/day-exercises.js'),
  ]).then(([speech, store, logic, ytt, pool, farm, quests, road, dex]) => ({
    speak: speech.speak,
    progress: store.progress,
    getLevelInfo: logic.getLevelInfo,
    loadYtt: ytt.loadYtt,
    vocabMap: ytt.vocabMap,
    farmStudy: ytt.farmStudy,
    // VocabPoolManager (~11k từ HSK)
    loadPool: pool.loadPool,
    pickStudyWord: pool.pickStudyWord,
    poolQuestion: pool.poolQuestion,
    recordAnswer: pool.recordAnswer,
    recordSeen: pool.recordSeen,
    masteryOf: pool.masteryOf,
    isDue: pool.isDue,
    FARM_WORDS: farm.FARM_WORDS,
    // Bảng nhiệm vụ ngày + streak (localStorage theo slot)
    questState: quests.questState,
    bumpQuest: quests.bumpQuest,
    claimQuest: quests.claimQuest,
    QUEST_DEFS: quests.QUEST_DEFS,
    // Roadmap1095: lộ trình 1.095 bài học — cấp game = bài học
    roadmap: road,
    // Nội dung đầy đủ của bài (exercises/deep_sections) -> câu hỏi + phần học
    dex,
  })).catch((err) => { modsPromise = null; throw err; });
  return modsPromise;
}

// ---- trạng thái nhỏ của tutor ----------------------------------------------------------------------
function loadTutor() {
  try {
    const d = JSON.parse(localStorage.getItem(LS_KEY) ?? '{}');
    const mode = ['chill', 'balanced', 'hardcore'].includes(d.mode) ? d.mode : 'balanced';
    return { seen: new Set(d.seen ?? []), learned: new Set(d.learned ?? []), lastQuiz: 0,
      mode, clean: !!d.clean,
      bank: d.bank && typeof d.bank === 'object' ? d.bank : {} };   // id -> {h,p,m,l,d} từ đã học (cho SRS ôn bài cũ)
  } catch { return { seen: new Set(), learned: new Set(), lastQuiz: 0, mode: 'balanced', clean: false, bank: {} }; }
}
function saveTutor(t) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ seen: [...t.seen], learned: [...t.learned],
      mode: t.mode, clean: !!t.clean, bank: t.bank }));
  } catch { /* private window */ }
}

let vocabPromise = null;
function farmVocab(m) {
  vocabPromise ??= m.loadYtt('core').then((mod) => m.vocabMap(mod)).catch(() => null);
  return vocabPromise;
}

/** Lưu từ vào Sổ tay (`ytt:<hanzi>`) nếu từ có trong ngân hàng từ vựng. */
async function saveWord(m, pid, hanzi) {
  try {
    const map = await farmVocab(m);
    const w = map?.get(hanzi);
    if (!w) return false;
    const p = m.progress.load(pid);
    if (!p.savedWords.includes(w.id)) {
      const np = m.progress.toggleSaveWord(pid, w.id);
      return np.savedWords.includes(w.id);
    }
    return false;
  } catch { return false; }
}

function wordFor(cropId) {
  const zh = CROP_ZH[cropId];
  if (!zh) return null;
  return { ...zh, id: `crop-${cropId}` };
}

// ---- popup DOM -------------------------------------------------------------------------------------
let root = null;
let current = null;   // { el, timer }

function ensureRoot() {
  if (root) return root;
  ensureStylesheet(CSS_HREF);
  root = h('div.mft-root');
  document.body.append(root);
  return root;
}

function closePop() {
  if (current?.timer) clearTimeout(current.timer);
  current?.el.remove();
  current = null;
}

function showPop(build, { ms = CARD_MS } = {}) {
  closePop();
  const r = ensureRoot();
  const el = build();
  r.append(el);
  current = { el, timer: ms > 0 ? setTimeout(closePop, ms) : null };
  return el;
}

const BLOOM_VFX = assetUrl('/assets/vfx');
const BLOOM_IMG = assetUrl('/assets/bloom');
const MB = assetUrl('/assets/mb');
const MB_VFX = `${MB}/vfx`;
const MB_ART = `${MB}/lesson-art`;

/** Full-screen-ish celebration overlay (confetti/rays/streak) — tự xoá sau ms, không chặn click. */
function celebrateFx(...names) {
  const wrap = h('div.mft-celebrate', { 'aria-hidden': 'true' },
    ...names.map((n) => h('img', { src: `${MB_VFX}/${n}.svg`, alt: '' })));
  document.body.append(wrap);
  setTimeout(() => wrap.remove(), 2800);
}

/** Ảnh minh hoạ nhỏ cho từng loại mục trong popup "Học bài" (lesson-art webp của asset kit). */
const LESSON_ART = {
  theory: 'grammar', words: 'vocab', reading: 'reading', dialogue: 'dialogue',
  wordtree: 'vocab', practice: 'quiz', intro: 'intro', summary: 'done',
};
const lessonArt = (kind) => LESSON_ART[kind] ? h('img.mft-lart', { src: `${MB_ART}/${LESSON_ART[kind]}.webp`, alt: '', loading: 'lazy' }) : null;

function wordCard({ hanzi, pinyin, meaning, tag, note, ms }) {
  return showPop(() => h('div.mft-pop.mft-card', { role: 'dialog' },
    h('img.mft-bloom', { src: `${BLOOM_VFX}/mb-vfx-blossom-corner.svg`, alt: '', 'aria-hidden': 'true' }),
    h('img.mft-mascot', { src: `${BLOOM_IMG}/mascot-reading.png`, alt: '', 'aria-hidden': 'true' }),
    h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
    h('div.mft-tag', tag),
    h('div.mft-hanzi-row',
      h('span.mft-hanzi', { on: { click: () => mods().then((m) => m.speak(hanzi)) } }, hanzi),
      h('button.mft-speak', { type: 'button', title: 'Nghe phát âm', on: { click: () => mods().then((m) => m.speak(hanzi)) } }, '🔊')),
    h('div.mft-pinyin', pinyin),
    h('div.mft-meaning', meaning),
    note ? h('div.mft-note', note) : null,
  ), { ms });
}

// ---- pools cho quiz mở rộng (thanh điệu / nét viết) ---------------------------------------------------
// TONES_DATA của ytt-ref: 4 thanh × mẫu {syllable, hanzi, pinyin, vietnamese, vietPhonetic}.
// WRITING_CHARACTERS: data.js (8 chữ khóa học, có strokes[]) + ytt-ref (17 chữ HSK, strokeCount).
let poolsPromise = null;
function quizPools(m) {
  poolsPromise ??= Promise.all([
    m.loadYtt('ref').catch(() => null),
    import('./panels/mandarin/data.js').catch(() => null),
  ]).then(([ref, course]) => {
    const tones = [];
    for (const t of ref?.TONES_DATA ?? []) {
      for (const s of t.samples ?? []) {
        if (s?.syllable && s?.hanzi) tones.push({ ...s, tone: t.toneNumber, toneName: t.name });
      }
    }
    const writeChars = [
      ...(course?.WRITING_CHARACTERS ?? []).map((c) => ({ hanzi: c.hanzi, pinyin: c.pinyin, meaning: c.meaning, strokes: c.strokes?.length ?? 0 })),
      ...(ref?.WRITING_CHARACTERS ?? []).map((c) => ({ hanzi: c.hanzi, pinyin: c.pinyin, meaning: c.meaning ?? c.vietPhonetic ?? '', strokes: c.strokeCount ?? 0 })),
    ].filter((c) => c.hanzi && c.strokes > 0);
    return { tones, writeChars, radicals: ref?.KANGXI_214 ?? [], padChars: course?.WRITING_CHARACTERS ?? [] };
  }).catch(() => ({ tones: [], writeChars: [], radicals: [], padChars: [] }));
  return poolsPromise;
}

// bỏ dấu thanh để nhóm các biến thể cùng vần (mā/má/mǎ/mà -> ma)
const TONE_MARKS = {
  'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a', 'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
  'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i', 'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
  'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u', 'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'v',
  'ń': 'n', 'ň': 'n', 'ǹ': 'n', 'ḿ': 'm',
};
const stripTone = (s) => [...String(s)].map((ch) => TONE_MARKS[ch] ?? ch).join('');

function toneQuestion(pools) {
  // nhóm mẫu theo vần; chỉ hỏi nhóm có >= 2 biến thể thanh
  const groups = new Map();
  for (const s of pools.tones) {
    const k = stripTone(s.syllable);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
  }
  const usable = [...groups.values()].filter((g) => new Set(g.map((s) => s.syllable)).size >= 2);
  if (!usable.length) return null;
  const g = usable[Math.floor(Math.random() * usable.length)];
  const answer = g[Math.floor(Math.random() * g.length)];
  return {
    prompt: `“${answer.hanzi}” (${answer.vietnamese ?? answer.meaning ?? ''}) đọc là âm nào?`,
    speak: answer.hanzi,
    options: quizOptions(answer.syllable, g.map((s) => s.syllable)),
    answer: answer.syllable,
    explain: `${answer.hanzi} = ${answer.syllable} (${answer.vietPhonetic ?? answer.toneName ?? ''})`,
  };
}

function strokeQuestion(pools) {
  const c = pools.writeChars[Math.floor(Math.random() * pools.writeChars.length)];
  const n = c.strokes;
  const counts = [...new Set([n - 2, n - 1, n, n + 1, n + 2].filter((x) => x > 0 && x <= 30))];
  const options = quizOptions(String(n), counts.filter((x) => String(x) !== String(n)).map(String));
  return {
    prompt: `Chữ “${c.hanzi}” (${c.pinyin} — ${c.meaning}) có bao nhiêu nét viết?`,
    speak: c.hanzi,
    options, answer: String(n),
    explain: `${c.hanzi} có ${n} nét — luyện viết ở tab Viết (写)`,
  };
}

// ---- quiz nhanh 1 câu --------------------------------------------------------------------------------
function quizOptions(correct, pool) {
  const others = [...new Set(pool.filter((x) => x !== correct))];
  const picks = [];
  for (let i = 0; picks.length < 3 && i < others.length * 3; i++) {
    const v = others[(i * 7) % others.length];
    if (!picks.includes(v)) picks.push(v);
  }
  return [correct, ...picks].sort(() => Math.random() - 0.5);
}

function buildQuiz(word, pools, poolWords) {
  const kinds = ['meaning', 'pinyin', 'hanzi'];
  if (pools?.tones?.length) kinds.push('tone');
  if (pools?.writeChars?.length) kinds.push('stroke');
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === 'tone') return toneQuestion(pools) ?? buildQuiz(word, { tones: [], writeChars: pools?.writeChars }, poolWords);
  if (kind === 'stroke') return strokeQuestion(pools);
  const distractMeanings = [...new Set(poolWords.map((w) => w.meaning))].filter((m) => m !== word.meaning);
  const distractPinyin = [...new Set(poolWords.map((w) => w.pinyin))].filter((p) => p !== word.pinyin);
  const distractHanzi = [...new Set(poolWords.map((w) => w.hanzi))].filter((z) => z !== word.hanzi);

  if (kind === 'meaning') {
    return {
      prompt: `“${word.hanzi}” (${word.pinyin}) nghĩa là gì?`,
      speak: word.hanzi,
      options: quizOptions(word.meaning, distractMeanings), answer: word.meaning,
      explain: `${word.hanzi} (${word.pinyin}) = ${word.meaning}`,
    };
  }
  if (kind === 'pinyin') {
    return {
      prompt: `Chữ “${word.hanzi}” (${word.meaning}) đọc là?`,
      speak: word.hanzi,
      options: quizOptions(word.pinyin, distractPinyin), answer: word.pinyin,
      explain: `${word.hanzi} đọc là ${word.pinyin}`,
    };
  }
  return {
    prompt: `Từ nghĩa “${word.meaning}” viết bằng chữ Hán nào?`,
    speak: null,
    options: quizOptions(word.hanzi, distractHanzi), answer: word.hanzi,
    explain: `${word.meaning} = ${word.hanzi} (${word.pinyin})`,
  };
}

/** Hiển thị một câu hỏi bất kỳ (shape {prompt,speak,options,answer,explain}) — dùng chung cho quiz cây & pool HSK. */
function showQuestion(q, onResult, tag = '💧 Ôn nhanh — tưới nước') {
  window.__hhTutorQ = q;   // debug hook (cùng nhóm __hhMandarinTutor)
  let answered = false;
  const el = h('div.mft-pop.mft-quiz', { role: 'dialog' });
  const finish = (ok) => {
    if (answered) return;
    answered = true;
    onResult?.(ok);
    const btns = el.querySelectorAll('.mft-opt');
    btns.forEach((b) => {
      b.disabled = true;
      if (b.dataset.v === q.answer) b.classList.add('mft-right');
      else if (b.dataset.v === q.picked) b.classList.add('mft-wrong');
    });
    el.querySelector('.mft-explain')?.remove();
    el.append(h('div.mft-explain', ok ? `✓ ${q.explain}` : `✗ ${q.explain}`));
    // Bloom VFX: tia sáng khi đúng, rung/xước khi sai (SVG self-contained của Mandarin Bloom)
    el.append(h('img.mft-fx', {
      src: `${BLOOM_VFX}/${ok ? 'mb-vfx-correct-answer-rays' : 'mb-vfx-incorrect-wobble-marks'}.svg`,
      alt: '', 'aria-hidden': 'true',
    }));
    if (ok && q.fx2) el.append(h('img.mft-fx.mft-fx2', { src: `${MB_VFX}/${q.fx2}.svg`, alt: '', 'aria-hidden': 'true' }));
    if (current?.timer) clearTimeout(current.timer);
    current.timer = setTimeout(closePop, 5000);
  };
  // Bỏ qua 1 chạm: đóng ngay, không gọi onResult -> không thưởng cũng không phạt SRS.
  const skip = () => {
    if (answered) return;
    answered = true;
    onResult?.(null);
    closePop();
  };

  el.append(
    h('img.mft-bloom', { src: `${BLOOM_VFX}/mb-vfx-blossom-corner.svg`, alt: '', 'aria-hidden': 'true' }),
    h('div.mft-quiz-head', {},
      h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: skip } }, '✕'),
      h('button.mft-skip', { type: 'button', on: { click: skip } }, '⏭ Bỏ qua')),
    h('div.mft-tag', tag),
    h('div.mft-q', q.prompt),
    q.speak ? h('button.mft-speak', { type: 'button', on: { click: () => mods().then((m) => m.speak(q.speak)) } }, '🔊 Nghe') : null,
    h('div.mft-opts', q.options.map((o) =>
      h('button.mft-opt', {
        type: 'button', dataset: { v: o },
        on: { click: () => { q.picked = o; finish(o === q.answer); } },
      }, o))),
  );
  showPop(() => el, { ms: 0 });
}

function showQuiz(word, pools, poolWords, onResult, tag = '💧 Ôn nhanh — tưới nước') {
  showQuestion(buildQuiz(word, pools, poolWords), onResult, tag);
}

// ---- Thẻ từ nổi (non-blocking pill): thay mọi popup chặn màn khi thao tác nông trại --------------
// Hiện ở góc dưới màn hình 4 giây: Hanzi + Pinyin + Nghĩa + nút nghe (zh-CN, nhẹ). Tự biến mất,
// không modal, không nuốt click — game chạy mượt 0 độ trễ.
let pill = null;   // { el, timer, hanzi }

function closePill() {
  if (pill?.timer) clearTimeout(pill.timer);
  pill?.el.remove();
  pill = null;
}

function showPill({ hanzi, pinyin, meaning, tag, ms = PILL_MS, speak: doSpeak = true }) {
  // Kéo tưới cả ruộng cùng một cây: không replay pill/TTS nếu từ giống hệt đang hiện.
  if (pill && pill.hanzi === hanzi) return pill.el;
  closePill();
  ensureStylesheet(CSS_HREF);
  const el = h('div.mft-pill', { role: 'status' },
    tag ? h('span.mft-pill-tag', tag) : null,
    h('button.mft-pill-hanzi', {
      type: 'button', title: 'Nghe phát âm',
      on: { click: () => mods().then((m) => m.speak(hanzi, { rate: 0.92 })).catch(() => {}) },
    }, hanzi),
    h('span.mft-pill-info', {},
      h('b.mft-pill-pinyin', pinyin),
      h('i.mft-pill-meaning', meaning)),
  );
  document.body.append(el);
  pill = { el, timer: ms > 0 ? setTimeout(closePill, ms) : null, hanzi };
  if (doSpeak) mods().then((m) => m.speak(hanzi, { rate: 0.92 })).catch(() => {});
  return el;
}

// ---- sự kiện nông trại -------------------------------------------------------------------------------
export function initMandarinTutor({ store, ui }) {
  const tutor = loadTutor();
  let pid = store.pid ?? 'p1';
  let combo = 0;   // chuỗi câu quiz đúng liên tiếp -> server trả hạt giống ở mốc 3/5/…
  let lastQKind = null;   // dạng câu hỏi lượt trước — 6 dạng xoay vòng, không lặp 2 dạng liên tiếp
  const ctx = { act: (type, args) => store.act(type, args) };
  let actions = 0;        // số thao tác nông trại của mình kể từ quiz tự động gần nhất
  let actionsAtQuiz = 0;  // mốc `actions` lúc quiz tự động gần nhất
  let lastCropId = null;  // cây gần nhất đang chăm — cho nút boost "Vẽ nét"
  let boostBar = null;    // thanh nút "Kỹ năng Tăng Tốc" tự nguyện
  let modeChip = null;    // công tắc Chill / Cân bằng / Cày từ trên HUD
  let lastGateHint = 0;   // throttle toast nhắc chốt bài (xpHeld / lessonGate của đồng đội)

  /** modules lazy + badge dock (cấp độ HSK, số từ cần ôn SRS thật từ vocab-pool). */
  const refreshBadge = () => {
    mods().then((m) => {
      m.loadPool().then((pl) => {
        try {
          const p = m.progress.load(pid);
          const now = Date.now();
          let due = 0;
          for (const w of pl.all) if (m.isDue(p, w.id, now)) due += 1;
          const lvl = m.roadmap.roadLevel(p);
          ui.panels.badge('mandarin', due > 0 ? due : null, due > 0 ? 'calm' : null);
          // ghi cấp độ + số từ cần ôn vào tooltip nút dock (dataset.tip của dock-mini)
          const btn = document.querySelector('[data-dock="mandarin"]');
          if (btn) {
            const base = btn.dataset.tipBase ?? (btn.dataset.tipBase = btn.dataset.tip ?? '');
            btn.dataset.tip = `${base} · 中文 Bài ${lvl}/${m.roadmap.ROADMAP_TOTAL}${due > 0 ? ` · ${due} từ cần ôn` : ''}`;
          }
        } catch { /* ui chưa sẵn sàng */ }
      }).catch(() => {});
    }).catch(() => {});
  };

  const awardLocal = (m, xp) => {
    try { m.progress.awardXp(pid, xp); } catch { /* ignore */ }
    refreshBadge();
  };

  // ---- Chế độ nhịp độ học (Chill / Cân bằng / Cày từ) ----------------------------------------------
  const MODE_META = {
    chill: { icon: '😌', label: 'Thư giãn', tip: 'Chỉ nghe phát âm + thẻ từ nổi. Quiz chỉ khi bạn tự bấm.' },
    balanced: { icon: '⚖️', label: 'Cân bằng', tip: 'Thẻ từ thường xuyên; thỉnh thoảng 1 câu hỏi thưởng (mỗi ~4 phút).' },
    hardcore: { icon: '🔥', label: 'Cày từ', tip: 'Quiz gần như mỗi thao tác — cày nhanh 11.000+ từ HSK.' },
  };
  const mode = () => tutor.mode ?? 'balanced';
  const setMode = (v) => { tutor.mode = v; saveTutor(tutor); paintModeChip(); paintBoostBar(); };

  /** Quiz tự động chỉ khi: không ở chill, đủ lâu VÀ đủ thao tác kể từ lần trước. */
  function autoQuizOk() {
    const gap = QUIZ_GAP_MS[mode()] ?? QUIZ_GAP_MS.balanced;
    if (!Number.isFinite(gap)) return false;
    return Date.now() - tutor.lastQuiz >= gap && (actions - actionsAtQuiz) >= (QUIZ_ACTIONS[mode()] ?? 5);
  }
  /** Đánh dấu vừa hiện quiz (tự động lẫn tự nguyện) để cooldown đếm đúng. */
  function markQuiz() { tutor.lastQuiz = Date.now(); actionsAtQuiz = actions; }

  /** Câu hỏi đang mở? (popup bất kỳ của tutor) — tránh chồng quiz. */
  function popOpen() { return !!current; }

  function paintModeChip() {
    if (!modeChip) return;
    const meta = MODE_META[mode()] ?? MODE_META.balanced;
    modeChip.textContent = `${meta.icon} ${meta.label}`;
    modeChip.dataset.mode = mode();
    modeChip.title = meta.tip;
  }

  /** Công tắc 3 trạng thái gắn vào thanh HUD (.hud-tr); fallback fixed góc phải nếu chưa có. */
  function ensureModeChip() {
    if (modeChip) return modeChip;
    ensureStylesheet(CSS_HREF);
    const host = document.querySelector('.hud-tr');
    modeChip = h('button.mft-mode', {
      type: 'button', dataset: { mode: mode() },
      title: MODE_META[mode()]?.tip ?? '',
      on: {
        click: () => {
          const order = ['chill', 'balanced', 'hardcore'];
          setMode(order[(order.indexOf(mode()) + 1) % order.length]);
        },
      },
    });
    if (host) host.append(modeChip);
    else { modeChip.style.position = 'fixed'; modeChip.style.top = '12px'; modeChip.style.right = '14px'; modeChip.style.zIndex = '61'; document.body.append(modeChip); }
    paintModeChip();
    return modeChip;
  }

  // ---- Thanh "Kỹ năng Tăng Tốc" tự nguyện: quiz/vẽ nét/SRS chỉ khi NGƯỜI CHƠI bấm -------------------
  const BOOSTS = [
    { id: 'word', icon: '🌱', label: 'Từ mới', tip: 'Từ chưa học của bài đang học' },
    { id: 'srs', icon: '🧠', label: 'Ôn SRS', tip: 'Câu hỏi ôn các từ sắp quên (SRS bài cũ)' },
    { id: 'write', icon: '✍️', label: 'Vẽ nét', tip: 'Luyện viết nét chữ Hán của bài (StrokePad)' },
    { id: 'talk', icon: '💬', label: 'Hội thoại', tip: 'Hội thoại NPC của bài — chọn câu đáp đúng' },
    { id: 'gate', icon: '⚔️', label: 'Chốt bài', tip: 'Xem tiến độ & chốt cấp lên bài tiếp theo' },
    { id: 'pest', icon: '🐛', label: 'Sâu bệnh', tip: 'Ôn SRS — diệt sâu trên luống cây', hidden: true },
  ];

  function paintBoostBar() {
    if (!boostBar) return;
    for (const b of BOOSTS) {
      const btn = boostBar.querySelector(`[data-boost="${b.id}"]`);
      if (btn) btn.hidden = !!(b.id === 'pest' && !pest);
    }
  }

  function ensureBoostBar() {
    if (boostBar) return boostBar;
    ensureStylesheet(CSS_HREF);
    boostBar = h('div.mft-boost', { role: 'toolbar', 'aria-label': 'Kỹ năng học tự nguyện' });
    // phone: 7 nút skill che ~200px mép phải — chỉ hiện nút ⚡, bấm mới mở (mft-boost-open)
    boostBar.append(h('button.mft-boost-btn.mft-boost-fab', {
      type: 'button', 'aria-expanded': 'false', title: 'Kỹ năng học tự nguyện',
      on: { click: (e) => {
        const open = boostBar.classList.toggle('mft-boost-open');
        e.currentTarget.setAttribute('aria-expanded', String(open));
      } },
    }, '⚡'));
    for (const b of BOOSTS) {
      boostBar.append(h('button.mft-boost-btn.mft-boost-item', {
        type: 'button', dataset: { boost: b.id }, title: b.tip, hidden: b.id === 'pest',
        on: { click: () => runBoost(b.id) },
      }, `${b.icon} ${b.label}`));
    }
    boostBar.append(h('button.mft-boost-btn.mft-boost-hide', {
      type: 'button', title: 'Ẩn thanh công cụ học — UI gọn hơn (bấm 🎓 góc phải để hiện lại)',
      on: { click: () => setClean(true) },
    }, '– Ẩn công cụ'));
    document.body.append(boostBar);
    paintBoostBar();
    return boostBar;
  }

  // ---- UI gọn: ẩn mọi thanh công cụ học (boost bar, chip chế độ/cấp/nhiệm vụ/phòng) -----------
  let cleanBack = null;
  function applyClean() { document.body.classList.toggle('mft-clean', !!tutor.clean); }
  function setClean(v) {
    tutor.clean = !!v; saveTutor(tutor); applyClean();
    if (v) ui.toast?.('✨ UI gọn — bấm 🎓 góc phải màn hình để hiện lại thanh công cụ', { ms: 3500 });
  }
  function ensureCleanBack() {
    if (cleanBack) return cleanBack;
    cleanBack = h('button.mft-clean-back', {
      type: 'button', title: 'Hiện lại thanh công cụ học tiếng Trung',
      on: { click: () => setClean(false) },
    }, '🎓');
    document.body.append(cleanBack);
    return cleanBack;
  }

  /** Mở một "kỹ năng học" theo yêu cầu — luôn opt-in, luôn có nút Bỏ qua trên câu hỏi. */
  function runBoost(id) {
    mods().then(async (m) => {
      if (id === 'word') {
        const w = await pillWord(m);
        if (w) {
          const pr = m.progress.load(pid);
          const dayId = m.roadmap.roadActiveDay(pr);
          showPill({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning || '', tag: `📚 Từ mới · Bài ${dayId}` });
          m.bumpQuest?.(pid, 'words', w.id);
          m.farmStudy(ctx, 'vocab', 4); awardLocal(m, 2);
        } else ui.toast?.('📚 Bài này đã học hết từ — chuyển bài hoặc chờ bài mới', { ms: 3500 });
      } else if (id === 'srs') {
        // Ôn SRS chỉ hiện câu từ ĐẾN HẠN thật — không còn fallback lẫn quiz bài mới
        const lq = await lessonQuiz(m, '🧠 Ôn SRS — tự nguyện', { dueOnly: true });
        if (lq?.due) showBoostQuestion(m, lq, '🧠 Ôn SRS — tự nguyện');
        else ui.toast?.('🎉 Không còn từ nào cần ôn — giỏi quá!', { kind: 'love', ms: 3500 });
      } else if (id === 'write') {
        const { d, words } = await lessonCtx(m);
        await maybeStrokePad(m, lastCropId, words, d?.d ?? null);
      } else if (id === 'talk') {
        if (!(await dialogueQuiz(m))) ui.toast?.('💬 Bài này chưa có hội thoại — thử bài khác', { ms: 3000 });
      } else if (id === 'gate') {
        gatePop();
      } else if (id === 'pest' && pest) {
        showPestQuestion();
      }
    }).catch(() => {});
  }

  /** Quiz tự nguyện (từ nút boost): ghi nhận SRS + gate + thưởng giống quiz thường. */
  function showBoostQuestion(m, lq, tag) {
    markQuiz();
    showQuestion(lq.q, (ok) => quizResult(m, lq, ok), tag);
  }

  // ---- Roadmap 1.095 bài: Cấp game = Bài học -------------------------------------------------------
  // Mọi nội dung (thẻ từ, quiz, vẽ nét, hội thoại) CHỈ xoay quanh bài đang học + ≤20% từ SRS cũ.
  const roadCache = new Map();   // `${pid}:${dayId}` -> { d, words }

  /** Bài đang học của pid: { d, words } — review>0 thì học bài ôn lại. */
  async function lessonCtx(m) {
    const pr = m.progress.load(pid);
    const dayId = m.roadmap.roadActiveDay(pr);
    const key = `${pid}:${dayId}`;
    if (!roadCache.has(key)) {
      const d = await m.roadmap.day(dayId).catch(() => null);
      const words = d ? await m.roadmap.lessonWords(d).catch(() => []) : [];
      roadCache.set(key, { d, words });
      if (words.length) {
        for (const w of words) tutor.bank[w.id] = { h: w.hanzi, p: w.pinyin, m: w.meaning, l: w.level, d: dayId };
        // bank phình theo số bài đã học — giữ ~600 mục gần nhất (object giữ thứ tự chèn)
        const keys = Object.keys(tutor.bank);
        if (keys.length > 600) for (const k of keys.slice(0, keys.length - 600)) delete tutor.bank[k];
        saveTutor(tutor);
      }
    }
    return roadCache.get(key);
  }

  // ---- Dữ liệu nét chữ Hán theo cụm bài (/strokes/chunk-NN.json — makemeahanzi, lazy) --------
  const strokeChunks = new Map();
  function strokePaths(dayId, m) {
    const n = Math.min(Math.ceil(Math.max(1, dayId | 0) / 30), Math.ceil(m.roadmap.ROADMAP_TOTAL / 30));
    const file = `/strokes/chunk-${String(n).padStart(2, '0')}.json`;
    if (!strokeChunks.has(file)) {
      strokeChunks.set(file, fetch(file).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    return strokeChunks.get(file);
  }

  /** Từ wordStates/SRS của các bài CŨ (day < bài hiện tại) đang đến hạn ôn — nguồn cho 20% ôn tập. */
  function dueOldWords(m, pr, currentDay) {
    const out = [];
    for (const [id, snap] of Object.entries(tutor.bank ?? {})) {
      const dm = /^rm(\d+):/.exec(id);
      if (!dm || Number(dm[1]) >= currentDay) continue;
      if (!m.isDue(pr, id)) continue;
      out.push({ id, hanzi: snap.h, pinyin: snap.p, meaning: snap.m, level: snap.l || 1, lessonDay: Number(dm[1]) });
    }
    return out;
  }

  /** Từ bài hiện tại ưu tiên chưa học -> đang học -> đến hạn (SRS trong bài). */
  function lessonPick(m, words, pr) {
    if (!words?.length) return null;
    const fresh = words.filter((w) => (m.masteryOf(pr, w.id) ?? 0) === 0);
    const bag = fresh.length ? fresh : words;
    return m.pickStudyWord(bag, pr, Date.now(), pid) ?? bag[0];
  }

  /** Quiz 1 câu theo bài: ~20% từ SRS đến hạn (bài cũ + từ bài đang học dở), còn lại từ vựng bài N.
   *  peers = từ bài + bank cũ. Trả về { word, q, day, review, due } — `due` = câu này là ôn SRS thật. */
  async function lessonQuiz(m, tag, { dueOnly = false } = {}) {
    const { d, words } = await lessonCtx(m);
    if (!d) return null;
    const pr = m.progress.load(pid);
    const due = [...dueOldWords(m, pr, d.d), ...words.filter((w) => m.isDue(pr, w.id))];
    let word = null, fromDue = false;
    if (due.length && (dueOnly || Math.random() < 0.2)) {
      word = m.pickStudyWord(due, pr, Date.now(), pid);
      fromDue = !!word;
    }
    if (!word) word = lessonPick(m, words, pr);
    if (!word && due.length) { word = m.pickStudyWord(due, pr, Date.now(), pid); fromDue = !!word; }
    if (!word) return null;
    const peers = [...words];
    const seenH = new Set(peers.map((w) => w.hanzi));
    for (const w of due) if (!seenH.has(w.hanzi)) { peers.push(w); seenH.add(w.hanzi); if (peers.length > 60) break; }
    for (const w of Object.values(tutor.bank ?? {})) {
      if (peers.length > 90) break;
      if (!seenH.has(w.h)) { peers.push({ id: `bk:${w.h}`, hanzi: w.h, pinyin: w.p, meaning: w.m, level: w.l || 1 }); seenH.add(w.h); }
    }
    const pools = await quizPools(m);
    const q = m.poolQuestion(word, peers, null, { avoid: lastQKind, radicals: pools.radicals });
    lastQKind = q.kind ?? null;
    return { word, q, day: d.d, review: m.roadmap.roadReview(pr) > 0, due: fromDue };
  }

  /** Ghi kết quả quiz vào SRS + gate tiến độ bài (không ghi gate khi đang ôn bài cũ). */
  function quizResult(m, lq, ok) {
    if (ok == null) return;
    combo = ok ? combo + 1 : 0;
    if (ok) { m.farmStudy(ctx, 'mini', 8, combo); awardLocal(m, 4); m.bumpQuest?.(pid, 'quiz'); }
    m.recordAnswer(pid, lq.word, ok).catch(() => {});
    if (!lq.review) {
      const p = m.progress.load(pid);
      m.progress.save(pid, m.roadmap.bumpRoadGate(p, lq.day, 'q', ok));
    }
  }

  /** Từ cho thẻ nổi: ưu tiên từ CHƯA học của bài; ghi 'seen' + gate 'w'. */
  async function pillWord(m) {
    const { words } = await lessonCtx(m);
    const w = lessonPick(m, words, m.progress.load(pid));
    if (!w) return null;
    const pr = m.progress.load(pid);
    const review = m.roadmap.roadReview(pr) > 0;
    m.recordSeen(pid, w.id).catch(() => {});
    if (!review) {
      m.progress.save(pid, m.roadmap.bumpRoadGate(pr, m.roadmap.roadActiveDay(pr), 'w', w.id));
    }
    return w;
  }

  // ---- chip "Cấp N/1095" trên HUD + popup tiến độ bài + Chốt Bài -----------------------------------
  let lvlChip = null;

  function ensureLevelChip() {
    if (lvlChip) return lvlChip;
    ensureStylesheet(CSS_HREF);
    const host = document.querySelector('.hud-tr');
    lvlChip = h('button.mft-lvl', {
      type: 'button',
      on: { click: () => gatePop() },
    });
    if (host) host.append(lvlChip);
    else { lvlChip.style.cssText = 'position:fixed;top:12px;right:14px;z-index:61'; document.body.append(lvlChip); }
    paintLevelChip();
    return lvlChip;
  }

  async function paintLevelChip() {
    if (!lvlChip) return;
    try {
      const m = await mods();
      const pr = m.progress.load(pid);
      const dayId = m.roadmap.roadActiveDay(pr);
      const review = m.roadmap.roadReview(pr);
      const meta = await m.roadmap.metaOf(dayId).catch(() => null);
      const year = Math.ceil(dayId / 365);
      const wk = Math.ceil(((dayId - 1) % 365) / 7) + 1;
      const dw = ((dayId - 1) % 7) + 1;
      lvlChip.textContent = `📖 ${dayId}/${m.roadmap.ROADMAP_TOTAL}${review ? ' ↺' : ''}`;
      const st = await gateChipStatus(m);
      const held = store.state?.farm?.xpHeld ?? 0;
      lvlChip.title = `Năm ${year} - Tuần ${wk} - Ngày ${dw}${meta?.t ? ` • ${meta.t}` : ''}`
        + (review ? ' — đang ôn lại' : '')
        + (st ? `\nBài này: từ ${st.seen}/${st.total} · quiz ${st.quizOk}/${st.quizTot} đúng${st.ready ? ' · ✓ SẴN SÀNG CHỐT BÀI' : ''}` : '')
        + (held > 0 ? `\n⏸ ${held} XP đang chờ — chốt bài để mở khóa cấp nông trại` : '');
      lvlChip.classList.toggle('mft-lvl-ready', !!st?.ready && !review);
    } catch { /* chưa sẵn sàng */ }
  }

  /** Từ mới + quiz gate của bài hiện tại cho chip (không load cả lesson nếu chưa cần). */
  async function gateChipStatus(m) {
    try {
      const pr = m.progress.load(pid);
      if (m.roadmap.roadReview(pr)) return null;
      const { d, words } = await lessonCtx(m);
      if (!d) return null;
      return m.roadmap.gateStatus(pr, d, words);
    } catch { return null; }
  }

  /** Chế độ học của RIÊNG người chơi này (lưu trong progress.roadmap.mode):
   *  'auto' (mặc định) = theo số người chơi trong phòng; 'solo' = học 1 mình (ít quiz làm phiền
   *  từ hoạt động của bạn học); 'coop' = đầy đủ tương tác đôi. KHÔNG đổi luật farm — cổng
   *  lessonGate/xpHeld vẫn tính trên server cho mọi người chơi. */
  const STUDY_MODES = ['auto', 'solo', 'coop'];
  const studyMode = (m) => {
    const mode = m.progress.load(pid)?.roadmap?.mode;
    if (mode === 'solo' || mode === 'coop') return mode;
    return Object.keys(store.state?.players ?? {}).length > 1 ? 'coop' : 'solo';
  };

  /** Popup tiến độ bài: từ mới / luyện tập / hội thoại + nút Chốt Bài + chọn bài ôn lại. */
  function gatePop() {
    mods().then(async (m) => {
      const pr = m.progress.load(pid);
      const dayId = m.roadmap.roadActiveDay(pr);
      const review = m.roadmap.roadReview(pr);
      const { d, words } = await lessonCtx(m);
      const meta = d ?? await m.roadmap.metaOf(dayId).catch(() => null);
      const st = d ? m.roadmap.gateStatus(pr, d, words) : null;
      const year = Math.ceil(dayId / 365);
      const wk = Math.ceil(((dayId - 1) % 365) / 7) + 1;
      const dw = ((dayId - 1) % 7) + 1;

      const rows = [];
      if (st) {
        rows.push(h('div.mft-qrow', {}, h('span.mft-qname', '📕 Từ mới'), h('span.mft-qprog', `${st.seen}/${st.total} (${st.wordsPct}%)`)));
        rows.push(h('div.mft-qrow', {}, h('span.mft-qname', '✏️ Bài thi'), h('span.mft-qprog',
          `${st.quizOk}/${st.quizTot} đúng đã luyện · bài thi 20 câu cần ≥${Math.ceil(EXAM_LEN * 0.8)} đúng`)));
        if (st.needDlg) rows.push(h('div.mft-qrow', {}, h('span.mft-qname', '💬 Hội thoại'), h('span.mft-qprog', st.dlgDone ? '✓ 1/1' : '▫️ 0/1')));
      }
      const nav = h('div.mft-gnav', {},
        h('button.mft-gbtn', { type: 'button', on: { click: () => setReview(Math.max(1, dayId - 1)) } }, '◀ Bài trước'),
        h('span.mft-gday', `Bài ${dayId}`),
        h('button.mft-gbtn', { type: 'button', on: { click: () => setReview(Math.min(m.roadmap.roadLevel(pr), dayId + 1)) } }, 'Bài sau ▶'));
      const reviewBtn = review
        ? h('button.btn.btn--primary.mft-claim', {
          type: 'button',
          on: { click: () => { m.progress.save(pid, { ...m.progress.load(pid), roadmap: { ...m.progress.load(pid).roadmap, review: 0 } }); roadCache.clear(); closePop(); paintLevelChip(); ui.toast?.(`📖 Về Bài ${m.roadmap.roadLevel(m.progress.load(pid))} — học chính`, { ms: 3000 }); } },
        }, '🏠 Về bài đang học')
        : null;
      const chotBtn = (!review && st?.ready)
        ? h('button.btn.btn--primary.mft-claim', {
          type: 'button',
          on: { click: () => { closePop(); levelUpChallenge(m, d, words); } },
        }, `⚔️ Chốt Bài & Lên Cấp ${Math.min(m.roadmap.ROADMAP_TOTAL, m.roadmap.roadLevel(pr) + 1)}`)
        : (!review && st && !st.ready
          ? h('div.mft-gwait', `🔒 Cần xem ≥80% từ bài${st.needDlg ? ' + xong hội thoại' : ''} để mở bài thi 20 câu`)
          : null);
      // Chưa đủ điều kiện chốt: vẫn cho LÀM BÀI luyện ngay trong popup (ghi tiến độ gate 'q'/'w'),
      // thay vì bắt người chơi tự quay lại farm chờ quiz tự động — nhất là ở chế độ Chill.
      const practiceBtn = (!review && st && !st.ready)
        ? h('button.btn.btn--ghost.mft-claim', {
          type: 'button',
          on: { click: () => { closePop(); practiceSet(m, d, words); } },
        }, '✏️ Luyện quiz bài này ngay')
        : null;
      // Nội dung đầy đủ của bài yeutiengtrung (lazy /roadmap/days/day-NNNN.json ~30KB):
      // phần "Học bài" (lý thuyết/từ/câu đọc/hội thoại/thẻ) + "Bài tập" (toàn bộ exercises).
      const lessonBtn = d ? h('button.btn.btn--ghost.mft-claim', {
        type: 'button',
        on: { click: () => { closePop(); lessonPop(m, d); } },
      }, '📖 Học bài') : null;
      const exBtn = d?.ex ? h('button.btn.btn--ghost.mft-claim', {
        type: 'button',
        on: { click: () => { closePop(); exerciseSet(m, d); } },
      }, `📝 Bài tập${d.ex ? ` (${d.ex})` : ''}`) : null;
      // Chế độ học Solo/Duo: chỉ đổi trải nghiệm học (ít quiz từ hoạt động của bạn học, text popup);
      // cổng cấp farm vẫn do server tính chung mọi người chơi.
      const curMode = pr?.roadmap?.mode ?? 'auto';
      const players = Object.keys(store.state?.players ?? {}).length;
      const effMode = curMode === 'auto' ? (players > 1 ? 'coop' : 'solo') : curMode;
      const modeName = { auto: 'Tự động', solo: '👤 Solo', coop: '👥 Duo' };
      const modeBtn = h('button.btn.btn--ghost.mft-claim', {
        type: 'button',
        on: { click: () => {
          const next = STUDY_MODES[(STUDY_MODES.indexOf(curMode) + 1) % STUDY_MODES.length];
          const p2 = m.progress.load(pid);
          m.progress.save(pid, { ...p2, roadmap: { ...p2.roadmap, mode: next } });
          roadCache.clear();
          ui.toast?.(`⚙️ Chế độ học: ${modeName[next]}${next === 'auto' ? ` (${effMode === 'coop' ? 'Duo' : 'Solo'})` : ''}`, { ms: 2500 });
          closePop(); gatePop();
        } },
      }, `⚙️ ${modeName[curMode]}${curMode === 'auto' ? ` (${effMode === 'coop' ? 'Duo' : 'Solo'})` : ''}`);
      const el = h('div.mft-pop.mft-quest-pop', { role: 'dialog' },
        h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
        h('div.mft-tag', `📖 Cấp ${dayId}/${m.roadmap.ROADMAP_TOTAL} — Năm ${year} · Tuần ${wk} · Ngày ${dw}`),
        meta?.t ? h('div.mft-gtheme', meta.t) : null,
        h('div.mft-gfarm', effMode === 'solo'
          ? '🚜 Chế độ Solo: ít quiz làm phiến hơn — cấp nông trại vẫn theo cổng bài chung của phòng.'
          : '🚜 Cấp nông trại chỉ lên khi CẢ HAI người chơi cùng chốt bài — XP vượt mức được giữ lại và trả sau.'),
        h('div.mft-qrows', ...rows),
        nav,
        chotBtn, practiceBtn, lessonBtn, exBtn, reviewBtn, modeBtn,
      );
      showPop(() => el, { ms: 0 });
    }).catch(() => {});
  }

  function setReview(day) {
    mods().then((m) => {
      const p = m.progress.load(pid);
      const lvl = m.roadmap.roadLevel(p);
      const target = day === 0 ? 0 : Math.min(lvl, Math.max(1, day));
      m.progress.save(pid, { ...p, roadmap: { ...p.roadmap, review: target } });
      roadCache.clear();
      paintLevelChip();
      ui.toast?.(target ? `📖 Ôn lại Bài ${target} — nội dung game chuyển sang bài này` : `📖 Học chính Bài ${lvl}`, { ms: 3500 });
      gatePop();
    }).catch(() => {});
  }

  /** Bài thi chốt cấp (giống đề thi của khóa yeutiengtrung): 20 câu lấy từ dữ liệu 1.095 bài —
   *  ~80% từ bài đang học + ~20% từ SRS các bài cũ đến hạn, 7 dạng câu hỏi xoay vòng không trùng
   *  cho cùng một từ. Đạt >=16/20 (80%) -> lên cấp + thưởng Xu & hạt giống. Mỗi câu trả lời cũng
   *  ghi gate 'q' của bài (bài thi chính là 20 lượt quiz mà gate yêu cầu). */
  const EXAM_LEN = 20;
  const EXAM_PASS = Math.ceil(EXAM_LEN * 0.8);          // 16
  const EXAM_KINDS = ['meaning', 'pinyin', 'hanzi', 'tone', 'syllable', 'radical', 'listen'];

  async function levelUpChallenge(m, d, words) {
    const pr = m.progress.load(pid);
    const level = m.roadmap.roadLevel(pr);
    if (level >= m.roadmap.ROADMAP_TOTAL) { ui.toast?.('🏆 Bạn đã hoàn thành cả 1.095 bài!', { kind: 'love', ms: 5000 }); return; }
    const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    // ~20% câu hỏi từ từ SRS bài cũ đang đến hạn (đúng thiết kế "tối đa 20% từ ôn tập" của khóa)
    const due = dueOldWords(m, pr, d.d).filter((w) => !words.some((x) => x.id === w.id));
    const oldPick = shuffle([...due]).slice(0, Math.min(4, due.length));
    const lessonBag = shuffle([...words]);
    if (!lessonBag.length && !oldPick.length) { ui.toast?.('⚠️ Bài này chưa đủ từ để kiểm tra', { ms: 3000 }); return; }
    // deck 20 câu: bài học chiếm phần còn lại, từ SRS cũ rải ngẫu nhiên vào
    const deck = [];
    for (let i = 0; i < EXAM_LEN - oldPick.length; i++) deck.push(lessonBag[i % Math.max(1, lessonBag.length)]);
    for (const w of oldPick) deck.splice(Math.floor(Math.random() * (deck.length + 1)), 0, w);
    // peers nhiễu: từ bài + từ SRS cũ + bank các bài đã học
    const peers = [...words];
    const seenH = new Set(peers.map((w) => w.hanzi));
    for (const w of due) { if (seenH.has(w.hanzi)) continue; peers.push(w); seenH.add(w.hanzi); if (peers.length > 60) break; }
    for (const w of Object.values(tutor.bank ?? {})) {
      if (peers.length > 90) break;
      if (!seenH.has(w.h)) { peers.push({ id: `bk:${w.h}`, hanzi: w.h, pinyin: w.p, meaning: w.m, level: w.l || 1 }); seenH.add(w.h); }
    }
    const pools = await quizPools(m);
    // mỗi từ không lặp dạng câu hỏi: vòng EXAM_KINDS, bỏ kind đã dùng cho từ đó
    const usedKinds = new Map();
    const list = deck.filter(Boolean).map((word) => {
      const used = usedKinds.get(word.id) ?? new Set();
      usedKinds.set(word.id, used);
      let kind = null;
      const off = Math.floor(Math.random() * EXAM_KINDS.length);
      for (let k = 0; k < EXAM_KINDS.length && !kind; k++) {
        const cand = EXAM_KINDS[(off + k) % EXAM_KINDS.length];
        if (!used.has(cand)) kind = cand;
      }
      kind ??= EXAM_KINDS[Math.floor(Math.random() * EXAM_KINDS.length)];
      used.add(kind);
      const q = m.poolQuestion(word, peers, kind, { radicals: pools.radicals });
      lastQKind = q.kind ?? lastQKind;
      return { word, q };
    });
    if (list.length < 10) { ui.toast?.('⚠️ Bài này chưa đủ từ để kiểm tra', { ms: 3000 }); return; }
    markQuiz();
    let i = 0, okCount = 0, skipped = 0;
    const finish = () => {
      if (okCount >= EXAM_PASS) {
        const p = m.progress.load(pid);
        const next = Math.min(m.roadmap.ROADMAP_TOTAL, level + 1);
        m.progress.save(pid, { ...p, roadmap: { ...p.roadmap, level: next, review: 0 } });
        roadCache.clear();
        combo += 1;
        m.farmStudy(ctx, 'lesson', 40, 5);          // thưởng lớn: Xu + gói hạt giống (combo 5)
        ctx.act?.('lessonGate', { lesson: level }); // cổng cấp farm: level N cần bài N-1 của MỌI người chơi
        awardLocal(m, 30);
        m.bumpQuest?.(pid, 'quiz');
        ui.toast?.(`🎉 CHỐT BÀI THÀNH CÔNG ${okCount}/${list.length}! Lên Cấp ${next} — nhận Xu + hạt giống!`, { kind: 'love', ms: 6000 });
        celebrateFx('mb-vfx-celebration-confetti', 'mb-vfx-celebration-rays');
        paintLevelChip();
      } else {
        ui.toast?.(`🏅 Chưa đạt ${Math.round((EXAM_PASS / EXAM_LEN) * 100)}% (${okCount}/${list.length}, cần ≥${EXAM_PASS}) — ôn thêm rồi chốt lại nhé`, { ms: 4500 });
      }
    };
    const next = () => {
      if (i >= list.length) { finish(); return; }
      const { word, q } = list[i++];
      q.fx2 = combo >= 3 ? 'mb-vfx-streak-flame' : null;
      showQuestion(q, (ok) => {
        if (ok == null) { skipped++; next(); return; }
        combo = ok ? combo + 1 : 0;
        { const p3 = m.progress.load(pid); m.progress.save(pid, m.roadmap.bumpRoadGate(p3, d.d, 'q', ok)); }
        if (ok) {
          okCount++;
          m.farmStudy(ctx, 'mini', 8, combo);
          awardLocal(m, 4);
          m.bumpQuest?.(pid, 'quiz');
          m.recordAnswer(pid, word, true).catch(() => {});
        } else {
          m.recordAnswer(pid, word, false).catch(() => {});
        }
        setTimeout(next, ok ? 350 : 900);
      }, `⚔️ Bài thi ${i}/${list.length} — cần ≥${EXAM_PASS} đúng`);
    };
    next();
  }

  /** Luyện quiz bài hiện tại NGAY trong popup (nút "Luyện quiz bài này ngay" khi chưa đủ điều kiện chốt):
   *  `count` câu từ bài, mỗi câu ghi gate 'q' (và 'w' cho từ đã xem trong câu hỏi) + SRS + thưởng nhỏ.
   *  Xong mở lại gatePop để thấy tiến độ mới — đủ điều kiện thì nút Chốt Bài hiện ra. Bỏ qua (Bỏ qua/✕)
   *  không tính gì. Không lên cấp: đó là việc của levelUpChallenge. */
  async function practiceSet(m, d, words, count = 8) {
    const bag = [...words];
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const picked = bag.slice(0, Math.min(count, bag.length));
    if (!picked.length) { ui.toast?.('⚠️ Bài này chưa có từ để luyện', { ms: 3000 }); return; }
    const pools = await quizPools(m);
    const list = [];
    for (const w of picked) {
      const peers = words.filter((x) => x !== w).slice(0, 60);
      const q = m.poolQuestion(w, peers, null, { avoid: lastQKind, radicals: pools.radicals });
      lastQKind = q.kind ?? null;
      list.push({ word: w, q });
    }
    markQuiz();
    let i = 0;
    const next = () => {
      if (i >= list.length) { paintLevelChip(); gatePop(); return; }
      const { word, q } = list[i++];
      q.fx2 = combo >= 3 ? 'mb-vfx-streak-flame' : null;
      showQuestion(q, (ok) => {
        if (ok == null) { next(); return; }
        combo = ok ? combo + 1 : 0;
        const p = m.progress.load(pid);
        m.progress.save(pid, m.roadmap.bumpRoadGate(m.roadmap.bumpRoadGate(p, d.d, 'q', ok), d.d, 'w', word.id));
        if (ok) {
          m.farmStudy(ctx, 'mini', 8, combo); awardLocal(m, 4); m.bumpQuest?.(pid, 'quiz');
          m.recordAnswer(pid, word, true).catch(() => {});
        } else {
          m.recordAnswer(pid, word, false).catch(() => {});
        }
        setTimeout(next, ok ? 350 : 900);
      }, `✏️ Luyện Bài ${d.d} ${i}/${list.length}`);
    };
    next();
  }

  // ---- Nội dung đầy đủ của bài (yeutiengtrung day-NNNN.json): Học bài + Bài tập ---------------------

  /** Popup "Học bài": mục tiêu, lý thuyết, từ mới, bài đọc, hội thoại, thẻ pinyin, nét chữ.
   *  Fetch lazy /roadmap/days/day-NNNN.json (~30KB) — chỉ tải khi người chơi bấm. */
  function lessonPop(m, d) {
    showPop(() => h('div.mft-pop.mft-lesson', { role: 'dialog' },
      h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
      h('div.mft-tag', `📖 Đang tải Bài ${d.d}…`)));
    m.roadmap.dayFull(d.d).then((full) => {
      if (!full) { closePop(); ui.toast?.('⚠️ Không tải được nội dung bài', { ms: 3000 }); return; }
      const intro = m.dex.lessonIntro(full);
      const sections = m.dex.lessonSections(full);
      const cards = m.dex.lessonFlashcards(full);
      const strokeItems = m.dex.lessonStrokes(full);
      const qs = m.dex.lessonQuestions(full);
      const speakZh = (zh) => zh && mods().then((mm) => mm.speak(zh)).catch(() => {});

      const wordRow = (w) => h('div.mft-lrow', {},
        h('button.mft-lhanzi', { type: 'button', on: { click: () => speakZh(w.hanzi) } }, w.hanzi),
        h('span.mft-lpy', w.pinyin ?? ''),
        h('span.mft-lvi', w.vietnamese ?? w.meaning ?? ''),
        w.note ? h('small.mft-lnote', w.note) : null,
        w.example?.hanzi ? h('small.mft-lex', `${w.example.hanzi} — ${w.example.pinyin ?? ''} — ${w.example.vietnamese ?? ''}`) : null);

      const head = (kind, title) => h('h4.mft-lh', lessonArt(kind), title);
      const secNodes = sections.map((s) => {
        if (s.kind === 'theory') return h('section.mft-lsec', {},
          head('theory', s.title),
          (s.body ?? '').split('\n').filter((l) => l.trim()).map((l) => h('p.mft-lp', l.trim())));
        if (s.kind === 'words') return h('section.mft-lsec', {},
          head('words', s.title), s.items.map(wordRow));
        if (s.kind === 'reading') return h('section.mft-lsec', {},
          head('reading', s.title),
          s.sentences.map((s2) => h('div.mft-lrow', {},
            h('button.mft-lhanzi', { type: 'button', on: { click: () => speakZh(s2.hanzi) } }, s2.hanzi),
            h('span.mft-lpy', s2.pinyin ?? ''), h('span.mft-lvi', s2.vietnamese ?? ''))));
        if (s.kind === 'dialogue') return h('section.mft-lsec', {},
          head('dialogue', s.title),
          s.lines.map((l) => h('div.mft-ldlg', { 'data-side': l.side ?? '' },
            h('b.mft-lsp', l.speaker ?? ''),
            h('button.mft-lhanzi', { type: 'button', on: { click: () => speakZh(l.hanzi) } }, l.hanzi),
            h('span.mft-lpy', l.pinyin ?? ''),
            h('span.mft-lvi', l.vietnamese ?? ''))));
        if (s.kind === 'wordtree' && s.seed?.hanzi) return h('section.mft-lsec', {},
          head('wordtree', s.title),
          h('div.mft-lrow', {},
            h('button.mft-lhanzi', { type: 'button', on: { click: () => speakZh(s.seed.hanzi) } }, s.seed.hanzi),
            h('span.mft-lpy', s.seed.pinyin ?? ''), h('span.mft-lvi', s.seed.meaning ?? s.seed.vietPhonetic ?? '')),
          (s.branches ?? []).filter((b) => b?.hanzi).slice(0, 12).map((b) => h('div.mft-lrow', {},
            h('span.mft-lhanzi', b.hanzi), h('span.mft-lpy', b.pinyin ?? ''), h('span.mft-lvi', b.meaning ?? b.vietnamese ?? ''))));
        if (s.kind === 'practice') return h('section.mft-lsec', {},
          head('practice', s.title),
          h('p.mft-lp', `Bài này có ${qs.length} câu luyện tập — bấm “📝 Bài tập” bên dưới để làm.`));
        return null;
      }).filter(Boolean);

      const cardNodes = cards.map((c) => h('button.mft-flip', {
        type: 'button',
        on: { click: (e) => e.currentTarget.classList.toggle('on') },
      }, h('span.mft-flip-front', c.front), h('span.mft-flip-back', c.back || '↺')));

      const strokeNodes = [...(intro?.strokes ?? []), ...strokeItems].slice(0, 16).map((s) =>
        h('span.mft-stroke', {}, h('b', s.stroke ?? s.name ?? ''), s.name ? ` ${s.name}` : '', s.example ? ` · ${s.example}` : '', s.viet ? ` — ${s.viet}` : ''));
      const radicalNodes = (intro?.radicals ?? []).slice(0, 16).map((r) =>
        h('span.mft-radical', {}, `${r.radical ?? r.char ?? ''} ${r.meaning ?? r.vietnamese ?? ''}`.trim()));

      const el = h('div.mft-pop.mft-lesson', { role: 'dialog' },
        h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
        h('div.mft-tag', `📖 Bài ${d.d} — ${d.t ?? ''}`),
        h('img.mft-lhero', { src: `${MB_ART}/intro.webp`, alt: '', 'aria-hidden': 'true' }),
        intro?.objectives?.length ? h('section.mft-lsec', {},
          head('intro', '🎯 Mục tiêu bài học'),
          intro.objectives.map((o) => h('p.mft-lp', `• ${o}`))) : null,
        intro?.grammar?.length ? h('section.mft-lsec', {},
          head('theory', '📐 Ngữ pháp'),
          intro.grammar.map((g) => h('p.mft-lp', typeof g === 'string' ? g : (g.title ?? g.rule ?? JSON.stringify(g))))) : null,
        intro?.summary ? h('section.mft-lsec', {}, head('summary', '📝 Tóm tắt'), h('p.mft-lp', intro.summary)) : null,
        ...secNodes,
        cards.length ? h('section.mft-lsec', {}, h('h4.mft-lh', '🃏 Thẻ Pinyin — chạm để lật'),
          h('div.mft-flips', ...cardNodes)) : null,
        strokeNodes.length ? h('section.mft-lsec', {}, h('h4.mft-lh', '✏️ Nét & bộ thủ'),
          h('div.mft-chips', ...strokeNodes, ...radicalNodes)) : null,
        qs.length ? h('div.mft-lesson-foot', {},
          h('button.btn.btn--primary.mft-claim', {
            type: 'button',
            on: { click: () => { closePop(); exerciseSet(m, d, full); } },
          }, `📝 Làm bài tập (${qs.length} câu)`)) : null);
      showPop(() => el, { ms: 0 });
    }).catch(() => { closePop(); });
  }

  /** Chạy toàn bộ exercises của bài (đã quy về câu hỏi trắc nghiệm) — tuần tự qua showQuestion.
   *  Mỗi câu đúng: thưởng mini + ghi gate 'q' của bài + SRS không áp (bài tập không gắn 1 từ). */
  function exerciseSet(m, d, full = null) {
    const run = (f) => {
      const list = m.dex.lessonQuestions(f);
      if (!list.length) { ui.toast?.('⚠️ Bài này chưa có câu hỏi luyện tập', { ms: 3000 }); gatePop(); return; }
      markQuiz();
      let i = 0, okCount = 0, skip = 0;
      const next = () => {
        if (i >= list.length) {
          const pct = Math.round((okCount / Math.max(1, list.length - skip)) * 100);
          if (okCount > 0) { m.farmStudy(ctx, 'quiz', Math.min(30, okCount * 2), combo); awardLocal(m, 10); m.bumpQuest?.(pid, 'quiz'); }
          ui.toast?.(`📝 Xong bài tập Bài ${d.d}: ${okCount}/${list.length - skip} đúng (${pct}%)${skip ? ` · bỏ qua ${skip}` : ''}`, { kind: okCount ? 'ok' : 'info', ms: 5000 });
          if (pct >= 70) celebrateFx('mb-vfx-success-rays');
          combo = 0;
          paintLevelChip(); gatePop();
          return;
        }
        const q = list[i++];
        q.fx2 = combo >= 3 ? 'mb-vfx-streak-flame' : null;
        showQuestion(q, (ok) => {
          if (ok == null) { skip++; next(); return; }
          combo = ok ? combo + 1 : 0;
          if (ok) okCount++;
          { const p = m.progress.load(pid); m.progress.save(pid, m.roadmap.bumpRoadGate(p, d.d, 'q', ok)); }
          if (ok) { m.farmStudy(ctx, 'mini', 8, combo); awardLocal(m, 4); m.bumpQuest?.(pid, 'quiz'); }
          setTimeout(next, ok ? 350 : 900);
        }, `📝 Bài tập Bài ${d.d} ${i}/${list.length}`);
      };
      next();
    };
    if (full) { run(full); return; }
    showPop(() => h('div.mft-pop.mft-card', { role: 'dialog' },
      h('div.mft-tag', `📝 Đang tải bài tập Bài ${d.d}…`)));
    m.roadmap.dayFull(d.d).then((f) => {
      if (!f) { closePop(); ui.toast?.('⚠️ Không tải được bài tập', { ms: 3000 }); return; }
      closePop(); run(f);
    }).catch(() => { closePop(); });
  }

  // ---- VocabPoolManager: batch từ mới trong ngày + quiz theo cấp HSK + ôn SRS -------------------------

  /** Batch 12 từ của ngày theo cấp mục tiêu (đổi ngày thì rút lại). */
  // lessonQuiz/lessonCtx/pillWord/gate helpers định nghĩa ở block Roadmap phía trên.

  /** Mini-quiz 1 câu: CHỈ tự động khi chế độ != chill và đủ cooldown (thời gian + số thao tác).
   *  Nội dung = bài học hiện tại (+≤20% SRS bài cũ). Luôn có nút Bỏ qua. */
  function maybeQuiz(cropId, tag) {
    if (popOpen() || !autoQuizOk()) return;
    markQuiz();
    setTimeout(() => {
      if (popOpen()) return;
      mods().then(async (m) => {
        const lq = await lessonQuiz(m, tag);
        if (lq) {
          showQuestion(lq.q, (ok) => quizResult(m, lq, ok), tag);
          return;
        }
        // fallback an toàn: quiz từ vựng cây trồng nếu bài chưa nạp được
        const pools = await quizPools(m);
        const zh = wordFor(cropId) ?? m.FARM_WORDS[Math.floor(Math.random() * m.FARM_WORDS.length)];
        showQuiz(zh, pools, m.FARM_WORDS, (ok) => {
          if (ok == null) return;
          combo = ok ? combo + 1 : 0;
          if (ok) { m.farmStudy(ctx, 'mini', 8, combo); awardLocal(m, 4); m.bumpQuest?.(pid, 'quiz'); }
        }, tag);
      }).catch(() => {});
    }, 400);
  }

  /** Pill từ vựng bài học hiện tại — từ chưa học ưu tiên, ghi SRS 'seen' + gate 'w'. */
  function showLessonPill(m, { tag, farmKind = 'vocab', xp = 4 } = {}) {
    return pillWord(m).then((w) => {
      if (!w) return false;
      const pr = m.progress.load(pid);
      const dayId = m.roadmap.roadActiveDay(pr);
      showPill({
        hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning || '',
        tag: `${tag} · 📖 Bài ${dayId}`,
      });
      if (farmKind) m.farmStudy(ctx, farmKind, xp);
      awardLocal(m, 2);
      refreshBadge();
      paintLevelChip();
      return true;
    }).catch(() => false);
  }

  /** Gieo hạt: pill từ bài học (0 modal). Lần đầu mỗi loại cây vẫn ghi nhận từ cây vào Sổ tay. */
  function onPlanted(ev) {
    const cropId = ev?.crop;
    lastCropId = cropId ?? lastCropId;
    const zh = wordFor(cropId);
    const firstOfCrop = zh && !tutor.seen.has(cropId);
    if (firstOfCrop) {
      tutor.seen.add(cropId);
      saveTutor(tutor);
      setTimeout(() => {
        mods().then((m) => {
          saveWord(m, pid, zh.hanzi).then((saved) => { if (saved) { refreshBadge(); m.bumpQuest?.(pid, 'words', zh.hanzi); } });
          tutor.learned.add(zh.hanzi); saveTutor(tutor);
        }).catch(() => {});
      }, 150);
    }
    mods().then((m) => showLessonPill(m, { tag: '🌱 Gieo hạt', xp: 6 })).catch(() => {});
    if (mode() === 'hardcore') maybeQuiz(cropId, '🌱 Ôn nhanh — gieo hạt');
  }

  /** Tưới nước: pill từ bài học + quiz tự động chỉ theo chế độ. */
  function onWatered(ev) {
    if (ev?.kind !== 'crop' || ev?.tend) return;
    const cropId = cropOfPlot(ev.id) ?? ev.crop ?? null;
    lastCropId = cropId ?? lastCropId;
    mods().then((m) => showLessonPill(m, { tag: '💧 Tưới nước' })).catch(() => {});
    maybeQuiz(cropId, '💧 Ôn nhanh — tưới nước');
  }

  /** crop def id của ô đất vừa tưới (tra trong state dự đoán). */
  function cropOfPlot(id) {
    try { return store.state?.farm?.objects?.[id]?.crop?.def ?? null; } catch { return null; }
  }

  /** Thu hoạch: pill từ bài học + lưu Sổ tay; quiz SRS chỉ khi chế độ cho phép.
   *  5 lần thu hoạch / 30s (cả 2 người chơi chung) -> Bão Thu Hoạch. */
  function onHarvested(ev, goFever = feverTick()) {
    const cropId = ev?.crop;
    lastCropId = cropId ?? lastCropId;
    const zh = wordFor(cropId);
    setTimeout(() => {
      mods().then(async (m) => {
        if (fever.running) return;
        if (goFever && mode() !== 'chill') { startFever(m); return; }
        await showLessonPill(m, { tag: '🧺 Thu hoạch', xp: 5 });
        if (zh) {
          saveWord(m, pid, zh.hanzi).then((saved) => {
            if (saved) { tutor.learned.add(zh.hanzi); saveTutor(tutor); refreshBadge(); }
          });
        }
        if (mode() === 'hardcore') maybeQuiz(cropId, '🧺 Ôn SRS — thu hoạch');
      }).catch(() => {});
    }, 150);
  }

  /** Giao đơn NPC: hội thoại của bài học (opt-in theo chế độ) hoặc pill câu mẫu bài học. */
  function onOrderFilled(ev) {
    setTimeout(() => {
      mods().then(async (m) => {
        const wantTalk = mode() === 'hardcore' || (mode() === 'balanced' && autoQuizOk());
        if (wantTalk && !popOpen() && await dialogueQuiz(m)) return;
        await showLessonPill(m, { tag: '🧑‍🌾 Khách nói', farmKind: 'talk', xp: 5 });
      }).catch(() => {});
    }, 150);
  }

  /** Bán hàng: pill từ bài học + ghi chú món đã bán. */
  function onSold(ev) {
    mods().then(async (m) => {
      const zh = CROP_ZH[ev?.item];
      const ok = await showLessonPill(m, { tag: '🪙 Chợ — từ mới', xp: 3 });
      if (ok && zh) {
        // giữ ngữ cảnh nông sản trong tag lần sau — pill đã hiện từ bài học
      }
      tutor.lastQuiz = Date.now();
    }).catch(() => {});
  }

  /** Thưởng từ action mandarinStudy (server): toast rõ ràng Xu + XP + hạt giống combo. */
  function onStudyDone(ev) {
    if (!ev || !(ev.coins > 0 || ev.seeds)) return;
    let text = `✓ +${ev.coins} Xu · +${ev.xp} XP`;
    if (ev.seeds) {
      const zh = wordFor(ev.seeds.crop);
      text += ` · +${ev.seeds.n} hạt ${zh ? `${zh.hanzi} ${zh.meaning}` : ev.seeds.crop}`;
    }
    ui.toast?.(text, { kind: ev.combo >= 3 ? 'love' : 'ok', ms: 4000 });
  }

  // ---- Sâu bệnh SRS: từ vựng đến hạn ôn "bám" lên luống cây đang lớn ------------------------------
  // OPT-IN: quét 60s chỉ Gắn chip 🐛 (nút boost), KHÔNG tự bật câu hỏi. Người chơi bấm chip/nút
  // "Diệt Sâu SRS" mới hiện câu hỏi; trả lời đúng -> diệt sâu, thưởng 'mini' đậm + SRS.
  let pest = null;                 // { word, at, cropId } — con sâu đang chờ xử lý (chip 🐛 opt-in)

  function growingCropIds() {
    try {
      const objs = store.state?.farm?.objects ?? {};
      const now = Date.now();
      const out = [];
      for (const o of Object.values(objs)) {
        const c = o?.crop;
        if (c?.def && (c.readyAt ?? 0) > now) out.push(c.def);
      }
      return out;
    } catch { return []; }
  }

  /** Quét từ SRS đến hạn (bài cũ + bài hiện tại) -> chỉ bật chip 🐛. Câu hỏi chỉ hiện khi người chơi bấm. */
  async function pestTick() {
    if (pest) {
      if (Date.now() - pest.at > 10 * 60e3) pest = null;   // sâu "chuồn" sau 10 phút không xử lý
      paintBoostBar();
      return;
    }
    if (popOpen()) return;
    const crops = growingCropIds();
    if (!crops.length) return;
    try {
      const m = await mods();
      const pr = m.progress.load(pid);
      const { d, words } = await lessonCtx(m);
      if (!d) return;
      // từ đến hạn: bài cũ (SRS) + từ bài hiện tại đang học dở
      const due = [...dueOldWords(m, pr, d.d),
        ...words.filter((w) => m.isDue(pr, w.id))];
      if (!due.length) return;
      const word = m.pickStudyWord(due, pr, Date.now(), pid);
      if (!word) return;
      pest = { word, at: Date.now(), cropId: crops[Math.floor(Math.random() * crops.length)] };
      paintBoostBar();
    } catch { /* pool chưa sẵn sàng */ }
  }

  /** Hiện câu hỏi diệt sâu (từ chip 🐛 hoặc nút boost) — có Bỏ qua, không tự đóng sớm. */
  async function showPestQuestion() {
    if (!pest) return;
    try {
      const m = await mods();
      const { word, cropId } = pest;
      const { words } = await lessonCtx(m);
      const peers = words.filter((w) => w !== word).slice(0, 60);
      const pools = await quizPools(m);
      const q = m.poolQuestion(word, peers, null, { avoid: lastQKind, radicals: pools.radicals });
      lastQKind = q.kind ?? null;
      markQuiz();
      const zh = CROP_ZH[cropId];
      showQuestion(q, (ok) => {
        if (ok == null) return;                            // Bỏ qua: sâu vẫn đó, chip vẫn hiện
        if (ok) {
          pest = null;
          paintBoostBar();
          combo += 1;
          m.farmStudy(ctx, 'mini', 14, combo);               // diệt sâu: thưởng đậm + combo hạt giống
          awardLocal(m, 6);
          m.bumpQuest?.(pid, 'pest');
          m.bumpQuest?.(pid, 'quiz');
          m.recordAnswer(pid, word, true).catch(() => {});
          const pr = m.progress.load(pid);
          if (!m.roadmap.roadReview(pr)) {
            m.progress.save(pid, m.roadmap.bumpRoadGate(pr, m.roadmap.roadActiveDay(pr), 'q', true));
          }
          // diệt sâu thật sự tăng tốc: studyHurry miễn phí lên luống cùng loại cây đang lớn
          // (giảm 50% thời gian chờ, xong ngay nếu còn <5 phút — cùng engine "Học từ vựng tăng tốc")
          let hurried = false;
          try {
            const objs = store.state?.farm?.objects ?? {};
            const now = Date.now();
            const oid = Object.keys(objs).find((id) => {
              const o = objs[id];
              return o?.def === 'plot' && o.crop?.def === cropId && (o.crop.readyAt ?? 0) > now;
            });
            if (oid) { const r = ctx.act?.('studyHurry', { id: oid }); hurried = r ? r.ok !== false : true; }
          } catch { /* farm chưa sẵn sàng */ }
          ui.toast?.(`🐛 Diệt sạch sâu ở luống ${zh?.meaning ?? cropId}!${hurried ? ' Cây lớn nhanh hơn 50% 🌱' : ' +XP & hạt giống'}`,
            { kind: 'love', ms: 4000 });
        } else {
          m.recordAnswer(pid, word, false).catch(() => {});  // sai: sâu còn đó, từ hẹn ôn lại 5'
        }
      }, `🐛 Sâu bệnh — ôn SRS trên luống ${zh?.meaning ?? cropId}`);
    } catch { /* pool chưa sẵn sàng */ }
  }

  /** Hội thoại của BÀI HỌC hiện tại: một đoạn hội thoại ngắn 3 lượt (prompt -> đáp án),
   *  nhiễu = các đáp án khác cùng bài + từ vựng bài. NPC đọc câu zh-CN (TTS), người chơi
   *  chọn câu đáp đúng -> thưởng 'talk' + combo + gate 'd' (đúng 1 lượt là đủ gate).
   *  Bài không có dlg -> false. */
  async function dialogueQuiz(m, coop = false) {
    try {
      const { d, words } = await lessonCtx(m);
      const pairs = m.roadmap.dialoguePairs(d);
      if (pairs.length < 2) return false;
      const pr = m.progress.load(pid);
      const review = m.roadmap.roadReview(pr) > 0;
      // chọn đoạn hội thoại: tối đa 3 lượt, cách nhau 2 cặp để không chồng lượt (A->B, A->B…)
      const maxStart = Math.max(0, pairs.length - 5);
      const start = Math.floor(Math.random() * (maxStart + 1));
      const turns = [];
      for (let k = start; k < pairs.length && turns.length < 3; k += 2) turns.push(pairs[k]);
      if (!turns.length) return false;
      // nhiễu dùng chung: đáp án của mọi cặp trong bài + từ vựng bài
      const answerBank = [...new Set(pairs.map((p) => p.answer[1]))];
      const buildQ = (pick) => {
        const ansH = pick.answer[1];
        const ansP = pick.answer[2];
        const ansV = pick.answer[3];
        const distract = [];
        for (let k = 0; k < answerBank.length * 2 && distract.length < 3; k++) {
          const v = answerBank[(k * 11 + ansH.length * 5) % answerBank.length];
          if (v && v !== ansH && !distract.includes(v)) distract.push(v);
        }
        for (const w of words) {
          if (distract.length >= 3) break;
          if (w.hanzi !== ansH && !distract.includes(w.hanzi)) distract.push(w.hanzi);
        }
        if (distract.length < 2) return null;
        return {
          prompt: `${coop ? '🤝 Đơn hàng đôi — ' : ''}💬 Bài ${d.d}${d.t ? ` (${d.t.slice(0, 40)})` : ''} — “${pick.prompt[1]}”`,
          speak: pick.prompt[1],
          options: [ansH, ...distract].sort(() => Math.random() - 0.5),
          answer: ansH,
          explain: `${ansH} (${ansP})${ansV ? ` = ${ansV}` : ''}`,
        };
      };
      tutor.lastQuiz = Date.now();
      let ti = 0, okCount = 0, dlgDone = false;
      const next = () => {
        if (ti >= turns.length) {
          if (okCount) ui.toast?.(`💬 Hội thoại xong — ${okCount}/${turns.length} lượt đúng`, { kind: 'ok', ms: 3000 });
          return;
        }
        const pick = turns[ti++];
        const q = buildQ(pick);
        if (!q) { next(); return; }
        showQuestion(q, (ok) => {
          if (ok == null) { next(); return; }
          combo = ok ? combo + 1 : 0;
          if (ok) {
            okCount++;
            m.farmStudy(ctx, 'talk', 8, combo); awardLocal(m, 4); m.bumpQuest?.(pid, 'dialogue');
            if (!review && !dlgDone) {
              dlgDone = true;
              m.progress.save(pid, m.roadmap.bumpRoadGate(m.progress.load(pid), d.d, 'd', true));
            }
          }
          setTimeout(next, ok ? 350 : 900);
        }, coop ? `🤝 Hội thoại đôi ${ti}/${turns.length}` : `💬 Hội thoại Bài ${d.d} — lượt ${ti}/${turns.length}`);
      };
      next();
      return true;
    } catch { return false; }
  }

  // ---- Vẽ nét chữ Hán: OPT-IN qua nút boost "✍️ Vẽ nét" (không còn tự bật khi bón phân) ------------
  // Bảng tô nét lớn: tô theo đúng thứ tự nét (stroke-pad.js). Path data lấy từ
  // /strokes/chunk-NN.json (makemeahanzi 1024, mọi chữ của cụm bài) — ưu tiên chữ của TỪ VỰNG
  // BÀI HỌC hiện tại, rồi chữ cây vừa chăm, cuối cùng chữ bất kỳ trong cụm. Fallback: 8 chữ
  // khóa học data.js (vb 200) khi chunk chưa nạp được.
  // Hoàn thành -> Bloom VFX + thưởng 'write' + lưu Sổ tay nếu chữ có trong pool.
  async function maybeStrokePad(m, cropId, lessonWords = null, dayId = null) {
    const [pools, sp, pool] = await Promise.all([
      quizPools(m),
      dayId ? strokePaths(dayId, m) : Promise.resolve(null),
      m.loadPool().catch(() => null),
    ]);
    const chunkChars = sp?.c ?? {};
    const metaOf = (ch) => pool?.byHanzi?.get(ch) ?? null;
    const chars = [];
    const seen = new Set();
    const mk = (ch, w) => {
      const meta = metaOf(ch);
      return { hanzi: ch, pinyin: meta?.pinyin ?? w?.pinyin ?? '', meaning: meta?.meaning ?? w?.meaning ?? '',
        strokes: chunkChars[ch].map((d) => ({ d })), vb: 1024 };
    };
    const lessonSet = new Set();
    for (const w of lessonWords ?? []) for (const ch of w.hanzi ?? '') {
      if (!chunkChars[ch] || seen.has(ch)) continue;
      seen.add(ch); lessonSet.add(ch); chars.push(mk(ch, w));
    }
    for (const ch of Object.keys(chunkChars)) {
      if (seen.has(ch)) continue;
      seen.add(ch); chars.push(mk(ch, null));
    }
    for (const c of pools.padChars ?? []) {
      if (c?.hanzi && c.strokes?.length && !seen.has(c.hanzi)) { seen.add(c.hanzi); chars.push(c); }
    }
    if (!chars.length) return;
    // ưu tiên chữ Hán của TỪ VỰNG BÀI HỌC hiện tại, rồi tới chữ cây vừa chăm
    let pick = null;
    const tryChars = [];
    for (const w of lessonWords ?? []) for (const ch of w.hanzi ?? '') tryChars.push(ch);
    const zh = wordFor(cropId);
    if (zh) for (const ch of zh.hanzi) tryChars.push(ch);
    for (const ch of tryChars) {
      const f = chars.find((c) => c.hanzi === ch);
      if (f) { pick = f; break; }
    }
    pick ??= chars.find((c) => lessonSet.has(c.hanzi)) ?? chars[Math.floor(Math.random() * chars.length)];
    const { createStrokePad } = await import('./panels/mandarin/stroke-pad.js');
    showPop(() => {
      const wrap = h('div.mft-pop.mft-pad-pop', { role: 'dialog' },
        h('img.mft-bloom', { src: `${BLOOM_VFX}/mb-vfx-blossom-corner.svg`, alt: '', 'aria-hidden': 'true' }),
        h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
        h('div.mft-tag', `✍️ Luyện viết nét — chăm cây${zh ? ` ${zh.hanzi} ${zh.meaning}` : ''}`),
      );
      wrap.append(createStrokePad(pick, {
        onDone: (ok) => {
          if (ok) {
            combo += 1;
            m.farmStudy(ctx, 'write', 10, combo);
            awardLocal(m, 5);
            m.bumpQuest?.(pid, 'write');
            saveWord(m, pid, pick.hanzi).then((saved) => {
              if (saved) { refreshBadge(); m.bumpQuest?.(pid, 'words', pick.hanzi); }
            });
            m.speak(pick.hanzi);
            ui.toast?.(`🌸 Viết đẹp chữ ${pick.hanzi} (${pick.pinyin})! Cây bừng nở`, { kind: 'love', ms: 4000 });
          }
          closePop();
        },
        onClose: closePop,
      }));
      return wrap;
    }, { ms: 0 });
  }

  /** Bón phân: chỉ ghi nhớ cây để nút "✍️ Vẽ nét" tô đúng chữ của cây đó — không popup tự động. */
  function onFertilized(ev) {
    if (ev?.kind !== 'crop') return;
    const cropId = cropOfPlot(ev.id) ?? ev.crop ?? null;
    if (cropId) lastCropId = cropId;
  }

  // ---- Bão Thu Hoạch (Fever Mode): 5 lần thu hoạch trong 30s -> thử thách 5 từ / 20s -----------
  // Vượt qua -> thưởng đậm 'quiz' + XP local (mô phỏng "nhân đôi sản lượng đợt thu hoạch").
  let fever = { n: 0, t0: 0, running: false };
  const FEVER_NEED = 5, FEVER_WINDOW_MS = 30000, FEVER_QS = 5, FEVER_MS = 20000;

  function feverTick() {
    if (fever.running) return false;
    const now = Date.now();
    if (now - fever.t0 > FEVER_WINDOW_MS) { fever.n = 0; fever.t0 = now; }
    fever.n += 1;
    if (fever.n < FEVER_NEED) return false;
    fever.n = 0; fever.t0 = now;
    return true;
  }

  async function feverQuestions(m) {
    const pr = m.progress.load(pid);
    const { d, words } = await lessonCtx(m);
    if (!d || !words.length) return null;
    // Bão Thu Hoạch: ưu tiên từ đến hạn ôn (bài cũ + bài hiện tại), còn lại từ bài học.
    const due = [...dueOldWords(m, pr, d.d), ...words.filter((w) => m.isDue(pr, w.id))];
    const bag = [...due];
    for (const w of words) if (!due.includes(w)) bag.push(w);
    for (const w of dueOldWords(m, pr, d.d)) if (!bag.includes(w)) bag.push(w);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const picked = bag.slice(0, FEVER_QS);
    if (picked.length < FEVER_QS) return null;
    const pools = await quizPools(m);
    const out = [];
    for (const word of picked) {
      const peers = words.filter((w) => w !== word).slice(0, 80);
      const q = m.poolQuestion(word, peers, null, { avoid: lastQKind, radicals: pools.radicals });
      lastQKind = q.kind ?? null;
      out.push({ word, q });
    }
    return out;
  }

  function startFever(m) {
    fever.running = true;
    tutor.lastQuiz = Date.now();
    const deadline = setTimeout(() => {
      if (!fever.running) return;
      fever.running = false;
      closePop();
      ui.toast?.('⏰ Hết 20 giây thử thách! Đợt thu hoạch sau thử lại nhé', { ms: 3500 });
    }, FEVER_MS);
    feverQuestions(m).then((list) => {
      if (!fever.running) { clearTimeout(deadline); return; }
      if (!list) { fever.running = false; clearTimeout(deadline); return; }
      let i = 0, okCount = 0;
      const finish = () => {
        clearTimeout(deadline);
        fever.running = false;
        const win = okCount === FEVER_QS;
        if (win) {
          m.farmStudy(ctx, 'quiz', 40);
          awardLocal(m, 20);
          m.bumpQuest?.(pid, 'quiz');
          ui.toast?.('🌪️ BÃO THU HOẠCH! 5/5 từ đúng — sản lượng đợt này ×2!', { kind: 'love', ms: 6000 });
        } else {
          ui.toast?.(`🔥 Fever mode: ${okCount}/${FEVER_QS} từ đúng — chưa nhân đôi được 😅`, { ms: 4000 });
        }
      };
      const next = () => {
        if (!fever.running || i >= list.length) { finish(); return; }
        const { word, q } = list[i++];
        showQuestion(q, (ok) => {
          if (ok == null) { next(); return; }             // Bỏ qua: qua câu tiếp, không phạt
          combo = ok ? combo + 1 : 0;
          if (ok) {
            okCount++;
            m.farmStudy(ctx, 'mini', 8, combo);
            awardLocal(m, 4);
            m.bumpQuest?.(pid, 'quiz');
            m.recordAnswer(pid, word, true).catch(() => {});
          } else {
            m.recordAnswer(pid, word, false).catch(() => {});
          }
          setTimeout(next, ok ? 350 : 900);
        }, `🌪️ Bão Thu Hoạch ${i}/${FEVER_QS} — 20s`);
      };
      next();
    }).catch(() => { fever.running = false; clearTimeout(deadline); });
  }

  // ---- Bảng nhiệm vụ ngày 📋 每日任务: chip HUD nổi + popup tiến độ + Rương Mandarin Bloom --------
  let questChip = null;
  function ensureQuestChip() {
    if (questChip) return questChip;
    ensureStylesheet(CSS_HREF);
    questChip = h('button.mft-quest', { type: 'button', on: { click: () => questPop() } }, '📋 …');
    document.body.append(questChip);
    return questChip;
  }
  function paintQuestChip() {
    mods().then((m) => {
      const s = m.questState(pid);
      const done = s.quests.filter((q) => q.done).length;
      const chip = ensureQuestChip();
      chip.textContent = `📋 ${done}/${s.quests.length}${s.claimed ? ' ✓' : ''}`;
      chip.classList.toggle('mft-quest-done', done === s.quests.length && !s.claimed);
    }).catch(() => {});
  }
  function questPop() {
    mods().then((m) => {
      const s = m.questState(pid);
      const rows = s.quests.map((q) => {
        const def = m.QUEST_DEFS[q.key];
        return h('div.mft-qrow', {},
          h('span.mft-qname', `${q.done ? '✅' : '▫️'} ${def?.label ?? q.key}`),
          h('span.mft-qprog', `${q.cur}/${def?.need ?? '?'}`));
      });
      const allDone = s.quests.every((q) => q.done);
      const el = h('div.mft-pop.mft-quest-pop', { role: 'dialog' },
        h('button.mft-x', { type: 'button', 'aria-label': 'Đóng', on: { click: closePop } }, '✕'),
        h('div.mft-tag', '📋 Nhiệm vụ hôm nay 每日任务'),
        h('div.mft-qrows', ...rows),
        h('div.mft-qstreak', `🔥 Chuỗi ngày học: ${s.streak}`),
        allDone && !s.claimed
          ? h('button.btn.btn--primary.mft-claim', {
            type: 'button',
            on: {
              click: () => {
                const r = m.claimQuest(pid);
                if (r) {
                  m.farmStudy(ctx, 'lesson', r.xp);
                  awardLocal(m, 10);
                  ui.toast?.(`🎁 Rương Mandarin Bloom! +${r.xp} XP · streak ${r.streak} ngày`, { kind: 'love', ms: 5000 });
                  closePop(); paintQuestChip();
                }
              },
            },
          }, '🎁 Mở Rương Mandarin Bloom')
          : (s.claimed ? h('div.mft-qdone', '✓ Đã nhận rương hôm nay') : null),
      );
      showPop(() => el, { ms: 0 });
    }).catch(() => {});
  }

  // Co-op 2 người: fx của ĐỒNG ĐỘI (local:false, by=pid bạn) cũng kích hoạt học tập —
  // quiz ôn từ khi đồng đội gieo/tưới giúp (tự gate theo chế độ), đơn hàng đôi, đếm chung
  // Bão Thu Hoạch. Quiz của partner chỉ bật ở hardcore; chill/balanced không làm phiền.
  const helpQuiz = (cropId, tag, ms = 300) => setTimeout(() => {
    if (mode() !== 'hardcore') return;
    mods().then((m) => { if (studyMode(m) === 'coop') maybeQuiz(cropId, tag); }).catch(() => {});
  }, ms);

  /** Nhắc chốt bài khi XP farm bị giữ lại (xpHeld) hoặc đồng đội vừa chốt mà mình còn tụt lại (lessonGate).
   *  Throttle 30s, không chen khi đang có popup; toast có nút mở thẳng popup tiến độ bài. */
  function gateHint(ev) {
    paintLevelChip();
    if (popOpen() || Date.now() - lastGateHint < 30000) return;
    lastGateHint = Date.now();
    if (ev.e === 'xpHeld' && (ev.n ?? 0) > 0 && (store.state?.farm?.xpHeld ?? 0) > 0) {
      ui.toast?.(`🔒 ${ev.n} XP đang chờ — chốt bài để mở khóa cấp nông trại`, {
        kind: 'info', ms: 6000, action: { label: '📖 Mở bài học', fn: () => gatePop() },
      });
      return;
    }
    if (ev.e === 'lessonGate' && ev.by !== pid) {
      mods().then((m) => {
        if (studyMode(m) !== 'coop') return;   // Solo: không nhắc quiz vì bạn học
        const g = store.state?.farm?.lessonGate ?? {};
        const mineGate = Number.isSafeInteger(g[pid]) ? g[pid] : 0;
        if (mineGate < (ev.lesson ?? 0)) {
          ui.toast?.(`🤝 Bạn học vừa chốt Bài ${ev.lesson} — chốt bài của bạn để cùng lên cấp`, {
            kind: 'info', ms: 6000, action: { label: '📖 Mở bài học', fn: () => gatePop() },
          });
        }
      }).catch(() => {});
    }
  }

  store.on('fx', ({ ev, by, local }) => {
    if (!ev || !by) return;
    const mine = local && by === pid;
    const partner = !local && by !== pid;
    if (!mine && !partner) return;
    if (mine) actions += 1;   // bộ đếm thao tác cho cooldown quiz tự động
    switch (ev.e) {
      case 'planted':
        if (mine) onPlanted(ev);
        else helpQuiz(wordFor(ev.crop) ? ev.crop : null, '🤝 Ôn nhanh — đồng đội gieo');
        break;
      case 'watered':
        if (mine) onWatered(ev);
        else if (ev?.kind === 'crop' && !ev?.tend) helpQuiz(cropOfPlot(ev.id) ?? ev.crop ?? null, '🤝 Ôn nhanh — tưới giúp');
        break;
      case 'fertilized':
        // Vẽ nét đã thành opt-in (nút boost) — bón phân của ai cũng không popup nữa.
        if (mine) onFertilized(ev);
        break;
      case 'harvested': {
        // Fever đếm CHUNG 5 lần thu hoạch của cả 2 người trong 30s -> cùng vào thử thách.
        const gf = feverTick();
        if (mine) onHarvested(ev, gf);
        else if (gf && mode() !== 'chill') mods().then((m) => startFever(m)).catch(() => {});
        break;
      }
      case 'orderFilled':
        if (mine) onOrderFilled(ev);
        else if (mode() === 'hardcore' || (mode() === 'balanced' && autoQuizOk())) setTimeout(() => {
          mods().then((m) => { if (studyMode(m) === 'coop') dialogueQuiz(m, true); }).catch(() => {});
        }, 300);
        break;
      case 'sold': if (mine) onSold(ev); break;
      case 'studyDone': if (mine) onStudyDone(ev); break;
      case 'xpHeld':
      case 'lessonGate': gateHint(ev); break;
      default: break;
    }
  });

  // ---- Chip phòng Co-op: chỉ hiện ở multi mode (/f/<id>); bấm -> link mời 1-chạm + copy ----------
  let roomChip = null;
  function ensureRoomChip() {
    if (roomChip) return roomChip;
    import('../net/farm.js').then(async ({ farm, session, createInvite, inviteLink, roomCodeOf, roomLink, farmStatus }) => {
      if (!farm?.multi || !farm.id) return;
      ensureStylesheet(CSS_HREF);
      const code = roomCodeOf(farm.id);
      roomChip = h('button.mft-room', {
        type: 'button', title: `Mã phòng ${code} — bấm để copy link mời bạn học`,
        on: {
          click: async () => {
            roomChip.textContent = '…';
            try {
              const { copyText } = await import('./invite.js');
              const fetcher = globalThis.fetch?.bind(globalThis);
              // phòng công khai: link mã phòng dùng lại được, không cần tạo invite mới
              const st = await farmStatus(fetcher, farm.id, session.secret).catch(() => null);
              if (st?.public === true) {
                const url = roomLink(globalThis.location?.origin ?? '', farm.id, code.toLowerCase());
                const ok = await copyText(url);
                ui.toast?.(ok ? `🔗 Đã copy link phòng ${code}` : `🔗 ${url}`, { kind: 'ok', ms: 4500 });
              } else {
                const r = await createInvite(fetcher, farm.id, session.secret);
                if (r?.ok) {
                  const url = inviteLink(globalThis.location?.origin ?? '', farm.id, r.token);
                  const ok = await copyText(url);
                  ui.toast?.(ok ? `🔗 Đã copy link mời phòng ${code}` : `🔗 ${url}`, { kind: 'ok', ms: 4500 });
                } else ui.toast?.('⚠️ Không tạo được link mời (phòng đầy?)', { ms: 3500 });
              }
            } catch { ui.toast?.('⚠️ Lỗi mạng', { ms: 3000 }); }
            if (roomChip) roomChip.textContent = `👥 ${code}`;
          },
        },
      }, `👥 ${code}`);
      document.body.append(roomChip);
    }).catch(() => {});
    return roomChip;
  }

  store.on('welcome', () => { pid = store.pid ?? pid; refreshBadge(); paintQuestChip(); ensureRoomChip(); ensureModeChip(); ensureBoostBar(); paintBoostBar(); ensureLevelChip(); paintLevelChip(); ensureCleanBack(); applyClean(); });
  refreshBadge();
  ensureQuestChip();
  ensureRoomChip();
  ensureModeChip();
  ensureBoostBar();
  paintBoostBar();
  ensureLevelChip();
  ensureCleanBack();
  applyClean();
  paintQuestChip();
  paintLevelChip();
  const badgeIv = setInterval(() => { refreshBadge(); paintQuestChip(); paintLevelChip(); }, 20000);
  const pestIv = setInterval(() => { pestTick(); }, 60000);
  setTimeout(() => { pestTick(); }, 25000);   // lần đầu sau khi tải xong
  // XP farm đang bị giữ từ phiên trước (chốt bài chưa đủ cả 2 người / bài chưa sẵn sàng): nhắc 1 lần sau khi vào game.
  setTimeout(() => { if ((store.state?.farm?.xpHeld ?? 0) > 0) gateHint({ e: 'xpHeld', n: store.state.farm.xpHeld }); }, 5000);
  window.addEventListener('pagehide', () => { clearInterval(badgeIv); clearInterval(pestIv); });

  // API debug / cho panel khác dùng lại
  window.__hhMandarinTutor = { showQuiz, wordCard, showPill, showQuestion, CROP_ZH, refreshBadge, mods, quizPools,
    dialogueQuiz, pestTick, showPestQuestion, questPop, paintQuestChip, maybeStrokePad, startFever, feverTick,
    lessonCtx, lessonQuiz, pillWord, gatePop, setReview, levelUpChallenge, practiceSet, ensureLevelChip, paintLevelChip,
    get mode() { return mode(); }, setMode, runBoost,
    debug: () => ({ mode: mode(), lastQuiz: tutor.lastQuiz, actions, actionsAtQuiz,
      autoOk: autoQuizOk(), popOpen: popOpen(), seen: tutor.seen.size }) };
}
