// day-exercises.js — chuyển nội dung ĐẦY ĐỦ của 1 bài yeutiengtrung (roadmap/days/day-NNNN.json)
// sang shape câu hỏi của mandarin-tutor ({prompt, speak, options[], answer, explain}) +
// cấu trúc phần "Học bài" (deep_sections) + flashcard pinyin. Thuần logic, không DOM — test bằng node.
//
// 32 loại exercise của khóa gốc được quy về 3 nhóm:
//   A) kind:'choice' (mixed_quiz, listen_choice, fill_blank, cloze, translate, reading_mc…)
//      -> options[] + answer (string hoặc index) — map thẳng.
//   B) luyện nghe/ghép có cấu trúc (tone_listen, minimal_pair, number_listen, tone_sandhi,
//      spelling_rule, tone_dictation, pinyin_builder, sentence_builder, radical_match,
//      tone_contour) -> sinh options từ chính dữ liệu bài.
//   C) không phải quiz (pinyin_flashcard -> thẻ lật, stroke_trace -> thẻ thông tin nét)
//      -> đưa vào phần "Học bài", không vào chuỗi câu hỏi.
import { toneVariants } from './vocab-pool.js';

const TONE_NAMES = ['Thanh 1', 'Thanh 2', 'Thanh 3', 'Thanh 4'];
const MAX_Q = 40;

const shuffle = (arr, seed = Math.random()) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Chuẩn hoá 1 item -> {prompt, options, answerIndex} hoặc null. answer có thể là string hoặc index. */
function choiceItem(it) {
  const options = it?.options;
  if (!Array.isArray(options) || options.length < 2 || it.answer === undefined) return null;
  const answerIndex = typeof it.answer === 'number' ? it.answer : options.indexOf(it.answer);
  if (answerIndex < 0 || answerIndex >= options.length) return null;
  return {
    prompt: it.prompt ?? '',
    options: options.map(String),
    answerIndex,
    speak: it.speech ?? it.hanzi ?? null,
    explain: it.explain ?? it.hint ?? null,
    hanzi: it.hanzi ?? null,
    pinyin: it.pinyin ?? null,
  };
}

const toTutorQ = (c, tag) => ({
  prompt: c.prompt,
  speak: c.speak,
  options: c.options,
  answer: c.options[c.answerIndex],
  explain: c.explain ?? (`${c.hanzi ?? ''} ${c.pinyin ?? ''}`.trim() || null),
  _tag: tag,
});

/** Nhóm B: các exercise không phải kind:'choice' -> mảng câu hỏi (shape trung gian). */
function specialQuestions(ex) {
  const out = [];
  const items = ex.items ?? [];
  switch (ex.type) {
    case 'tone_listen': {
      // {audio_text:'mā', answer:1, audio_hanzi:'妈'} + exercise.choices = tên 4 thanh
      const tones = ex.choices?.length >= 4 ? ex.choices : TONE_NAMES;
      for (const it of items) {
        const ai = typeof it.answer === 'number' ? it.answer : tones.indexOf(it.answer);
        if (ai < 0 || ai >= tones.length) continue;
        out.push({ prompt: `${ex.prompt} — “${it.audio_hanzi ?? it.audio_text}”`,
          speak: it.audio_hanzi ?? null, options: tones.map(String), answerIndex: ai,
          explain: `${it.audio_hanzi ?? ''} = ${it.audio_text ?? ''}`.trim() });
      }
      break;
    }
    case 'minimal_pair':
    case 'number_listen': {
      // {audio_text, choices[], answer(string), audio_hanzi}
      for (const it of items) {
        const ai = Array.isArray(it.choices) ? it.choices.indexOf(it.answer) : -1;
        if (ai < 0) continue;
        out.push({ prompt: `${ex.prompt} — “${it.audio_hanzi ?? ''}”`,
          speak: it.audio_hanzi ?? null, options: it.choices.map(String), answerIndex: ai,
          explain: `${it.audio_hanzi ?? ''} đọc là ${it.audio_text ?? it.answer}` });
      }
      break;
    }
    case 'tone_sandhi':
    case 'spelling_rule': {
      for (const it of items) {
        const ai = Array.isArray(it.choices) ? it.choices.indexOf(it.answer) : -1;
        if (ai < 0) continue;
        out.push({ prompt: it.written ? `${ex.prompt} (${it.written})` : ex.prompt,
          speak: it.written ?? null, options: it.choices.map(String), answerIndex: ai,
          explain: it.written ? `Viết: ${it.written} → đọc: ${it.answer}` : null });
      }
      break;
    }
    case 'tone_dictation': {
      // {audio_text:'mā', answer:'mā', audio_hanzi} — nghe rồi chọn đúng pinyin (nhiễu = biến thể thanh)
      for (const it of items) {
        const vars = toneVariants(it.answer) ?? [it.answer];
        const pool = vars.length >= 2 ? vars : [...new Set([it.answer, 'ma', 'mi', 'mu'])];
        const options = shuffle(pool).slice(0, 4);
        const ai = options.indexOf(it.answer);
        if (ai < 0 || options.length < 2) continue;
        out.push({ prompt: `${ex.prompt} — “${it.audio_hanzi ?? ''}”`,
          speak: it.audio_hanzi ?? null, options, answerIndex: ai,
          explain: `${it.audio_hanzi ?? ''} đọc là ${it.answer}` });
      }
      break;
    }
    case 'tone_contour': {
      // {hanzi, answer:0..3} — hỏi đường thanh điệu (4 đáp án cố định)
      for (const it of items) {
        const ai = typeof it.answer === 'number' ? it.answer : TONE_NAMES.indexOf(it.answer);
        if (ai < 0 || ai >= 4) continue;
        out.push({ prompt: `Đường thanh điệu của “${it.hanzi}” là?`,
          speak: it.hanzi, options: TONE_NAMES, answerIndex: ai,
          explain: `“${it.hanzi}” = ${TONE_NAMES[ai]}` });
      }
      break;
    }
    case 'pinyin_builder':
    case 'sentence_builder': {
      // {parts|tokens, answer} — quy về trắc nghiệm: đáp án đúng + đáp án các item khác
      const answers = [...new Set(items.map((it) => it.answer).filter(Boolean))];
      for (const it of items) {
        if (!it.answer) continue;
        const distract = shuffle(answers.filter((a) => a !== it.answer)).slice(0, 3);
        const options = shuffle([it.answer, ...distract]);
        if (options.length < 2) continue;   // bài chỉ có 1 item -> không có nhiễu, bỏ câu (tránh auto-đúng)
        out.push({ prompt: ex.prompt, speak: null, options, answerIndex: options.indexOf(it.answer),
          explain: `Đáp án: ${it.answer}` });
      }
      break;
    }
    case 'radical_match': {
      // {radical, answers:[chữ đúng…]} — hỏi chữ nào chứa bộ; nhiễu từ bộ khác
      const allAns = items.flatMap((it) => it.answers ?? []);
      for (const it of items) {
        const correct = it.answers?.[0];
        if (!correct) continue;
        const distract = shuffle(allAns.filter((a) => !it.answers.includes(a))).slice(0, 3);
        const options = shuffle([correct, ...distract]);
        if (options.length < 2) continue;
        out.push({ prompt: `Chữ nào chứa bộ “${it.radical}”?`, speak: correct,
          options, answerIndex: options.indexOf(correct),
          explain: `“${it.radical}” có trong: ${(it.answers ?? []).join('、')}` });
      }
      break;
    }
    default: break;   // kind:'choice' xử lý ở nhánh chung; stroke_trace/pinyin_flashcard bỏ qua
  }
  return out;
}

