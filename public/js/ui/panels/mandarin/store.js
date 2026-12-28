// Mandarin Bloom progress: a personal notebook per farmer, kept on this device (localStorage), like the
// source app's ProgressContext — no farm state, no server. Keyed by player slot so the two farmers keep their own.
import { BADGES } from './data.js';
import { getLevelInfo } from './logic.js';
import { roadLevel } from './roadmap.js';
import { updateProgress, ACHIEVEMENTS } from '../../achievements.js';

const KEY_PREFIX = 'hh-mandarin-v1:';
const DAY_MS = 86400000;

function todayIndex() {
  return (new Date().getDay() + 6) % 7;   // Monday = 0, like the source app
}

function fresh() {
  return {
    xp: 0, streak: 0, lastDay: '',
    savedWords: [], completedDialogues: [],
    completedWriting: [], completedReadings: [], completedSongs: [],
    quizBest: {}, quizPerfectCount: 0,
    weeklyXp: [0, 0, 0, 0, 0, 0, 0], badges: [], theme: 'paper-cutout',
    // VocabPoolManager: trạng thái từng từ {id: {m: 0 mới|1 đang học|2 đã thuộc, r: số lần đúng, d: hạn ôn}}
    // và cấp HSK mục tiêu (hskLevel 0..6|9, hskAuto = tự thăng cấp khi ≥80% thuộc)
    wordStates: {}, hskLevel: 0, hskAuto: true,
    // Roadmap1095: cấp học tập = bài học (1..1095). gate[day] = tiến độ chốt bài; review = bài đang ôn (0 = học chính).
    roadmap: { level: 1, gate: {}, review: 0 },
  };
}

export function load(pid) {
  try {
    const raw = globalThis.localStorage?.getItem(KEY_PREFIX + pid);
    if (!raw) return fresh();
    const d = JSON.parse(raw);
    const base = fresh();
    return {
      ...base, ...d,
      weeklyXp: Array.isArray(d.weeklyXp) && d.weeklyXp.length === 7 ? d.weeklyXp.map((n) => Number(n) || 0) : base.weeklyXp,
      savedWords: Array.isArray(d.savedWords) ? d.savedWords : [],
      completedDialogues: Array.isArray(d.completedDialogues) ? d.completedDialogues : [],
      completedWriting: Array.isArray(d.completedWriting) ? d.completedWriting : [],
      completedReadings: Array.isArray(d.completedReadings) ? d.completedReadings : [],
      completedSongs: Array.isArray(d.completedSongs) ? d.completedSongs : [],
      quizBest: d.quizBest && typeof d.quizBest === 'object' ? d.quizBest : {},
      badges: Array.isArray(d.badges) ? d.badges : [],
      wordStates: d.wordStates && typeof d.wordStates === 'object' ? d.wordStates : {},
      hskLevel: Number.isInteger(d.hskLevel) ? d.hskLevel : 0,
      hskAuto: d.hskAuto !== false,
      roadmap: {
        level: Number.isInteger(d.roadmap?.level) ? d.roadmap.level : 1,
        gate: d.roadmap?.gate && typeof d.roadmap.gate === 'object' ? d.roadmap.gate : {},
        review: Number.isInteger(d.roadmap?.review) ? d.roadmap.review : 0,
        mode: ['auto', 'solo', 'coop'].includes(d.roadmap?.mode) ? d.roadmap.mode : undefined,
      },
    };
  } catch { return fresh(); }
}

export function save(pid, p) {
  try { globalThis.localStorage?.setItem(KEY_PREFIX + pid, JSON.stringify(p)); } catch { /* private window */ }
}

/** Streak + weekly XP bookkeeping shared by every XP award. Returns a new progress object. */
function withXp(p, amount) {
  if (!(amount > 0)) return p;
  const today = new Date().toDateString();
  let { streak, lastDay } = p;
  if (lastDay !== today) {
    const y = new Date(Date.now() - DAY_MS).toDateString();
    streak = lastDay === y ? streak + 1 : 1;
    lastDay = today;
  }
  const weeklyXp = p.weeklyXp.map((v, i) => (i === todayIndex() ? v + amount : v));
  return { ...p, xp: p.xp + amount, streak, lastDay, weeklyXp };
}

function badgeMetricValue(metric, p) {
  switch (metric) {
    case 'xp': return p.xp;
    case 'streak': return p.streak;
    case 'lessons': return Math.max(0, roadLevel(p) - 1);
    case 'words': return p.savedWords.length;
    case 'dialogues': return p.completedDialogues.length;
    case 'writing': return p.completedWriting.length;
    case 'quizPerfect': return p.quizPerfectCount;
    case 'srs': return Object.values(p.wordStates ?? {}).reduce((n, s) => n + (s?.m === 2 ? 1 : 0), 0);
    case 'days': return Math.max(0, roadLevel(p) - 1);
    default: return 0;
  }
}

