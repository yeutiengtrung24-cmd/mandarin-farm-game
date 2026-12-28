// VocabPoolManager — kho từ vựng HSK 0 → 7-9 (~11.000 từ) của bản port yeutiengtrung,
// nhóm theo cấp độ và gắn vào nhịp nông trại:
//   · batch 12 từ mới mỗi ngày theo cấp đang học (gieo hạt)
//   · quiz theo độ khó cấp độ (HSK 0-2 cơ bản, 3-4 nghe/cloze, 5-9+ ẩn Pinyin, cloze/ngữ cảnh)
//   · ôn SRS: từ sắp quên được ưu tiên vào quiz thu hoạch / đơn hàng
//   · tiến độ từng từ (Mới / Đang học / Đã thuộc) trong progress.wordStates (localStorage)
// Thuần logic (không DOM) để test bằng node; dữ liệu nạp lazy qua loadYtt (ytt.js).
import { FARM_WORDS } from './data/ytt-farm.js';
import { loadYtt, vocabLibrary } from './ytt.js';
import { progress } from './store.js';

// ---- cấp độ --------------------------------------------------------------------------------------
// HSK3_SUPPLEMENT level: 1-6 và 9 (gom HSK 7-9). HSK 0 = các bank có nghĩa Việt (BASE_VOCABULARY,
// FARM_WORDS, LEVEL1_VOCAB/FLASHCARDS level thấp) — những từ này có gloss tiếng Việt đầy đủ.
export const HSK_LEVELS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 9]);
export const levelLabel = (n) => (n === 0 ? 'HSK 0' : n === 9 ? 'HSK 7-9' : `HSK ${n}`);
export const BATCH_SIZE = 12;
export const PROMOTE_RATIO = 0.8;

// ---- Pinyin số -> Pinyin có dấu -------------------------------------------------------------------
// Key của HSK3_SUPPLEMENT là "hanzi|syllable1-4" (ai4, nv3, nu:4, ke3’ai4, hong2-lv4deng1…).
const MARK_TABLE = {
  a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ', 'ê': 'ếềểệ',
  m: 'm̄ḿm̌m̀', n: 'n̄ńňǹ', ng: 'ŋ̄ŋ́ŋ̌ŋ̀',
};
const MARKED_TO_BASE = {};
for (const [b, chars] of Object.entries(MARK_TABLE)) {
  for (let i = 0; i < 4; i++) MARKED_TO_BASE[chars[i]] = [b, i];
}

/** Vị trí đặt dấu thanh: a > e > ou > nguyên âm cuối (quy tắc Pinyin chuẩn). */
function markPosition(base) {
  const s = base.toLowerCase();
  const ia = s.indexOf('a');
  if (ia >= 0) return ia;
  const ie = s.indexOf('e');
  if (ie >= 0) return ie;
  if (s.includes('ou')) return s.indexOf('o');
  for (let i = s.length - 1; i >= 0; i--) {
    if ('iouvüê'.includes(s[i])) return i;
  }
  return s.length - 1;
}

/** Một âm tiết "lv4"/"nu:" -> "lǜ"; đã có dấu hoặc không có số -> giữ nguyên. */
function markSyllable(raw) {
  let s = String(raw).toLowerCase().replace(/[’'`]/g, '');
  if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜấầẩẫậếềểễộốồổỗộớờởỡợứừửữự]/.test(s)) return s;
  const m = s.match(/^(.*?)([0-5])$/);
  if (!m) return s.replace(/u:/g, 'ü').replace(/v/g, 'ü');
  let [, body, digit] = m;
  const tone = Number(digit) - 1;                    // 1-4 -> 0-3; 0/5 (nhẹ) -> không dấu
  body = body.replace(/u:/g, 'ü').replace(/v/g, 'ü');
  if (tone < 0 || tone === 4) return body;
  const pos = markPosition(body);
  const ch = body[pos];
  const table = MARK_TABLE[ch] ?? MARK_TABLE[ch === 'v' ? 'ü' : ch];
  if (!table) return body;
  // nguyên âm đôi 'iu'/'ui': dấu đặt ở nguyên âm sau — markPosition đã trả cuối chuỗi
  return body.slice(0, pos) + table[tone] + body.slice(pos + 1);
}

