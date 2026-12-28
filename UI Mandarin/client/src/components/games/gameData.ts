import {
  ALL_WORDS,
  SENTENCE_PUZZLES,
  WORD_MAP,
  type SentencePuzzle,
  type Word,
} from '@client/src/data/lessons';

export type QuizMode = 'listening' | 'speed' | 'pinyin' | 'fill';

export interface QuizQuestion {
  id: string;
  word: Word;
  options: string[];
  correctIndex: number;
  audioText: string;
  promptSentence: string;
}

export interface MatchingCard {
  key: string;
  pairId: string;
  kind: 'hanzi' | 'meaning';
  content: string;
}

export interface SentenceChallenge {
  puzzle: SentencePuzzle;
  shuffledTokens: string[];
}

export interface GameResult {
  correct: number;
  total: number;
  xp: number;
  detail?: string;
}

export const SPEED_SECONDS = 60;

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const result: T[] = items.slice();
  let state = Math.abs(Math.trunc(seed)) % 2147483647;
  if (state === 0) state = 2024;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (state * 16807) % 2147483647;
    const j = state % (i + 1);
    const current: T = result[i];
    result[i] = result[j];
    result[j] = current;
  }
  return result;
}

function pickWords(ids: string[]): Word[] {
  return ids
    .map((id) => WORD_MAP[id])
    .filter((word): word is Word => Boolean(word));
}

function buildChoiceOptions(
  correctValue: string,
  pool: string[],
  seed: number,
): { options: string[]; correctIndex: number } {
  const candidates = seededShuffle(
    pool.filter((value) => value !== correctValue),
    seed,
  );
  const distractors: string[] = [];
  candidates.forEach((candidate) => {
    if (distractors.length < 3 && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
  });
  const options = seededShuffle([correctValue, ...distractors], seed + 11);
  return { options, correctIndex: options.indexOf(correctValue) };
}

const HANZI_POOL: string[] = ALL_WORDS.map((word) => word.hanzi);
const PINYIN_POOL: string[] = ALL_WORDS.map((word) => word.pinyin);
const MEANING_POOL: string[] = ALL_WORDS.map((word) => word.meaning);

const MATCHING_WORD_IDS: string[] = [
  'greetings-w1',
  'greetings-w2',
  'numbers-w1',
  'family-w1',
  'family-w2',
  'food-w3',
];

const LISTENING_WORD_IDS: string[] = [
  'greetings-w1',
  'family-w3',
  'food-w3',
  'numbers-w5',
  'directions-w2',
];

const PINYIN_WORD_IDS: string[] = [
  'numbers-w1',
  'shopping-w2',
  'food-w2',
  'family-w4',
  'idioms-w3',
];

const FILL_WORD_IDS: string[] = [
  'greetings-w2',
  'numbers-w5',
  'family-w2',
  'food-w3',
  'shopping-w4',
];

const SPEED_WORD_IDS: string[] = [
  'greetings-w1',
  'greetings-w2',
  'numbers-w1',
  'family-w1',
  'family-w2',
  'food-w1',
  'shopping-w2',
  'directions-w1',
];

const SENTENCE_COUNT = 4;

export const MATCHING_PAIRS = MATCHING_WORD_IDS.length;

export const MATCHING_CARDS: MatchingCard[] = seededShuffle(
  pickWords(MATCHING_WORD_IDS).flatMap((word): MatchingCard[] => [
    {
      key: `${word.id}-hanzi`,
      pairId: word.id,
      kind: 'hanzi',
      content: word.hanzi,
    },
    {
      key: `${word.id}-meaning`,
      pairId: word.id,
      kind: 'meaning',
      content: word.meaning,
    },
  ]),
  2024,
);

function buildFillSentence(word: Word): string {
  if (word.exampleHanzi.includes(word.hanzi)) {
    return word.exampleHanzi.replace(word.hanzi, '____');
  }
  return `____ ${word.exampleHanzi}`;
}

function buildQuizQuestions(
  ids: string[],
  pool: string[],
  seedBase: number,
  mode: QuizMode,
): QuizQuestion[] {
  return pickWords(ids).map((word, index) => {
    let value = word.hanzi;
    if (mode === 'pinyin') value = word.pinyin;
    if (mode === 'speed') value = word.meaning;
    const { options, correctIndex } = buildChoiceOptions(
      value,
      pool,
      seedBase + index * 17,
    );
    return {
      id: `${mode}-${word.id}`,
      word,
      options,
      correctIndex,
      audioText: word.hanzi,
      promptSentence: mode === 'fill' ? buildFillSentence(word) : '',
    };
  });
}

export const LISTENING_QUESTIONS: QuizQuestion[] = buildQuizQuestions(
  LISTENING_WORD_IDS,
  HANZI_POOL,
  101,
  'listening',
);

export const SPEED_QUESTIONS: QuizQuestion[] = buildQuizQuestions(
  SPEED_WORD_IDS,
  MEANING_POOL,
  211,
  'speed',
);

export const PINYIN_QUESTIONS: QuizQuestion[] = buildQuizQuestions(
  PINYIN_WORD_IDS,
  PINYIN_POOL,
  307,
  'pinyin',
);

export const FILL_QUESTIONS: QuizQuestion[] = buildQuizQuestions(
  FILL_WORD_IDS,
  HANZI_POOL,
  401,
  'fill',
);

export const SENTENCE_CHALLENGES: SentenceChallenge[] =
  SENTENCE_PUZZLES.slice(0, SENTENCE_COUNT).map((puzzle, index) => {
    let shuffledTokens = seededShuffle(puzzle.tokens, 503 + index * 29);
    if (shuffledTokens.join('') === puzzle.answer && shuffledTokens.length > 1) {
      shuffledTokens = shuffledTokens.slice().reverse();
    }
    return { puzzle, shuffledTokens };
  });