export function badgeStatuses(p) {
  return BADGES.map((badge) => {
    const value = badgeMetricValue(badge.metric, p);
    const earned = p.badges.includes(badge.id) || value >= badge.target;
    return { badge, value, earned, percent: Math.min(100, Math.round((value / badge.target) * 100)), remaining: Math.max(0, badge.target - value) };
  });
}

function finalize(p) {
  const earned = badgeStatuses(p).filter((s) => s.earned).map((s) => s.badge.id);
  const merged = [...new Set([...p.badges, ...earned])];
  return merged.length === p.badges.length ? p : { ...p, badges: merged };
}

function award(pid, mutate) {
  const p = finalize(mutate(load(pid)));
  save(pid, p);
  syncMandarinAchievements(pid, p);
  return p;
}

/** Phase 5.2: mirror Mandarin progress into the shared achievement book (ui/achievements.js). */
function syncMandarinAchievements(pid, p) {
  const metrics = {
    wordsLearned: p.savedWords.length,
    lessonsDone: Math.max(0, roadLevel(p) - 1),
    quizPerfect: p.quizPerfectCount,
    streak: p.streak,
  };
  for (const [stat, value] of Object.entries(metrics)) {
    for (const [id, def] of Object.entries(ACH_STATS)) {
      if (def.stat === stat) updateProgress(pid, id, value);
    }
  }
}

// achievement id -> its stat, for the Mandarin category only (built once)
const ACH_STATS = Object.fromEntries(
  Object.entries(ACHIEVEMENTS).filter(([, d]) => d.category === 'mandarin'),
);

export const progress = {
  load, save, getLevelInfo, badgeStatuses, todayXp: (p) => p.weeklyXp[todayIndex()] ?? 0,

  /** Award XP and return { progress, leveledUp: {from,to}|null, newBadges: [names] } */
  awardXp(pid, amount) {
    const before = load(pid);
    const from = getLevelInfo(before.xp).level;
    const p = award(pid, (x) => withXp(x, amount));
    const to = getLevelInfo(p.xp).level;
    const prevBadges = new Set(before.badges);
    return { p, leveledUp: to > from ? { from, to } : null, newBadges: p.badges.filter((id) => !prevBadges.has(id)) };
  },

  recordQuiz(pid, lessonId, correct, total) {
    const safeTotal = Math.max(1, total);
    const percent = Math.round((correct / safeTotal) * 100);
    const xp = correct * 10;
    const before = load(pid);
    const from = getLevelInfo(before.xp).level;
    const prevBest = before.quizBest[lessonId] ?? 0;
    const newBest = percent > prevBest;
    const isPerfectFirst = percent === 100 && prevBest < 100;
    const p = award(pid, (x) => finalize(withXp({
      ...x,
      quizBest: newBest ? { ...x.quizBest, [lessonId]: percent } : x.quizBest,
      quizPerfectCount: isPerfectFirst ? x.quizPerfectCount + 1 : x.quizPerfectCount,
    }, xp)));
    const to = getLevelInfo(p.xp).level;
    return { p, percent, xp, newBest, leveledUp: to > from ? { from, to } : null, newBadges: p.badges.filter((id) => !before.badges.includes(id)) };
  },

  completeGeneric(pid, field, id, xp) {
    const before = load(pid);
    if (before[field].includes(id)) return { p: before, first: false, newBadges: [] };
    const p = award(pid, (x) => finalize(withXp({ ...x, [field]: [...x[field], id] }, xp)));
    return { p, first: true, newBadges: p.badges.filter((b) => !before.badges.includes(b)) };
  },

  toggleSaveWord(pid, wordId) {
    const p = award(pid, (x) => {
      const exists = x.savedWords.includes(wordId);
      return { ...x, savedWords: exists ? x.savedWords.filter((id) => id !== wordId) : [...x.savedWords, wordId] };
    });
    return p;
  },

  setTheme(pid, themeId) {
    return award(pid, (x) => ({ ...x, theme: themeId }));
  },

  /** Cấp HSK mục tiêu: { level?: 0..6|9, auto?: boolean } — chọn tay thì auto=false. */
  setHsk(pid, { level, auto } = {}) {
    return award(pid, (x) => ({
      ...x,
      hskLevel: Number.isInteger(level) ? level : x.hskLevel,
      hskAuto: typeof auto === 'boolean' ? auto : x.hskAuto,
    }));
  },

  reset(pid) {
    save(pid, fresh());
    return load(pid);
  },
};
