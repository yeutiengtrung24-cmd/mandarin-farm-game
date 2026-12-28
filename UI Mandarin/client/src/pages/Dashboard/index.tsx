import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  Crown,
  Flame,
  Gamepad2,
  Languages,
  MessagesSquare,
  Palette,
  PenLine,
  Play,
  RefreshCw,
  Route,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import {
  getLevel,
  getLessonForDay,
  LESSONS,
  LEVELS,
  type Lesson,
  type LevelInfo,
} from '@client/src/data/lessons';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAY_FULL = [
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
  'Chủ nhật',
];
const WEEKDAY_BY_JS_DAY = [
  'Chủ nhật',
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
];

interface QuickLink {
  to: string;
  label: string;
  icon: LucideIcon;
}

interface StatItem {
  id: string;
  label: string;
  value: string;
  icon: LucideIcon;
  iconClass: string;
  barClass: string;
}

interface QuestItem {
  id: string;
  title: string;
  detail: string;
  done: boolean;
}

const QUICK_LINKS: QuickLink[] = [
  { to: '/dialogue', label: 'Hội thoại', icon: MessagesSquare },
  { to: '/writing', label: 'Luyện viết', icon: PenLine },
  { to: '/games', label: 'Trò chơi', icon: Gamepad2 },
  { to: '/themes', label: 'Chủ đề', icon: Palette },
  { to: '/badges', label: 'Huy hiệu', icon: Award },
];

