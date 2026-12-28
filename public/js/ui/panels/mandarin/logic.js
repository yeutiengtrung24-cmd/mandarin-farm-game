// Mandarin Bloom logic: word lookup, seeded shuffles and the XP level curve. The old course's
// lesson-quiz/game builders were removed with the duplicated practice games — the YTT question
// banks (ytt.js) replaced them.
import { ALL_WORDS } from './data.js';

export const WORD_MAP = Object.fromEntries(ALL_WORDS.map((w) => [w.id, w]));

// ---- seeded shuffles (same algorithms as the source, so question sets match) --------------------

function hashString(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) hash = (hash * 31 + input.charCodeAt(i)) % 2147483647;
  return hash;
}

export function seededShuffle(items, seed) {
  const result = [...items];
  let current = typeof seed === 'string' ? hashString(seed) || 7 : Math.abs(Math.trunc(seed)) % 2147483647 || 2024;
  for (let i = result.length - 1; i > 0; i -= 1) {
    current = (current * 48271) % 2147483647;
    const j = current % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ---- progress helpers -----------------------------------------------------------------------------

export const LEVEL_THRESHOLDS = [0, 250, 600, 1050, 1600, 2300, 3200];

export function getLevelInfo(xp) {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
  const currentMin = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const nextMin = LEVEL_THRESHOLDS[level] ?? currentMin + 1000;
  const span = Math.max(1, nextMin - currentMin);
  return {
    level, currentMin, nextMin,
    progressPercent: Math.min(100, Math.max(0, ((xp - currentMin) / span) * 100)),
    remaining: Math.max(0, nextMin - xp),
  };
}