/**
 * Toàn bộ câu hỏi của bài -> mảng shape mandarin-tutor, tối đa `limit` câu.
 * Gồm exercises[] (mọi type) + deep_sections[].kind==='practice'.items.
 */
export function lessonQuestions(full, { limit = MAX_Q } = {}) {
  if (!full) return [];
  const qs = [];
  const pushChoice = (it, tag) => {
    const c = choiceItem(it);
    if (c) qs.push(toTutorQ(c, tag));
  };
  for (const ex of full.exercises ?? []) {
    const items = ex.items ?? [];
    const isChoice = items.some((it) => it?.kind === 'choice' || (Array.isArray(it?.options) && it.answer !== undefined));
    if (isChoice) {
      for (const it of items) pushChoice(it, ex.type);
    } else {
      for (const c of specialQuestions(ex)) qs.push(toTutorQ(c, ex.type));
    }
  }
  for (const sec of full.deep_sections ?? []) {
    if (sec?.kind === 'practice') for (const it of sec.items ?? []) pushChoice(it, 'practice');
  }
  // trộn đều các dạng để không dồn 1 loại lên đầu; giữ ≤ limit
  return shuffle(qs).slice(0, limit);
}

/** Flashcard pinyin của bài (pinyin_flashcard) — [{front, back}] để lật thẻ trong "Học bài". */
export function lessonFlashcards(full) {
  const out = [];
  for (const ex of full?.exercises ?? []) {
    if (ex.type !== 'pinyin_flashcard') continue;
    for (const it of ex.items ?? []) {
      if (it?.front) out.push({ front: it.front, back: it.back ?? '' });
    }
  }
  return out.slice(0, 24);
}

/** Nét viết của bài (stroke_trace) — [{stroke, name, example}] hiển thị trong "Học bài". */
export function lessonStrokes(full) {
  const out = [];
  for (const ex of full?.exercises ?? []) {
    if (ex.type !== 'stroke_trace') continue;
    for (const it of ex.items ?? []) {
      if (it?.stroke) out.push({ stroke: it.stroke, name: it.name ?? '', example: it.example ?? '' });
    }
  }
  return out;
}

/**
 * Cấu trúc "Học bài" từ deep_sections: trả mảng section đã chuẩn hoá để render.
 * [{kind:'theory'|'words'|'reading'|'dialogue'|'wordtree'|'practice', title, ...data}]
 */
export function lessonSections(full) {
  return (full?.deep_sections ?? []).map((s) => {
    if (s.kind === 'theory') return { kind: 'theory', title: s.title, body: s.body ?? '' };
    if (s.kind === 'words') return { kind: 'words', title: s.title, items: s.items ?? [] };
    if (s.kind === 'reading') return { kind: 'reading', title: s.title, sentences: s.sentences ?? [] };
    if (s.kind === 'dialogue') return { kind: 'dialogue', title: s.title, lines: s.lines ?? [] };
    if (s.kind === 'wordtree') return { kind: 'wordtree', title: s.title, seed: s.seed ?? null, branches: s.branches ?? s.items ?? [] };
    if (s.kind === 'practice') return { kind: 'practice', title: s.title, count: (s.items ?? []).length };
    return { kind: s.kind ?? 'info', title: s.title ?? '', raw: s };
  });
}

/** Tóm tắt đầu bài cho popup "Học bài": objectives + summary + grammar + quotas. */
export function lessonIntro(full) {
  if (!full) return null;
  return {
    objectives: full.objectives ?? [],
    summary: full.summary ?? '',
    grammar: (full.grammar_points ?? full.grammar ?? []).slice(0, 6),
    focus: full.focus ?? '',
    srs: full.srs_review?.focus ?? '',
    pinyinFocus: full.pinyin_focus ?? null,
    strokes: full.strokes ?? [],
    radicals: full.radicals ?? [],
  };
}