function formatToday(date: Date): string {
  const weekday = WEEKDAY_BY_JS_DAY[date.getDay()] ?? 'Hôm nay';
  return `${weekday}, ${date.getDate()} tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
}

const DashboardPage: React.FC = () => {
  const {
    progress,
    levelInfo,
    todayXp,
    todayIndex,
    badgeStatuses,
    openSrs,
    openPaywall,
  } = useProgress();

  const todayLabel: string = useMemo<string>(
    () => formatToday(new Date()),
    [],
  );

  const lesson: Lesson = getLessonForDay(progress.currentDay);
  const currentLevel: LevelInfo =
    LEVELS.find(
      (item: LevelInfo) =>
        progress.currentDay >= item.startDay &&
        progress.currentDay <= item.endDay,
    ) ?? getLevel(lesson.levelId);
  const featuredWord = lesson.words[0];

  const dailyGoalXp = Math.max(1, progress.dailyGoalXp);
  const goalDone = todayXp >= dailyGoalXp;
  const weeklyTotal = progress.weeklyXp.reduce(
    (sum: number, value: number) => sum + value,
    0,
  );
  const weeklyMax = Math.max(1, ...progress.weeklyXp);

  const stats: StatItem[] = [
    {
      id: 'xp',
      label: 'Tổng XP',
      value: progress.xp.toLocaleString('vi-VN'),
      icon: Star,
      iconClass: 'text-[var(--yt-gold)]',
      barClass: 'bg-[var(--yt-gold)]',
    },
    {
      id: 'streak',
      label: 'Chuỗi ngày',
      value: `${progress.streak} ngày`,
      icon: Flame,
      iconClass: 'text-el-accent-strong',
      barClass: 'bg-el-accent-strong',
    },
    {
      id: 'lessons',
      label: 'Bài đã xong',
      value: `${progress.completedLessons.length}`,
      icon: BookOpen,
      iconClass: 'text-status-success',
      barClass: 'bg-status-success',
    },
    {
      id: 'words',
      label: 'Từ đã lưu',
      value: `${progress.savedWords.length}`,
      icon: Bookmark,
      iconClass: 'text-el-accent-2',
      barClass: 'bg-el-accent-2',
    },
    {
      id: 'hsk',
      label: 'HSK hiện tại',
      value: `HSK ${progress.hsk}`,
      icon: Languages,
      iconClass: 'text-el-ink-soft',
      barClass: 'bg-el-ink-soft',
    },
  ];

  const quests: QuestItem[] = [
    {
      id: 'goal',
      title: 'Đạt mục tiêu XP hôm nay',
      detail: `${todayXp.toLocaleString('vi-VN')} / ${dailyGoalXp.toLocaleString('vi-VN')} XP`,
      done: goalDone,
    },
    {
      id: 'lesson',
      title: 'Hoàn thành 1 bài học',
      detail: `${progress.completedLessons.length} bài đã xong`,
      done: progress.completedLessons.length > 0,
    },
    {
      id: 'srs',
      title: 'Ôn tập thẻ SRS',
      detail:
        progress.srsDue === 0
          ? 'Hôm nay đã ôn xong'
          : `${progress.srsDue} thẻ đang chờ`,
      done: progress.srsDue === 0 || progress.srsReviewed > 0,
    },
  ];
  const questsDone = quests.filter((quest: QuestItem) => quest.done).length;

  const nextLessons: Lesson[] = useMemo(
    () =>
      LESSONS.filter(
        (item: Lesson) => !progress.completedLessons.includes(item.id),
      ).slice(0, 2),
    [progress.completedLessons],
  );

  const earnedBadges = badgeStatuses.filter((item) => item.earned);
  const recentBadges = earnedBadges.slice(-3).reverse();

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow={todayLabel}
        title={`Chào ${progress.name}, hôm nay học gì nhé?`}
        description="Mầm Mây đã chuẩn bị bài học hôm nay rồi — mình cùng học một chút thôi nhé."
        actions={
          <>
            <span className="stamp">
              <Flame className="h-3.5 w-3.5 text-el-accent-strong" />
              {progress.streak} ngày
            </span>
            <span className="chip chip-accent">
              <Star className="h-3.5 w-3.5" />
              {progress.xp.toLocaleString('vi-VN')} XP
            </span>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,330px)] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <PaperCard
            tape="coral"
            className="paper-wash-accent rise overflow-hidden p-4 sm:p-6 lg:p-7"
          >
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)] sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="chip chip-accent">
                    <BookOpen className="h-3.5 w-3.5" />
                    Ngày {progress.currentDay}
                  </span>
                  <span className="chip chip-violet">{currentLevel.name}</span>
                  <span className="chip">{lesson.title}</span>
                </div>

                <h2 className="font-display mt-3 text-[22px] font-extrabold leading-tight text-el-ink sm:text-[26px]">
                  Hôm nay mình cùng học “{lesson.title}” nhé!
                </h2>

                <div className="relative mt-4 rounded-[18px] border-2 border-el-border-strong bg-el-surface-solid p-3 shadow-[0_3px_0_var(--el-border)]">
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 left-6 h-4 w-9 rounded-[6px] border border-el-border bg-[color-mix(in_srgb,var(--yt-gold)_55%,var(--el-surface-solid))]"
                  />
                  <div className="flex items-start gap-2.5">
                    <KitImage
                      src={getBloomImage('mascot-reading')}
                      alt="Mầm Mây đang đọc sách"
                      className="h-11 w-11 shrink-0 rounded-[12px] border border-el-border"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-el-accent-strong">
                        <Sparkles className="h-3.5 w-3.5" />
                        Mầm Mây nhắn
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-snug text-el-ink-soft">
                        Chỉ {lesson.minutes} phút thôi, học xong mình nhận thêm{' '}
                        {lesson.xp} XP và tưới hoa cho chuỗi ngày nhé!
                      </p>
                    </div>
                  </div>
                </div>

                {featuredWord && (
                  <div className="paper-inset mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 p-3">
                    <span className="font-cn text-lg font-extrabold leading-none text-el-ink">
                      {featuredWord.hanzi}
                    </span>
                    <span className="text-xs font-extrabold text-el-accent-strong">
                      {featuredWord.pinyin}
                    </span>
                    <span className="text-xs font-semibold text-el-ink-soft">
                      {featuredWord.meaning}
                    </span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild className="btn-paper min-h-11 text-sm">
                    <Link to={`/lesson/${lesson.id}`}>
                      <Play className="h-4 w-4" />
                      Tiếp tục học
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="btn-soft-paper min-h-11 text-sm"
                  >
                    <Link to={`/quiz/${lesson.id}`}>
                      <Zap className="h-4 w-4" />
                      Kiểm tra nhanh
                    </Link>
                  </Button>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-extrabold text-el-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Target className="h-3.5 w-3.5 text-el-accent-strong" />
                        Mục tiêu hôm nay
                      </span>
                      <span className="tnum text-el-accent-strong">
                        {todayXp.toLocaleString('vi-VN')} /{' '}
                        {dailyGoalXp.toLocaleString('vi-VN')} XP
                      </span>
                    </div>
                    <ProgressBar
                      value={todayXp}
                      max={dailyGoalXp}
                      label={`Mục tiêu XP hôm nay: ${todayXp} trên ${dailyGoalXp} XP`}
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-extrabold text-el-ink">
                      <span>Cấp {levelInfo.level}</span>
                      <span className="tnum text-el-ink-soft">
                        còn {levelInfo.remaining.toLocaleString('vi-VN')} XP tới
                        cấp sau
                      </span>
                    </div>
                    <ProgressBar
                      value={levelInfo.progressPercent}
                      max={100}
                      tone="violet"
                      label={`Tiến độ cấp ${levelInfo.level}`}
                    />
                  </div>
                </div>
              </div>

              <div className="relative min-w-0">
                <div className="paper-wash-accent relative overflow-hidden rounded-[26px] border-2 border-el-border-strong p-2 shadow-[0_6px_0_var(--el-border)]">
                  <span
                    aria-hidden="true"
                    className="tape -top-1 right-6 w-20"
                  />
                  <KitImage
                    src={getBloomImage('hero-girl')}
                    alt="Cô Mai và Mầm Mây đang học bài bên khung cửa sổ hoa"
                    className="aspect-[4/3] w-full rounded-[18px] border-2 border-el-border-strong object-cover"
                    loading="eager"
                  />
                </div>
                <KitImage
                  src={getBloomImage('mascot-3')}
                  alt="Sticker Mầm Mây vẫy tay chào bạn"
                  className="animate-bob absolute -bottom-4 -left-2 h-16 w-16 rounded-full border-2 border-el-border-strong bg-el-surface-solid object-contain p-1 shadow-[0_4px_0_var(--el-border)]"
                />
              </div>
            </div>
          </PaperCard>

          <PaperCard
            data-ai-section-type="card-stat"
            className="p-3 sm:p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                <Bookmark className="h-4 w-4 text-el-accent-strong" />
                Sổ học tập của bạn
              </h2>
              <span className="text-[11px] font-bold text-el-muted">
                Cập nhật theo tiến độ hôm nay
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {stats.map((stat: StatItem, index: number) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.id}
                    className={cn(
                      'relative overflow-hidden rounded-[16px] border border-el-border bg-el-surface-inset px-3 pb-3 pt-4',
                      index === stats.length - 1 && 'col-span-2 sm:col-span-1',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-3 top-0 h-1.5 w-10 rounded-b-full',
                        stat.barClass,
                      )}
                    />
                    <div className="flex items-center gap-1.5">
                      <Icon
                        className={cn('h-4 w-4 shrink-0', stat.iconClass)}
                      />
                      <span className="truncate text-[10px] font-extrabold uppercase tracking-[0.08em] text-el-muted">
                        {stat.label}
                      </span>
                    </div>
                    <p className="font-display tnum mt-1.5 text-xl font-extrabold leading-none text-el-ink">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </PaperCard>

          <PaperCard tape="violet" className="p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-[10px] border border-el-border bg-el-surface-inset text-el-accent-2">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-el-ink">
                    Tuần học này
                  </h2>
                  <p className="text-[11px] font-bold text-el-muted">
                    XP bạn đã gom được từng ngày
                  </p>
                </div>
              </div>
              <span className="stamp">
                <TrendingUp className="h-3.5 w-3.5 text-el-accent-strong" />
                {weeklyTotal.toLocaleString('vi-VN')} XP
              </span>
            </div>
            <div
              role="list"
              aria-label="XP từng ngày trong tuần"
              className="grid grid-cols-7 gap-1.5 sm:gap-2.5"
            >
              {progress.weeklyXp.map((value: number, index: number) => {
                const isToday = index === todayIndex;
                const heightPercent =
                  value <= 0
                    ? 6
                    : Math.max(10, Math.round((value / weeklyMax) * 100));
                let barClass =
                  'bg-[color-mix(in_srgb,var(--el-accent)_36%,var(--el-surface-solid))]';
                if (isToday) barClass = 'bg-el-accent-strong';
                else if (value <= 0) barClass = 'bg-el-border-strong';
                return (
                  <div
                    key={WEEKDAY_SHORT[index]}
                    role="listitem"
                    aria-label={`${WEEKDAY_FULL[index]}: ${value.toLocaleString('vi-VN')} XP${isToday ? ', hôm nay' : ''}`}
                    aria-current={isToday ? 'date' : undefined}
                    className="flex min-w-0 flex-col items-center gap-1.5"
                  >
                    <span
                      className={cn(
                        'tnum text-[10px] font-extrabold leading-none',
                        isToday ? 'text-el-accent-strong' : 'text-el-muted',
                      )}
                    >
                      {value}
                    </span>
                    <div
                      aria-hidden="true"
                      className="flex h-28 w-full items-end justify-center rounded-[10px] border border-el-border bg-el-surface-inset p-1"
                    >
                      <span
                        className={cn(
                          'block w-full max-w-[26px] rounded-[6px] transition-[height] duration-500 ease-out',
                          barClass,
                        )}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[11px] font-extrabold leading-none',
                        isToday
                          ? 'bg-el-accent-strong text-white'
                          : 'text-el-ink-soft',
                      )}
                    >
                      {WEEKDAY_SHORT[index]}
                    </span>
                  </div>
                );
              })}
            </div>
          </PaperCard>

          <PaperCard
            data-ai-section-type="card-list"
            className="p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                <Route className="h-4 w-4 text-el-accent-2" />
                Tiếp theo trong lộ trình
              </h2>
              <Link
                to="/roadmap"
                className="focus-ring bloom-link text-xs font-extrabold"
              >
                Xem lộ trình
              </Link>
            </div>
            {nextLessons.length === 0 ? (
              <p className="paper-inset p-3 text-sm font-semibold text-el-ink-soft">
                Bạn đã hoàn thành tất cả bài học hiện có — tuyệt vời! Cùng ôn
                SRS hoặc khám phá trò chơi nhé.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {nextLessons.map((item: Lesson) => (
                  <Link
                    key={item.id}
                    to={`/lesson/${item.id}`}
                    className="focus-ring paper-card-soft hover-lift group flex items-center gap-3 p-3"
                  >
                    <KitImage
                      src={getBloomImage(item.cover)}
                      alt={`Ảnh minh hoạ bài ${item.title}`}
                      className="h-16 w-16 shrink-0 rounded-[14px] border border-el-border"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="chip chip-accent !min-h-5 !px-2 !text-[10px]">
                          {item.hsk}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-el-muted">
                          Ngày {item.day}
                        </span>
                      </span>
                      <span className="font-display mt-1 block truncate text-sm font-extrabold text-el-ink">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-bold text-el-ink-soft">
                        {item.minutes} phút · +{item.xp} XP
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-el-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            )}
          </PaperCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <PaperCard
            tape="gold"
            className="paper-wash-violet overflow-hidden p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <KitImage
                src={getBloomImage('mascot-12')}
                alt="Mầm Mây đồng hành cùng bạn ôn tập"
                className="animate-float h-20 w-20 shrink-0 rounded-[18px]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-accent-2">
                  Ôn tập SRS
                </p>
                <h2 className="font-display mt-1 text-lg font-extrabold leading-tight text-el-ink">
                  {progress.srsDue > 0
                    ? `${progress.srsDue} thẻ đang chờ bạn`
                    : 'Hôm nay đã ôn xong'}
                </h2>
                <p className="mt-1 text-xs font-semibold leading-snug text-el-ink-soft">
                  {progress.srsDue > 0
                    ? 'Ôn nhanh một lượt để trí nhớ thêm bền nhé.'
                    : 'Mầm Mây cất thẻ vào hộp, mai mình ôn tiếp.'}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="chip chip-violet">
                <RefreshCw className="h-3.5 w-3.5" />
                Đã ôn {progress.srsReviewed} thẻ
              </span>
              <span className="tnum font-display text-2xl font-extrabold leading-none text-el-accent-2">
                {progress.srsDue}
              </span>
            </div>
            <Button
              type="button"
              className={cn(
                'btn-paper mt-3 min-h-11 w-full text-sm',
                progress.srsDue === 0 && 'opacity-60',
              )}
              disabled={progress.srsDue === 0}
              onClick={openSrs}
            >
              <RefreshCw className="h-4 w-4" />
              {progress.srsDue === 0 ? 'Đã ôn xong hôm nay' : 'Ôn tập ngay'}
            </Button>
          </PaperCard>

          <PaperCard className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                <Target className="h-4 w-4 text-el-accent-strong" />
                Nhiệm vụ hôm nay
              </h2>
              <span className="chip chip-accent">
                {questsDone}/{quests.length}
              </span>
            </div>
            <ul className="space-y-2">
              {quests.map((quest: QuestItem) => (
                <li
                  key={quest.id}
                  className={cn(
                    'flex items-start gap-2.5 rounded-[14px] border p-2.5',
                    quest.done
                      ? 'border-[color-mix(in_srgb,var(--status-success)_30%,transparent)] bg-status-success-soft'
                      : 'border-el-border bg-el-surface-inset',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
                      quest.done
                        ? 'border-status-success bg-status-success text-white'
                        : 'border-el-border-strong bg-el-surface-solid text-el-muted',
                    )}
                  >
                    {quest.done ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3 w-3" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        'block text-sm font-extrabold',
                        quest.done ? 'text-el-ink' : 'text-el-ink-soft',
                      )}
                    >
                      {quest.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-bold text-el-muted">
                      {quest.detail}
                    </span>
                  </span>
                  <span className="sr-only">
                    {quest.done ? 'Đã hoàn thành' : 'Chưa hoàn thành'}
                  </span>
                </li>
              ))}
            </ul>
          </PaperCard>

          <PaperCard
            data-ai-section-type="card-menu"
            className="p-4 sm:p-5"
          >
            <h2 className="font-display mb-3 text-base font-extrabold text-el-ink">
              Góc luyện tập
            </h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
              {QUICK_LINKS.map((item: QuickLink) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="focus-ring group flex min-h-11 items-center gap-1.5 rounded-[14px] border border-el-border bg-el-surface-inset px-2.5 py-2 text-[13px] font-extrabold text-el-ink transition-colors hover:border-el-border-strong hover:bg-el-surface-hover"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-el-accent-strong" />
                    <span className="min-w-0 truncate">{item.label}</span>
                    <ChevronRight className="ml-auto h-3 w-3 shrink-0 text-el-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              })}
            </div>
          </PaperCard>

          <PaperCard className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                <Award className="h-4 w-4 text-[var(--yt-gold)]" />
                Huy hiệu gần đây
              </h2>
              <span className="chip">
                {earnedBadges.length}/{badgeStatuses.length} đã mở
              </span>
            </div>
            {recentBadges.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {recentBadges.map((item) => (
                  <li
                    key={item.badge.id}
                    className="paper-inset flex min-w-0 items-center gap-2 px-2 py-1.5"
                  >
                    <KitImage
                      src={getBloomImage(item.badge.icon)}
                      alt={`Huy hiệu ${item.badge.name}`}
                      className="h-8 w-8 shrink-0 rounded-[10px] object-contain"
                    />
                    <span className="min-w-0 max-w-[140px] truncate text-xs font-extrabold text-el-ink">
                      {item.badge.name}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="paper-inset mt-3 p-3 text-sm font-semibold text-el-ink-soft">
                Hoàn thành bài học đầu tiên để mở huy hiệu đầu tiên nhé.
              </p>
            )}
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper mt-3 min-h-10 w-full text-xs"
            >
              <Link to="/badges">
                Xem phòng trưng bày huy hiệu
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </PaperCard>

          <PaperCard
            className={cn(
              'overflow-hidden p-4 sm:p-5',
              !progress.premium && 'paper-wash-accent',
            )}
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] border border-el-border-strong bg-el-surface-solid text-el-accent-strong">
                <Crown className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-extrabold text-el-ink">
                  {progress.premium ? 'Bạn đang dùng Plus' : 'Mở khoá Plus'}
                </p>
                <p className="mt-1 text-xs font-semibold leading-snug text-el-ink-soft">
                  {progress.premium
                    ? 'Mọi nội dung mở rộng đã sẵn sàng cho bạn.'
                    : 'Thêm bộ đề luyện tập, chủ đề độc quyền và huy hiệu đặc biệt.'}
                </p>
              </div>
            </div>
            {!progress.premium && (
              <Button
                type="button"
                className="btn-paper mt-3 min-h-10 w-full text-xs"
                onClick={openPaywall}
              >
                <Crown className="h-4 w-4" />
                Mở khoá Plus
              </Button>
            )}
          </PaperCard>
        </aside>
      </div>
    </div>
  );
};

export default DashboardPage;
