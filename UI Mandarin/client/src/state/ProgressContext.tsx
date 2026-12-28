import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import {
  BADGES,
  type BadgeDefinition,
  type BadgeMetric,
  type BadgeTier,
} from '@client/src/data/gamification';
import {
  getLesson,
  TOTAL_DAYS,
} from '@client/src/data/lessons';
import {
  applyTheme,
  DEFAULT_THEME_ID,
  getTheme,
  type ThemeDefinition,
  type ThemeId,
} from '@client/src/data/themes';

export type GoalId = 'casual' | 'regular' | 'intense';

export interface UserProgress {
  name: string;
  goal: GoalId;
  dailyGoalXp: number;
  hsk: number;
  xp: number;
  streak: number;
  currentDay: number;
  completedLessons: string[];
  savedWords: string[];
  completedDialogues: string[];
  completedWriting: string[];
  completedReadings: string[];
  quizBest: Record<string, number>;
  quizPerfectCount: number;
  srsReviewed: number;
  srsDue: number;
  weeklyXp: number[];
  theme: ThemeId;
  premium: boolean;
  reduceMotion: boolean;
  onboardingDone: boolean;
  badges: string[];
}

export interface LevelInfo {
  level: number;
  currentMin: number;
  nextMin: number;
  progressPercent: number;
  remaining: number;
}

export interface BadgeStatus {
  badge: BadgeDefinition;
  value: number;
  earned: boolean;
  percent: number;
  remaining: number;
}

interface LevelUpPayload {
  from: number;
  to: number;
}

interface FinishOnboardingPayload {
  name?: string;
  goal: GoalId;
  hsk: number;
  dailyGoalXp: number;
}

interface QuizResultPayload {
  percent: number;
  xp: number;
  newBest: boolean;
}

interface ProgressContextValue {
  progress: UserProgress;
  levelInfo: LevelInfo;
  todayXp: number;
  todayIndex: number;
  themeDef: ThemeDefinition;
  badgeStatuses: BadgeStatus[];
  srsOpen: boolean;
  paywallOpen: boolean;
  levelUp: LevelUpPayload | null;
  openSrs: () => void;
  closeSrs: () => void;
  openPaywall: () => void;
  closePaywall: () => void;
  closeLevelUp: () => void;
  awardXp: (amount: number) => void;
  completeLesson: (lessonId: string) => boolean;
  toggleSaveWord: (wordId: string) => void;
  completeDialogue: (id: string, xp: number) => boolean;
  completeWriting: (hanzi: string) => boolean;
  completeReading: (id: string, xp: number) => boolean;
  recordQuiz: (lessonId: string, correct: number, total: number) => QuizResultPayload;
  recordSrs: (count: number) => void;
  setThemeId: (id: ThemeId) => void;
  setReduceMotion: (value: boolean) => void;
  toggleReduceMotion: () => void;
  setPremium: (value: boolean) => void;
  activatePremium: () => void;
  finishOnboarding: (payload: FinishOnboardingPayload) => void;
  resetProgress: () => void;
  exportProgress: () => string;
}

const STORAGE_KEY = 'yeu-tieng-trung-progress-v1';
const LEVEL_THRESHOLDS = [0, 250, 600, 1050, 1600, 2300, 3200];

const SEED_SAVED_WORDS = [
  'greetings-w1',
  'greetings-w2',
  'greetings-w3',
  'numbers-w1',
  'numbers-w5',
  'family-w1',
  'family-w2',
  'family-w4',
  'food-w1',
  'food-w3',
  'shopping-w1',
  'directions-w1',
];

function getTodayIndex(): number {
  const day = new Date().getDay();
  return (day + 6) % 7;
}

function createDefaultProgress(): UserProgress {
  return {
    name: 'Minh Anh',
    goal: 'regular',
    dailyGoalXp: 80,
    hsk: 2,
    xp: 1240,
    streak: 7,
    currentDay: 22,
    completedLessons: ['greetings', 'numbers', 'family'],
    savedWords: SEED_SAVED_WORDS,
    completedDialogues: ['greetings'],
    completedWriting: ['一', '二'],
    completedReadings: ['reading-hello'],
    quizBest: { greetings: 100, numbers: 83 },
    quizPerfectCount: 1,
    srsReviewed: 18,
    srsDue: 8,
    weeklyXp: [90, 110, 80, 140, 120, 100, 60],
    theme: DEFAULT_THEME_ID,
    premium: false,
    reduceMotion: false,
    onboardingDone: false,
    badges: ['first-step', 'streak-7', 'xp-500', 'quiz-perfect', 'srs-40'].filter(
      (id) => id !== 'srs-40',
    ),
  };
}

