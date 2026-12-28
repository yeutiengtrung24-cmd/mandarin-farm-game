// Lazy loaders for the ported "Yêu Tiếng Trung" datasets (tools/build-ytt-data.mjs -> data/ytt-*.js)
// plus the small adapters that turn them into the panel's quiz/builder shapes, and the farm-side
// study reward (shared/rules/actions/mandarin.js: a little farm + personal XP per finished activity,
// capped per farm day — quiet on refusal, the cap is not an error to show).
import { seededShuffle } from './logic.js';
import { FARM_WORDS } from './data/ytt-farm.js';

const LOADERS = {
  core: () => import('./data/ytt-core.js'),
  hsk: () => import('./data/ytt-hsk.js'),
  ref: () => import('./data/ytt-ref.js'),
  grammar: () => import('./data/ytt-grammar.js'),
  talk: () => import('./data/ytt-talk.js'),
  stories: () => import('./data/ytt-stories.js'),
  songs: () => import('./data/ytt-songs.js'),
  classics: () => import('./data/ytt-classics.js'),
  games: () => import('./data/ytt-games.js'),
};
const cache = new Map();

/** The dataset module (a promise; cached, retried after a failed load). */
export function loadYtt(name) {
  if (!LOADERS[name]) return Promise.reject(new Error(`unknown ytt set ${name}`));
  if (!cache.has(name)) {
    cache.set(name, LOADERS[name]().catch((err) => { cache.delete(name); throw err; }));
  }
  return cache.get(name);
}

/** A small "loading" placeholder swapped for content when the chunk lands. */
export function yttLoading(body, label = '…') {
  const el = document.createElement('p');
  el.className = 'mn-muted mn-ytt-loading';
  el.textContent = label;
  body.append(el);
  return el;
}

/** Tell the farm a study activity finished (fire-and-forget; the daily cap refuses quietly).
 *  `combo` = chuỗi câu đúng liên tiếp của người chơi (server trả hạt giống ở mốc 3/5/…). */
export function farmStudy(ctx, kind, xp, combo = 0) {
  try {
    const n = Math.max(1, Math.min(60, Math.round(xp)));
    const c = Math.max(0, Math.min(99, Math.round(combo)));
    ctx.act?.('mandarinStudy', c > 0 ? { kind, xp: n, combo: c } : { kind, xp: n });
  } catch { /* offline / solo without the action: the notebook XP still counts */ }
}

// ---- adapters ------------------------------------------------------------------------------------

/**
 * Question-bank rows ({ question|questionChinese, options: string[] | {text,isCorrect}[], correctIndex?,
 * explanation?, ... }) -> QuizRunner questions. `make` maps one row; `limit`/`seed` sample the bank.
 */
export function bankToQuiz(list, { limit = 10, seed = 'bank', make } = {}) {
  const rows = limit > 0 && list.length > limit ? seededShuffle(list, seed).slice(0, limit) : list;
  return rows.map((q, i) => make(q, i)).filter(Boolean);
}

/** A {text,isCorrect} or string option list -> { options, correctIndex }. */
export function optList(options, correctIndex) {
  const texts = options.map((o) => (typeof o === 'string' ? o : o.text));
  const ci = Number.isInteger(correctIndex) ? correctIndex
    : options.findIndex((o) => o && o.isCorrect === true);
  return { options: texts, correctIndex: ci >= 0 ? ci : 0 };
}

/**
 * Minimal-pair rows ({ a:{hanzi,pinyin,vietnamese}, b:{...}, focus, hint }) -> meaning-choice questions:
 * "知 (zhī) nghĩa là gì?" with the pair's two glosses plus pool distractors.
 */
export function minimalPairQuestions(pairs, { count = 12, seed = 'minimal' } = {}) {
  const glossPool = [...new Set(pairs.flatMap((p) => [p.a?.vietnamese, p.b?.vietnamese]).filter(Boolean))];
  const rows = pairs.length > count ? seededShuffle(pairs, seed).slice(0, count) : pairs;
  return rows.map((p, i) => {
    const side = i % 2 ? p.b : p.a;              // alternate which side is asked
    const other = side === p.a ? p.b : p.a;
    const distract = seededShuffle(glossPool.filter((g) => g !== side.vietnamese && g !== other.vietnamese), `${seed}-${i}`)
      .slice(0, 2);
    const { options, correctIndex } = optList([side.vietnamese, other.vietnamese, ...distract], 0);
    return {
      id: `mp-${p.id ?? i}`, kind: 'meaning',
      prompt: `“${side.hanzi}” (${side.pinyin}) nghĩa là gì?`,
      helper: p.focus ? `Cặp âm: ${p.focus}` : (p.hint ?? ''),
      options, correctIndex,
      audioText: side.hanzi,
      word: { hanzi: side.hanzi, pinyin: side.pinyin, meaning: side.vietnamese },
      explanation: `${p.a.hanzi} (${p.a.pinyin}) = ${p.a.vietnamese} · ${p.b.hanzi} (${p.b.pinyin}) = ${p.b.vietnamese}`,
      hint: p.hint ?? null,
    };
  });
}