/** "ke3’ai4" -> "kě ài"; chịu được gạch ngang/gạch chéo trong key. */
export function pinyinMarks(numPy) {
  return String(numPy ?? '')
    .replace(/([0-5])(?=[a-züv])/gi, '$1 ')   // âm tiết dính: lv4deng1 -> lv4 deng1
    .split(/[\s—–\-\/|]+/)
    .map((tok) => tok.trim())
    .filter(Boolean)
    .map((tok) => {
      // tách các âm tiết dính nhau qua dấu nháy còn sót: ke3’ai4 -> ke3 ai4
      const parts = tok.split(/[’'`]/).filter(Boolean);
      return parts.map(markSyllable).join(' ');
    })
    .join(' ');
}

// ---- nhóm từ theo cấp --------------------------------------------------------------------------------

function normRich(w, lvl) {
  // từ bank giàu (có nghĩa Việt + ví dụ): id `ytt:<hanzi>` trùng quy ước savedWords
  const exH = w.exampleHanzi ?? '';
  return {
    id: `ytt:${w.hanzi}`, hanzi: w.hanzi, pinyin: w.pinyin ?? '', level: lvl,
    meaning: w.meaning ?? w.vietnamese ?? '', category: w.category ?? '',
    sentence: exH, sentencePinyin: w.examplePinyin ?? '',
    cloze: exH ? (exH.includes(w.hanzi) ? exH.replace(w.hanzi, '＿＿') : `＿＿ ${exH}`) : '',
  };
}

function normSupplement(key, val) {
  const [hanzi, numPy] = String(key).split('|');
  const lvl = Number(val?.[0]);
  if (!hanzi || !HSK_LEVELS.includes(lvl)) return null;
  const sentence = val[1] ?? '';
  const cloze = val[3] ?? '';
  return {
    id: `hsk${lvl}:${hanzi}`, hanzi, pinyin: pinyinMarks(numPy), pinyinNum: numPy, level: lvl,
    meaning: '', sentence, sentencePinyin: val[2] ?? '',
    cloze: cloze.includes('＿＿') ? cloze : (sentence ? sentence.replace(hanzi, '＿＿') : ''),
  };
}

/** Gộp mọi bank thành { byLevel: Map<n, word[]>, byId: Map<id, word>, all: word[] }. */
export function buildPool(core, supplement) {
  const byLevel = new Map(HSK_LEVELS.map((n) => [n, new Map()]));
  const put = (lvl, w) => {
    const slot = byLevel.get(lvl);
    if (!slot.has(w.hanzi)) slot.set(w.hanzi, w);
    else if (!slot.get(w.hanzi).meaning && w.meaning) slot.set(w.hanzi, { ...slot.get(w.hanzi), ...w });
  };
  for (const [key, val] of Object.entries(supplement ?? {})) {
    const w = normSupplement(key, val);
    if (w) put(w.level, w);
  }
  // bank giàu nghĩa Việt phủ lên: cùng chữ Hán thì gộp vào entry supplement (giữ câu/cloze của nó,
  // lấy nghĩa + ví dụ của bank giàu); level 0 = nhập môn. id cuối cùng là `ytt:<hanzi>` để khớp savedWords.
  for (const w of vocabLibrary(core)) {
    const lvl = FARM_WORDS.some((f) => f.hanzi === w.hanzi) ? 0
      : (w.level ?? 0) <= 0 ? 0 : Math.min(6, w.level ?? 1);
    let prev = null;
    let prevLvl = null;
    for (const n of HSK_LEVELS) {
      const m = byLevel.get(n);
      if (m?.has(w.hanzi)) { prev = m.get(w.hanzi); prevLvl = n; break; }
    }
    if (prevLvl !== null) byLevel.get(prevLvl).delete(w.hanzi);
    const rich = normRich(w, lvl);
    put(lvl, prev ? { ...prev, ...rich, sentence: rich.sentence || prev.sentence,
      sentencePinyin: rich.sentencePinyin || prev.sentencePinyin,
      cloze: rich.cloze || prev.cloze } : rich);
  }
  const byId = new Map();
  const byHanzi = new Map();
  const all = [];
  const levels = [];
  for (const n of HSK_LEVELS) {
    const words = [...byLevel.get(n).values()];
    for (const w of words) {
      byId.set(w.id, w); all.push(w);
      // cùng chữ Hán có thể nằm ở nhiều cấp: giữ bản cấp thấp + có nghĩa
      const prev = byHanzi.get(w.hanzi);
      if (!prev || (w.level < prev.level) || (!prev.meaning && w.meaning)) byHanzi.set(w.hanzi, w);
    }
    levels.push({ n, total: words.length });
  }
  return { byLevel: new Map([...byLevel.entries()].map(([n, m]) => [n, [...m.values()]])),
    byId, byHanzi, all, levels };
}

let poolPromise = null;
/** Toàn bộ pool (~11k từ), nạp lazy một lần (core + hsk ~1.7 MB parse). */
export function loadPool() {
  poolPromise ??= Promise.all([loadYtt('core'), loadYtt('hsk')])
    .then(([core, hsk]) => buildPool(core, hsk.HSK3_SUPPLEMENT ?? {}))
    .catch((err) => { poolPromise = null; throw err; });
  return poolPromise;
}

// ---- trạng thái từng từ (Mới / Đang học / Đã thuộc) + SRS-lite --------------------------------------

export const M_NEW = 0;
export const M_LEARN = 1;
export const M_KNOWN = 2;
export const masteryOf = (p, id) => p?.wordStates?.[id]?.m ?? M_NEW;
export const isDue = (p, id, now = Date.now()) => {
  const s = p?.wordStates?.[id];
  return s?.m === M_LEARN && (s.d ?? 0) <= now;
};

// ---- lịch sử trong phiên chơi (anti-repetition): từ đã xuất hiện không bị bốc lại --------------
// Session-only (bộ nhớ phiên, không lưu disk): reload trang thì phiên mới — đúng nghĩa "phiên chơi".
const sessionSeen = new Map();   // pid -> Set<wordId>
const sessionSet = (pid) => {
  if (!sessionSeen.has(pid)) sessionSeen.set(pid, new Set());
  return sessionSeen.get(pid);
};
export const markSession = (pid, id) => { if (pid && id) sessionSet(pid).add(id); };
export const inSession = (pid, id) => sessionSeen.get(pid)?.has(id) ?? false;

/** Ưu tiên từ CHƯA xuất hiện trong phiên; chỉ dùng lại từ cũ khi kho đã cạn. */
export function unseenFirst(words, pid) {
  if (!pid || !words?.length) return words ?? [];
  const seen = sessionSeen.get(pid);
  if (!seen?.size) return words;
  const fresh = words.filter((w) => !seen.has(w.id));
  return fresh.length ? fresh : words;
}

/**
 * Cập nhật wordStates cho một lần trả lời. ok=null = "đã thấy" (thẻ từ), không lên lịch ôn.
 * SRS theo mốc ngày: đúng lần 1 -> ôn sau 1 ngày, 2 -> 3 ngày, 3 -> 7 ngày, 4 -> 14 ngày,
 * đúng lần 5 -> Đã thuộc. Trả về progress object mới (pure — caller tự progress.save).
 */
const SRS_GAPS_MS = [86400e3, 3 * 86400e3, 7 * 86400e3, 14 * 86400e3];
export function touchWordState(p, id, ok, now = Date.now()) {
  const ws = { ...(p.wordStates ?? {}) };
  const cur = ws[id] ?? { m: M_NEW, r: 0, d: 0 };
  if (cur.m === M_KNOWN && ok !== false) return p;               // đã thuộc: không ghi đè
  let next;
  if (ok === null) next = { m: M_LEARN, r: cur.r ?? 0, d: now + 86400e3 };
  else if (ok) {
    const r = (cur.r ?? 0) + 1;
    next = r > SRS_GAPS_MS.length ? { m: M_KNOWN, r, d: 0 }
      : { m: M_LEARN, r, d: now + SRS_GAPS_MS[r - 1] };
  } else next = { m: M_LEARN, r: 0, d: now + 30 * 60e3 };
  ws[id] = next;
  return { ...p, wordStates: ws };
}

/** known/learning/due của một cấp, đếm từ wordStates (id `hsk{n}:` / `ytt:` theo level trong pool). */
export function levelStats(p, words, now = Date.now()) {
  let known = 0, learning = 0, due = 0;
  for (const w of words) {
    const m = masteryOf(p, w.id);
    if (m === M_KNOWN) known++;
    else if (m === M_LEARN) { learning++; if (isDue(p, w.id, now)) due++; }
  }
  return { total: words.length, known, learning, due, pct: words.length ? Math.round((known / words.length) * 100) : 0 };
}

/** ≥80% từ của cấp đã thuộc -> gợi ý thăng cấp (một bậc). */
export function promoteCheck(p, byLevel) {
  if (!p.hskAuto) return p.hskLevel;
  const n = p.hskLevel;
  const next = n === 6 ? 9 : (n < 6 ? n + 1 : null);
  if (next === null) return n;
  const words = byLevel.get(n) ?? [];
  if (!words.length) return n;
  const known = words.filter((w) => masteryOf(p, w.id) === M_KNOWN).length;
  return known / words.length >= PROMOTE_RATIO ? next : n;
}

/** Ghi kết quả một câu trả lời + tự thăng cấp nếu auto. Trả về progress mới. */
export async function recordAnswer(pid, word, ok) {
  const pool = await loadPool();
  markSession(pid, word.id);
  let p = progress.load(pid);
  p = touchWordState(p, word.id, ok);
  const lv = promoteCheck(p, pool.byLevel);
  if (lv !== p.hskLevel) p = { ...p, hskLevel: lv };
  progress.save(pid, p);
  return p;
}

/** Đánh dấu "đã thấy" (thẻ từ mới) — vào trạng thái Đang học, ôn sau 24h. `word` = object hoặc id. */
export async function recordSeen(pid, word) {
  const id = typeof word === 'string' ? word : word?.id;
  if (!id) return progress.load(pid);
  markSession(pid, id);
  const p = touchWordState(progress.load(pid), id, null);
  progress.save(pid, p);
  return p;
}

// ---- chọn từ cho nhịp chơi --------------------------------------------------------------------------

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Ưu tiên SRS: từ đến hạn ôn > đang học > mới > đã thuộc; trong cùng bậc ưu tiên chưa thấy trong phiên. */
export function pickStudyWord(words, p, now = Date.now(), pid = null) {
  if (!words?.length) return null;
  const tier = (w) => {
    const s = p?.wordStates?.[w.id];
    if (s?.m === M_KNOWN) return 3;
    if (s?.m === M_LEARN) return (s.d ?? 0) <= now ? 0 : 1;
    return 2;
  };
  const best = Math.min(...words.map(tier));
  const cands = unseenFirst(words.filter((w) => tier(w) === best), pid);
  return rand(cands.length > 60 ? cands.slice(0, 60) : cands);
}

/** Batch từ mới của ngày: từ chưa học/đến hạn của cấp mục tiêu, ưu tiên chưa thấy trong phiên. */
export function dailyBatch(words, p, size = BATCH_SIZE, pid = null) {
  const fresh = unseenFirst((words ?? []).filter((w) => masteryOf(p, w.id) !== M_KNOWN), pid);
  const due = fresh.filter((w) => isDue(p, w.id));
  const dueSet = new Set(due);
  const rest = fresh.filter((w) => !dueSet.has(w));
  const pool = [...due, ...rest];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, size);
}

// ---- sinh câu hỏi theo cấp độ -----------------------------------------------------------------------

const opts = (correct, pool) => {
  const others = [...new Set(pool.filter((x) => x && x !== correct))];
  const picks = [];
  for (let i = 0; i < others.length && picks.length < 3; i++) {
    const v = others[(i * 7 + 3) % others.length];
    if (!picks.includes(v)) picks.push(v);
  }
  return [correct, ...picks].sort(() => Math.random() - 0.5);
};

/** 4 biến thể thanh điệu của một pinyin đã có dấu (đổi dấu ở âm tiết có dấu đầu tiên). */
export function toneVariants(pinyin) {
  const syls = String(pinyin).split(' ');
  for (let i = 0; i < syls.length; i++) {
    for (const [ch, [base, tone]] of Object.entries(MARKED_TO_BASE)) {
      if (syls[i].includes(ch)) {
        const variants = [0, 1, 2, 3].filter((t) => t !== tone)
          .map((t) => syls[i].replace(ch, MARK_TABLE[base][t]));
        return [syls[i], ...variants.map((v) => [...syls.slice(0, i), v, ...syls.slice(i + 1)].join(' '))];
      }
    }
  }
  return null;
}

// 6 dạng câu hỏi xoay vòng (chống lặp dạng liên tiếp do caller truyền `avoid`):
//   listen  = nghe zh-CN -> chọn chữ Hán        pinyin  = nhìn chữ -> chọn Pinyin/thanh
//   hanzi   = nhìn nghĩa Việt -> chọn chữ Hán   tone    = nhận diện thanh điệu
//   cloze   = điền từ vào câu ví dụ             syllable= ghép âm tiết (thanh mẫu+vận mẫu+thanh)
//   radical = nhận diện bộ thủ trong chữ Hán    (radical cần opts.radicals từ ytt-ref KANGXI_214)
const LEVEL_KINDS = {
  0: ['meaning', 'pinyin', 'hanzi', 'tone', 'syllable', 'radical'],
  1: ['meaning', 'pinyin', 'hanzi', 'tone', 'syllable', 'radical'],
  2: ['meaning', 'pinyin', 'hanzi', 'tone', 'cloze', 'syllable', 'radical'],
  3: ['listen', 'cloze', 'pinyin', 'hanzi', 'tone', 'syllable', 'radical'],
  4: ['listen', 'cloze', 'pinyin', 'hanzi', 'tone', 'syllable', 'radical'],
  5: ['cloze', 'listen', 'pinyin', 'hanzi', 'syllable', 'radical'],
  6: ['cloze', 'listen', 'pinyin', 'hanzi', 'syllable', 'radical'],
  9: ['cloze', 'listen', 'pinyin', 'hanzi', 'syllable', 'radical'],
};

/** Biến thể "ghép âm tiết": đổi thanh điệu của MỘT âm tiết có dấu -> các pinyin sai cùng vần. */
function syllableVariants(pinyin) {
  const syls = String(pinyin).split(' ');
  for (let i = 0; i < syls.length; i++) {
    for (const [ch, [base, tone]] of Object.entries(MARKED_TO_BASE)) {
      if (!syls[i].includes(ch)) continue;
      const wrong = [0, 1, 2, 3].filter((t) => t !== tone)
        .map((t) => [...syls.slice(0, i), syls[i].replace(ch, MARK_TABLE[base][t]), ...syls.slice(i + 1)].join(' '));
      return [pinyin, ...wrong];
    }
  }
  return null;
}

/** Dạng "ghép âm tiết": cho nghĩa + chữ, chọn Pinyin đúng (nhiễu = cùng vần khác thanh). */
function syllableQuestion(word, peers) {
  const variants = syllableVariants(word.pinyin);
  if (!variants) return null;
  const hasMeaning = Boolean(word.meaning);
  const sylCount = word.pinyin.split(' ').length;
  const sameLen = peers.map((w) => w.pinyin).filter((p) => p && p.split(' ').length === sylCount);
  return {
    kind: 'syllable',
    prompt: `🔤 Ghép âm tiết: “${word.hanzi}”${hasMeaning ? ` (${word.meaning})` : ''} đọc là?`,
    speak: word.hanzi,
    options: opts(word.pinyin, variants.slice(1).concat(sameLen)),
    answer: word.pinyin,
    explain: `${word.hanzi} = ${word.pinyin} (thanh mẫu + vận mẫu + thanh điệu)`,
  };
}

/** Dạng "bộ thủ": chữ Hán chứa bộ thủ nào (KANGXI_214 chars nằm trong hanzi). */
function radicalQuestion(word, peers, radicals) {
  const inside = radicals.filter((r) => r?.char && r.char.length === 1 && word.hanzi.includes(r.char));
  if (!inside.length) return null;
  const correct = inside[Math.floor(Math.random() * inside.length)];
  const outside = radicals.filter((r) => r?.char && r.char.length === 1 && !word.hanzi.includes(r.char));
  const distract = [];
  for (let i = 0; i < outside.length && distract.length < 3; i++) {
    const v = outside[(i * 17 + 5) % outside.length];
    if (!distract.includes(v.char)) distract.push(v.char);
  }
  if (distract.length < 2) return null;
  return {
    kind: 'radical',
    prompt: `🧩 Chữ “${word.hanzi}” chứa bộ thủ nào?`,
    speak: word.hanzi,
    options: opts(correct.char, distract),
    answer: correct.char,
    explain: `“${word.hanzi}” chứa bộ “${correct.char}” (${correct.vi ?? correct.pinyin ?? ''})`,
  };
}

/**
 * Một câu hỏi mini-quiz cho `word` (các `peers` cùng cấp làm nhiễu).
 * `opts.avoid` = dạng câu hỏi của lượt trước (không lặp 2 dạng liên tiếp);
 * `opts.radicals` = KANGXI_214 cho dạng bộ thủ.
 * Trả về { kind, prompt, speak, options, answer, explain } — shape của mandarin-tutor.showQuestion.
 */
export function poolQuestion(word, peers, kind, qopts = {}) {
  const same = (arr) => peers.map((w) => arr(w)).filter(Boolean);
  let kinds = kind ? [kind] : (LEVEL_KINDS[word.level] ?? LEVEL_KINDS[9]);
  if (!kind && qopts.avoid && kinds.length > 1) {
    const rest = kinds.filter((k) => k !== qopts.avoid);
    if (rest.length) kinds = rest;
  }
  const hasMeaning = Boolean(word.meaning);
  for (const kindPick of kinds.sort(() => Math.random() - 0.5)) {
    if (kindPick === 'meaning' && hasMeaning) {
      return {
        kind: kindPick,
        prompt: `“${word.hanzi}” (${word.pinyin}) nghĩa là gì?`, speak: word.hanzi,
        options: opts(word.meaning, same((w) => w.meaning)), answer: word.meaning,
        explain: `${word.hanzi} (${word.pinyin}) = ${word.meaning}`,
      };
    }
    if (kindPick === 'listen') {
      return {
        kind: kindPick,
        prompt: 'Nghe và chọn từ đúng', speak: word.hanzi,
        options: opts(word.hanzi, same((w) => w.hanzi)), answer: word.hanzi,
        explain: `${word.hanzi} (${word.pinyin})${word.meaning ? ` = ${word.meaning}` : ''}`,
      };
    }
    if (kindPick === 'cloze' && word.cloze) {
      return {
        kind: kindPick,
        prompt: `Điền từ còn thiếu: “${word.cloze}”`, speak: word.hanzi,
        options: opts(word.hanzi, same((w) => w.hanzi)), answer: word.hanzi,
        explain: `${word.sentence || word.cloze} — ${word.hanzi} (${word.pinyin})`,
      };
    }
    if (kindPick === 'tone') {
      const variants = toneVariants(word.pinyin);
      if (variants) {
        return {
          kind: kindPick,
          prompt: `“${word.hanzi}” đọc là âm nào?`, speak: word.hanzi,
          options: opts(word.pinyin, variants.slice(1).concat(same((w) => w.pinyin))),
          answer: word.pinyin,
          explain: `${word.hanzi} = ${word.pinyin}`,
        };
      }
    }
    if (kindPick === 'syllable') {
      const q = syllableQuestion(word, peers);
      if (q) return q;
    }
    if (kindPick === 'radical' && qopts.radicals?.length) {
      const q = radicalQuestion(word, peers, qopts.radicals);
      if (q) return q;
    }
    if (kindPick === 'hanzi' && hasMeaning) {
      return {
        kind: kindPick,
        prompt: `Từ nghĩa “${word.meaning}” viết bằng chữ Hán nào?`, speak: null,
        options: opts(word.hanzi, same((w) => w.hanzi)), answer: word.hanzi,
        explain: `${word.meaning} = ${word.hanzi} (${word.pinyin})`,
      };
    }
    // 'pinyin' hoặc fallback khi dạng kia thiếu dữ liệu (HSK 5+: Pinyin là đáp án)
    if (kindPick === 'pinyin' || kindPick === kind) {
      return {
        kind: 'pinyin',
        prompt: `“${word.hanzi}”${hasMeaning ? ` (${word.meaning})` : ''} đọc là?`, speak: word.hanzi,
        options: opts(word.pinyin, same((w) => w.pinyin)), answer: word.pinyin,
        explain: `${word.hanzi} đọc là ${word.pinyin}`,
      };
    }
  }
  // không dạng nào khả dụng -> pinyin mặc định
  return {
    kind: 'pinyin',
    prompt: `“${word.hanzi}”${hasMeaning ? ` (${word.meaning})` : ''} đọc là?`, speak: word.hanzi,
    options: opts(word.pinyin, same((w) => w.pinyin)), answer: word.pinyin,
    explain: `${word.hanzi} đọc là ${word.pinyin}`,
  };
}

/** Cấp mục tiêu hiện tại của người chơi (auto hoặc chọn tay trong progress.hskLevel). */
export function targetLevel(p) {
  const n = Number(p?.hskLevel);
  return HSK_LEVELS.includes(n) ? n : 0;
}

// ---- Lò Ghép Chữ 合成: ghép 2 chữ đơn đã mở khóa thành từ ghép HSK -------------------------------

/**
 * Công thức ghép từ: từ 2 chữ Hán trong pool mà CẢ HAI chữ đơn cũng có trong pool
 * và người chơi đã mở khóa (đã thấy / đang học / đã thuộc, hoặc thuộc cấp nhập môn).
 * `limit` cắt theo thứ tự cấp (từ dễ trước); caller xáo nếu cần.
 */
export function compoundRecipes(pool, p, { limit = 400 } = {}) {
  const target = targetLevel(p);
  // chữ đơn "mở khóa" khi đã học HOẶC thuộc cấp đang học + 1 bậc (vốn từ trong tầm tay)
  const unlocked = (w) => w && (masteryOf(p, w.id) !== M_NEW || w.level <= target + 1);
  const out = [];
  for (const w of pool?.all ?? []) {
    const chars = [...w.hanzi];
    if (chars.length !== 2) continue;
    const a = pool.byHanzi.get(chars[0]);
    const b = pool.byHanzi.get(chars[1]);
    if (!a || !b || a === w || b === w) continue;
    if (!unlocked(a) || !unlocked(b)) continue;
    out.push({ word: w, a, b });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Câu hỏi "ghép": cho thấy `a + b`, hỏi từ ghép đúng trong 4 chữ Hán
 * (đáp án + 3 từ ghép khác của cùng bộ công thức). Shape giống poolQuestion.
 */
export function compoundQuestion(recipes, recipe) {
  const others = recipes.map((r) => r.word.hanzi).filter((z) => z !== recipe.word.hanzi);
  const distract = [];
  for (let i = 0; i < others.length && distract.length < 3; i++) {
    const v = others[(i * 11 + 5) % others.length];
    if (!distract.includes(v)) distract.push(v);
  }
  const w = recipe.word;
  return {
    prompt: `🔨 Ghép: ${recipe.a.hanzi} (${recipe.a.pinyin}) + ${recipe.b.hanzi} (${recipe.b.pinyin}) → ?`,
    speak: w.hanzi,
    options: [w.hanzi, ...distract].sort(() => Math.random() - 0.5),
    answer: w.hanzi,
    explain: `${w.hanzi} (${w.pinyin})${w.meaning ? ` = ${w.meaning}` : ''} — hàng cao cấp bán giá gấp đôi!`,
  };
}