function createFreshProgress(): UserProgress {
  return {
    ...createDefaultProgress(),
    xp: 0,
    streak: 0,
    currentDay: 1,
    completedLessons: [],
    savedWords: [],
    completedDialogues: [],
    completedWriting: [],
    completedReadings: [],
    quizBest: {},
    quizPerfectCount: 0,
    srsReviewed: 0,
    srsDue: 8,
    weeklyXp: [0, 0, 0, 0, 0, 0, 0],
    onboardingDone: false,
    badges: [],
  };
}

export function getLevelInfo(xp: number): LevelInfo {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  const currentMin = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const nextMin = LEVEL_THRESHOLDS[level] ?? currentMin + 1000;
  const span = Math.max(1, nextMin - currentMin);
  const progressPercent = Math.min(
    100,
    Math.max(0, ((xp - currentMin) / span) * 100),
  );
  return {
    level,
    currentMin,
    nextMin,
    progressPercent,
    remaining: Math.max(0, nextMin - xp),
  };
}

function badgeMetricValue(metric: BadgeMetric, progress: UserProgress): number {
  switch (metric) {
    case 'xp':
      return progress.xp;
    case 'streak':
      return progress.streak;
    case 'lessons':
      return progress.completedLessons.length;
    case 'words':
      return progress.savedWords.length;
    case 'srs':
      return progress.srsReviewed;
    case 'dialogues':
      return progress.completedDialogues.length;
    case 'writing':
      return progress.completedWriting.length;
    case 'quizPerfect':
      return progress.quizPerfectCount;
    case 'days':
      return Math.max(0, progress.currentDay - 1);
    default:
      return 0;
  }
}

export function getBadgeStatuses(progress: UserProgress): BadgeStatus[] {
  return BADGES.map((badge) => {
    const value = badgeMetricValue(badge.metric, progress);
    const earned =
      progress.badges.includes(badge.id) || value >= badge.target;
    return {
      badge,
      value,
      earned,
      percent: Math.min(100, Math.round((value / badge.target) * 100)),
      remaining: Math.max(0, badge.target - value),
    };
  });
}

function finalizeProgress(prev: UserProgress): UserProgress {
  const statuses = getBadgeStatuses(prev);
  const earnedIds = statuses
    .filter((item) => item.earned)
    .map((item) => item.badge.id);
  const merged = Array.from(new Set([...prev.badges, ...earnedIds]));
  if (merged.length === prev.badges.length) return prev;
  return { ...prev, badges: merged };
}

function withXp(prev: UserProgress, amount: number): UserProgress {
  if (amount <= 0) return prev;
  const today = getTodayIndex();
  const weeklyXp = prev.weeklyXp.map((value, index) =>
    index === today ? value + amount : value,
  );
  return {
    ...prev,
    xp: prev.xp + amount,
    weeklyXp,
  };
}