/** Listening-challenge rows -> QuizRunner questions (hear the hanzi, pick the Vietnamese meaning). */
export function listeningToQuiz(list, { count = 10, seed = 'listen' } = {}) {
  const rows = list.length > count ? seededShuffle(list, seed).slice(0, count) : list;
  return rows.map((q, i) => {
    const distract = (q.distractorMeanings ?? []).slice(0, 3);
    while (distract.length < 3) distract.push(`…`);
    const { options, correctIndex } = optList([q.vietnameseMeaning, ...distract], 0);
    return {
      id: q.id ?? `lc-${i}`, audioText: q.hanzi,
      prompt: '', helper: q.toneSandhiNote ?? null,
      options, correctIndex,
      word: { hanzi: q.hanzi, pinyin: q.standardPinyin ?? '', meaning: q.vietnameseMeaning },
      explanation: q.spokenPinyin ? `Nói thực tế: ${q.spokenPinyin}` : null,
    };
  });
}

/** Quiz-question rows (QUIZ_QUESTIONS_EXTENDED shape) -> QuizRunner questions. */
export function quizBankToQuiz(list, { count = 10, level = null, seed = 'quiz' } = {}) {
  const pool = level ? list.filter((q) => q.level === level) : list;
  const rows = pool.length > count ? seededShuffle(pool, seed).slice(0, count) : pool;
  return rows.map((q) => {
    const { options, correctIndex } = optList(q.options ?? [], q.correctIndex);
    return {
      id: q.id, prompt: q.question ?? q.questionChinese ?? '',
      helper: q.questionChinese && q.question ? q.questionChinese : (q.pinyin ?? null),
      options, correctIndex,
      explanation: q.explanation ?? null,
      word: q.questionChinese ? { hanzi: q.questionChinese.replace(/___|_+/g, '____'), pinyin: q.pinyin ?? '', meaning: '' } : null,
    };
  }).filter((q) => q.options.length >= 2);
}

/** Millionaire rows ({question, options: string[], correctIndex, difficulty, category}) -> QuizRunner. */
export function millionaireToQuiz(list, { count = 15, seed = 'millionaire' } = {}) {
  const rows = list.length > count ? seededShuffle(list, seed).slice(0, count) : list;
  return rows.map((q) => ({
    id: q.id, prompt: q.question, helper: q.category ?? null,
    options: q.options, correctIndex: q.correctIndex,
    explanation: null,
  })).filter((q) => q.options.length >= 2);
}

// ---- the vocabulary library (learn tab + the Me tab's saved words) ---------------------------------

/**
 * One normalized word list from the ported banks: FLASHCARDS_DATA + LEVEL1_VOCAB (rich entries,
 * deduped by hanzi, level 1-2) over BASE_VOCABULARY (tuples [hanzi, pinyin, vietnamese], level 0).
 * Saved ids are `ytt:<hanzi>` so they never collide with the course's `lesson-word` ids.
 */
export function vocabLibrary(core) {
  const map = new Map();
  const rich = [...(core.FLASHCARDS_DATA ?? []), ...(core.LEVEL1_VOCAB ?? [])];
  for (const w of rich) {
    if (!w?.hanzi || map.has(w.hanzi)) continue;
    const ex = w.exampleSentence ?? {};
    map.set(w.hanzi, {
      id: `ytt:${w.hanzi}`, hanzi: w.hanzi, pinyin: w.pinyin ?? '',
      meaning: w.meaning ?? w.vietnamese ?? '', level: w.level ?? 1,
      category: w.category ?? '',
      exampleHanzi: ex.hanzi ?? w.exampleHanzi ?? '',
      examplePinyin: ex.pinyin ?? w.examplePinyin ?? '',
      exampleMeaning: ex.vietnamese ?? ex.meaning ?? w.exampleMeaning ?? '',
    });
  }
  for (const row of core.BASE_VOCABULARY ?? []) {
    const [hanzi, pinyin, vi] = row;
    if (!hanzi || map.has(hanzi)) continue;
    map.set(hanzi, { id: `ytt:${hanzi}`, hanzi, pinyin: pinyin ?? '', meaning: vi ?? '', level: 0, category: '' });
  }
  // từ vựng nông trại (mandarin-tutor): từ cây trồng Harvest Hollow, id `ytt:<hanzi>` như mọi từ ytt
  for (const w of FARM_WORDS) {
    if (!w?.hanzi || map.has(w.hanzi)) continue;
    map.set(w.hanzi, { id: `ytt:${w.hanzi}`, hanzi: w.hanzi, pinyin: w.pinyin ?? '', meaning: w.meaning ?? '',
      level: w.level ?? 1, category: w.category ?? 'Nông trại',
      exampleHanzi: w.exampleHanzi ?? '', examplePinyin: w.examplePinyin ?? '', exampleMeaning: w.exampleMeaning ?? '' });
  }
  return [...map.values()];
}

/** hanzi -> normalized word, for resolving `ytt:` saved ids (the Me tab). */
export function vocabMap(core) {
  return new Map(vocabLibrary(core).map((w) => [w.hanzi, w]));
}