function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createDefaultProgress();
    const defaults = createDefaultProgress();
    const data = parsed as Partial<UserProgress>;
    const merged: UserProgress = {
      ...defaults,
      ...data,
      weeklyXp:
        Array.isArray(data.weeklyXp) && data.weeklyXp.length === 7
          ? data.weeklyXp.map((value) => Number(value) || 0)
          : defaults.weeklyXp,
      completedLessons: Array.isArray(data.completedLessons)
        ? data.completedLessons
        : defaults.completedLessons,
      savedWords: Array.isArray(data.savedWords)
        ? data.savedWords
        : defaults.savedWords,
      completedDialogues: Array.isArray(data.completedDialogues)
        ? data.completedDialogues
        : defaults.completedDialogues,
      completedWriting: Array.isArray(data.completedWriting)
        ? data.completedWriting
        : defaults.completedWriting,
      completedReadings: Array.isArray(data.completedReadings)
        ? data.completedReadings
        : defaults.completedReadings,
      quizBest:
        data.quizBest && typeof data.quizBest === 'object'
          ? data.quizBest
          : defaults.quizBest,
      badges: Array.isArray(data.badges) ? data.badges : defaults.badges,
      theme: (data.theme as ThemeId) || defaults.theme,
    };
    return finalizeProgress(merged);
  } catch {
    return createDefaultProgress();
  }
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [srsOpen, setSrsOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [levelUp, setLevelUp] = useState<LevelUpPayload | null>(null);
  const levelRef = useRef<number>(getLevelInfo(progress.xp).level);
  const badgeRef = useRef<string[]>(progress.badges);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      toast.error('Không thể lưu tiến độ trên thiết bị này.');
    }
  }, [progress]);

  useEffect(() => {
    applyTheme(getTheme(progress.theme), progress.reduceMotion);
  }, [progress.theme, progress.reduceMotion]);

  useEffect(() => {
    const nextLevel = getLevelInfo(progress.xp).level;
    if (nextLevel > levelRef.current) {
      setLevelUp({ from: levelRef.current, to: nextLevel });
    }
    levelRef.current = nextLevel;
  }, [progress.xp]);

  useEffect(() => {
    const previous = new Set(badgeRef.current);
    const newBadges = progress.badges.filter((id) => !previous.has(id));
    if (newBadges.length > 0) {
      const names = newBadges
        .map((id) => BADGES.find((badge) => badge.id === id)?.name)
        .filter((name): name is string => Boolean(name));
      if (names.length > 0) {
        toast.success(`Mở khoá huy hiệu: ${names.join(', ')}`);
      }
    }
    badgeRef.current = progress.badges;
  }, [progress.badges]);

  const awardXp = useCallback((amount: number) => {
    if (amount <= 0) return;
    setProgress((prev) => finalizeProgress(withXp(prev, amount)));
  }, []);

  const completeLesson = useCallback(
    (lessonId: string): boolean => {
      const firstTime = !progress.completedLessons.includes(lessonId);
      if (!firstTime) return false;
      const lesson = getLesson(lessonId);
      setProgress((prev) => {
        if (prev.completedLessons.includes(lessonId)) return prev;
        const next: UserProgress = {
          ...prev,
          completedLessons: [...prev.completedLessons, lessonId],
          currentDay: Math.max(
            prev.currentDay,
            Math.min(TOTAL_DAYS, lesson.day + 1),
          ),
        };
        return finalizeProgress(withXp(next, lesson.xp));
      });
      return true;
    },
    [progress.completedLessons],
  );

  const toggleSaveWord = useCallback((wordId: string) => {
    setProgress((prev) => {
      const exists = prev.savedWords.includes(wordId);
      const savedWords = exists
        ? prev.savedWords.filter((id) => id !== wordId)
        : [...prev.savedWords, wordId];
      return finalizeProgress({ ...prev, savedWords });
    });
  }, []);

  const completeDialogue = useCallback(
    (id: string, xp: number): boolean => {
      const firstTime = !progress.completedDialogues.includes(id);
      if (!firstTime) return false;
      setProgress((prev) => {
        if (prev.completedDialogues.includes(id)) return prev;
        const next = {
          ...prev,
          completedDialogues: [...prev.completedDialogues, id],
        };
        return finalizeProgress(withXp(next, xp));
      });
      return true;
    },
    [progress.completedDialogues],
  );

  const completeWriting = useCallback(
    (hanzi: string): boolean => {
      const firstTime = !progress.completedWriting.includes(hanzi);
      if (!firstTime) return false;
      setProgress((prev) => {
        if (prev.completedWriting.includes(hanzi)) return prev;
        const next = {
          ...prev,
          completedWriting: [...prev.completedWriting, hanzi],
        };
        return finalizeProgress(withXp(next, 15));
      });
      return true;
    },
    [progress.completedWriting],
  );

  const completeReading = useCallback(
    (id: string, xp: number): boolean => {
      const firstTime = !progress.completedReadings.includes(id);
      if (!firstTime) return false;
      setProgress((prev) => {
        if (prev.completedReadings.includes(id)) return prev;
        const next = {
          ...prev,
          completedReadings: [...prev.completedReadings, id],
        };
        return finalizeProgress(withXp(next, xp));
      });
      return true;
    },
    [progress.completedReadings],
  );

  const recordQuiz = useCallback(
    (lessonId: string, correct: number, total: number): QuizResultPayload => {
      const safeTotal = Math.max(1, total);
      const percent = Math.round((correct / safeTotal) * 100);
      const xp = correct * 10;
      const previousBest = progress.quizBest[lessonId] ?? 0;
      const newBest = percent > previousBest;
      setProgress((prev) => {
        const prevBest = prev.quizBest[lessonId] ?? 0;
        const isPerfectFirstTime = percent === 100 && prevBest < 100;
        const next: UserProgress = {
          ...prev,
          quizBest: newBest
            ? { ...prev.quizBest, [lessonId]: percent }
            : prev.quizBest,
          quizPerfectCount: isPerfectFirstTime
            ? prev.quizPerfectCount + 1
            : prev.quizPerfectCount,
        };
        return finalizeProgress(withXp(next, xp));
      });
      return { percent, xp, newBest };
    },
    [progress.quizBest],
  );

  const recordSrs = useCallback((count: number) => {
    if (count <= 0) return;
    setProgress((prev) => {
      const next: UserProgress = {
        ...prev,
        srsReviewed: prev.srsReviewed + count,
        srsDue: Math.max(0, prev.srsDue - count),
      };
      return finalizeProgress(withXp(next, count * 5));
    });
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setProgress((prev) => ({ ...prev, theme: id }));
  }, []);

  const setReduceMotion = useCallback((value: boolean) => {
    setProgress((prev) => ({ ...prev, reduceMotion: value }));
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setProgress((prev) => ({ ...prev, reduceMotion: !prev.reduceMotion }));
  }, []);

  const setPremium = useCallback((value: boolean) => {
    setProgress((prev) => ({ ...prev, premium: value }));
  }, []);

  const activatePremium = useCallback(() => {
    setProgress((prev) => ({ ...prev, premium: true }));
    setPaywallOpen(false);
    toast.success('Đã kích hoạt gói Plus trên thiết bị này.');
  }, []);

  const finishOnboarding = useCallback(
    ({ name, goal, hsk, dailyGoalXp }: FinishOnboardingPayload) => {
      setProgress((prev) => {
        const base =
          prev.xp < 100 ? { ...prev, currentDay: 1 } : prev;
        return finalizeProgress({
          ...base,
          name: name?.trim() ? name.trim() : prev.name,
          goal,
          hsk,
          dailyGoalXp,
          onboardingDone: true,
        });
      });
    },
    [],
  );

  const resetProgress = useCallback(() => {
    setProgress(createFreshProgress());
    levelRef.current = 1;
    badgeRef.current = [];
    toast.success('Đã đặt lại tiến độ học về ngày đầu tiên.');
  }, []);

  const exportProgress = useCallback(
    () => JSON.stringify(progress, null, 2),
    [progress],
  );

  const openSrs = useCallback(() => setSrsOpen(true), []);
  const closeSrs = useCallback(() => setSrsOpen(false), []);
  const openPaywall = useCallback(() => setPaywallOpen(true), []);
  const closePaywall = useCallback(() => setPaywallOpen(false), []);
  const closeLevelUp = useCallback(() => setLevelUp(null), []);

  const todayIndex = getTodayIndex();
  const todayXp = progress.weeklyXp[todayIndex] ?? 0;
  const levelInfo = useMemo(() => getLevelInfo(progress.xp), [progress.xp]);
  const themeDef = useMemo(() => getTheme(progress.theme), [progress.theme]);
  const badgeStatuses = useMemo(() => getBadgeStatuses(progress), [progress]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      levelInfo,
      todayXp,
      todayIndex,
      themeDef,
      badgeStatuses,
      srsOpen,
      paywallOpen,
      levelUp,
      openSrs,
      closeSrs,
      openPaywall,
      closePaywall,
      closeLevelUp,
      awardXp,
      completeLesson,
      toggleSaveWord,
      completeDialogue,
      completeWriting,
      completeReading,
      recordQuiz,
      recordSrs,
      setThemeId,
      setReduceMotion,
      toggleReduceMotion,
      setPremium,
      activatePremium,
      finishOnboarding,
      resetProgress,
      exportProgress,
    }),
    [
      progress,
      levelInfo,
      todayXp,
      todayIndex,
      themeDef,
      badgeStatuses,
      srsOpen,
      paywallOpen,
      levelUp,
      openSrs,
      closeSrs,
      openPaywall,
      closePaywall,
      closeLevelUp,
      awardXp,
      completeLesson,
      toggleSaveWord,
      completeDialogue,
      completeWriting,
      completeReading,
      recordQuiz,
      recordSrs,
      setThemeId,
      setReduceMotion,
      toggleReduceMotion,
      setPremium,
      activatePremium,
      finishOnboarding,
      resetProgress,
      exportProgress,
    ],
  );

  return (
    <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error('useProgress phải nằm trong ProgressProvider');
  }
  return context;
}

export const BADGE_TIERS: BadgeTier[] = ['bronze', 'silver', 'gold', 'diamond'];
