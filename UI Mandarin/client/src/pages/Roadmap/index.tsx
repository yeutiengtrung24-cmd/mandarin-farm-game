import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Languages,
  Lock,
  Play,
  Route,
  Sparkles,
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
  getLesson,
  getLessonForDay,
  LEVELS,
  TOTAL_DAYS,
  type Lesson,
  type LevelInfo,
} from '@client/src/data/lessons';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

type YearNumber = 1 | 2 | 3;
type LevelStatus = 'done' | 'current' | 'upcoming';
type DayStatus = 'done' | 'today' | 'locked';

interface YearDef {
  year: YearNumber;
  label: string;
  startDay: number;
  endDay: number;
  hsk: string;
  title: string;
}

interface StatusMeta {
  label: string;
  chipClass: string;
  icon: LucideIcon;
}

const YEARS: YearDef[] = [
  {
    year: 1,
    label: 'Năm 1',
    startDay: 1,
    endDay: 365,
    hsk: 'HSK 1 → HSK 2',
    title: 'Đặt nền móng',
  },
  {
    year: 2,
    label: 'Năm 2',
    startDay: 366,
    endDay: 730,
    hsk: 'HSK 3 → HSK 4',
    title: 'Tự tin giao tiếp',
  },
  {
    year: 3,
    label: 'Năm 3',
    startDay: 731,
    endDay: 1095,
    hsk: 'HSK 5 → HSK 6',
    title: 'Vươn ra thế giới',
  },
];

const LEVEL_STATUS_META: Record<LevelStatus, StatusMeta> = {
  done: { label: 'Đã qua', chipClass: 'chip chip-success', icon: Check },
  current: { label: 'Đang học', chipClass: 'chip chip-accent', icon: Sparkles },
  upcoming: { label: 'Sắp tới', chipClass: 'chip', icon: Lock },
};

const DAY_STATUS_META: Record<DayStatus, StatusMeta> = {
  done: {
    label: 'Đã hoàn thành',
    chipClass: 'chip chip-success',
    icon: Check,
  },
  today: { label: 'Hôm nay', chipClass: 'chip chip-accent', icon: Sparkles },
  locked: { label: 'Còn khoá', chipClass: 'chip', icon: Lock },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getYearNumber(day: number): YearNumber {
  if (day <= 365) return 1;
  if (day <= 730) return 2;
  return 3;
}

function getYearDef(year: YearNumber): YearDef {
  return YEARS.find((item: YearDef) => item.year === year) ?? YEARS[0];
}

function getLevelForDay(day: number): LevelInfo {
  return (
    LEVELS.find(
      (item: LevelInfo) => day >= item.startDay && day <= item.endDay,
    ) ?? LEVELS[LEVELS.length - 1]
  );
}

function getLevelStatus(level: LevelInfo, currentDay: number): LevelStatus {
  if (currentDay > level.endDay) return 'done';
  if (currentDay >= level.startDay) return 'current';
  return 'upcoming';
}

function getDayStatus(day: number, currentDay: number): DayStatus {
  if (day < currentDay) return 'done';
  if (day === currentDay) return 'today';
  return 'locked';
}

function getDayStateLabel(day: number, currentDay: number): string {
  if (day === currentDay) return 'hôm nay';
  if (day < currentDay) return 'đã xong';
  return 'còn khoá';
}

const RoadmapPage: React.FC = () => {
  const { progress } = useProgress();
  const currentDay = clamp(
    Math.round(progress.currentDay) || 1,
    1,
    TOTAL_DAYS,
  );

  const [activeYear, setActiveYear] = useState<YearNumber>(() =>
    getYearNumber(currentDay),
  );
  const [selectedDay, setSelectedDay] = useState<number>(() => currentDay);

  const yearDef = getYearDef(activeYear);
  const yearDays = useMemo<number[]>(() => {
    const days: number[] = [];
    for (let day = yearDef.startDay; day <= yearDef.endDay; day += 1) {
      days.push(day);
    }
    return days;
  }, [yearDef]);

  const yearDoneCount = clamp(
    currentDay - yearDef.startDay,
    0,
    yearDays.length,
  );

  const passedDays = Math.max(0, currentDay - 1);
  const remainingDays = Math.max(0, TOTAL_DAYS - currentDay);
  const overallPercent = Math.min(
    100,
    Math.max(0, ((currentDay - 1) / TOTAL_DAYS) * 100),
  );
  const overallPercentLabel = overallPercent.toLocaleString('vi-VN', {
    maximumFractionDigits: 1,
  });

  const todayLesson: Lesson = getLessonForDay(currentDay);

  const selectedLevel: LevelInfo = getLevelForDay(selectedDay);
  const selectedLesson: Lesson = getLessonForDay(selectedDay);
  const selectedDayStatus: DayStatus = getDayStatus(selectedDay, currentDay);
  const selectedDayMeta = DAY_STATUS_META[selectedDayStatus];
  const SelectedDayIcon = selectedDayMeta.icon;
  const selectedLessonWord = selectedLesson.words[0];

  const handleSelectYear = (year: YearNumber): void => {
    const def = getYearDef(year);
    setActiveYear(year);
    setSelectedDay((prev: number) =>
      prev >= def.startDay && prev <= def.endDay
        ? prev
        : clamp(currentDay, def.startDay, def.endDay),
    );
  };

  const handleSelectLevel = (level: LevelInfo): void => {
    const targetDay = clamp(currentDay, level.startDay, level.endDay);
    setActiveYear(getYearNumber(targetDay));
    setSelectedDay(targetDay);
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Lộ trình 3 năm"
        title="1.095 ngày, từng bước thật nhẹ"
        description="Mỗi ngày là một con tem nhỏ trên trang sổ tay: 7 chặng HSK trải dài qua 3 năm học, bạn chỉ cần đi trọn vẹn ngày hôm nay."
        actions={
          <Button asChild className="btn-paper min-h-11 text-sm">
            <Link to={`/lesson/${todayLesson.id}`}>
              <Play className="h-4 w-4" />
              Học tiếp ngày {currentDay}
            </Link>
          </Button>
        }
      />

      <PaperCard
        tape="gold"
        className="paper-wash-accent overflow-hidden p-4 sm:p-6"
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,310px)] lg:items-center">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-accent-strong">
              Hành trình của bạn
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold leading-tight text-el-ink sm:text-[28px]">
              Ngày {currentDay.toLocaleString('vi-VN')} /{' '}
              {TOTAL_DAYS.toLocaleString('vi-VN')}
            </h2>
            <div className="mt-3 flex items-center justify-between gap-2 text-xs font-extrabold text-el-ink">
              <span>Đã đi {passedDays.toLocaleString('vi-VN')} ngày</span>
              <span className="tnum text-el-accent-strong">
                {overallPercentLabel}%
              </span>
            </div>
            <ProgressBar
              value={passedDays}
              max={TOTAL_DAYS}
              label={`Tiến độ toàn lộ trình: ${overallPercentLabel}%`}
              className="mt-2 h-3"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="chip chip-accent">
                <Languages className="h-3.5 w-3.5" />
                HSK hiện tại {progress.hsk}
              </span>
              <span className="chip chip-success">
                <BookOpen className="h-3.5 w-3.5" />
                {progress.completedLessons.length} bài đã xong
              </span>
              <span className="chip">
                Còn {remainingDays.toLocaleString('vi-VN')} ngày phía trước
              </span>
            </div>
          </div>

          <div className="paper-inset min-w-0 p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
              3 năm, 3 chặng lớn
            </p>
            <ul className="mt-2 space-y-1.5">
              {YEARS.map((item: YearDef) => {
                const isActiveYear = item.year === activeYear;
                return (
                  <li
                    key={item.year}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-[12px] px-2 py-1.5 text-xs font-extrabold',
                      isActiveYear
                        ? 'bg-el-accent-soft text-el-ink'
                        : 'text-el-ink-soft',
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'inline-block h-2 w-2 rounded-full',
                          isActiveYear
                            ? 'bg-el-accent-strong'
                            : 'bg-el-border-strong',
                        )}
                      />
                      {item.label} · {item.title}
                    </span>
                    <span className="tnum text-[11px] font-bold text-el-muted">
                      ngày {item.startDay.toLocaleString('vi-VN')}–
                      {item.endDay.toLocaleString('vi-VN')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </PaperCard>

      <div
        role="group"
        aria-label="Chọn năm trong lộ trình"
        className="paper-card mt-6 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4"
      >
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          {YEARS.map((item: YearDef) => {
            const isActive = item.year === activeYear;
            return (
              <button
                key={item.year}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectYear(item.year)}
                className={cn(
                  'focus-ring min-h-11 flex-1 rounded-full px-4 text-sm font-extrabold sm:flex-none sm:px-5',
                  isActive
                    ? 'btn-paper border-2 border-el-accent-strong bg-el-accent-strong text-white'
                    : 'btn-soft-paper text-el-ink',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] font-bold text-el-muted sm:text-right">
          {yearDef.hsk} · Ngày {yearDef.startDay.toLocaleString('vi-VN')} –{' '}
          {yearDef.endDay.toLocaleString('vi-VN')}
        </p>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,330px)] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="roadmap-levels-heading" className="min-w-0">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <h2
                id="roadmap-levels-heading"
                className="font-display flex items-center gap-2 text-lg font-extrabold text-el-ink"
              >
                <Route className="h-4 w-4 text-el-accent-2" />
                7 chặng HSK
              </h2>
              <p className="text-[11px] font-bold text-el-muted">
                Chạm vào một chặng để xem các ngày bên trong
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {LEVELS.map((level: LevelInfo) => {
                const status = getLevelStatus(level, currentDay);
                const statusMeta = LEVEL_STATUS_META[status];
                const StatusIcon = statusMeta.icon;
                const daysInLevel = level.endDay - level.startDay + 1;
                const passedInLevel = clamp(
                  currentDay - level.startDay,
                  0,
                  daysInLevel,
                );
                const levelPercent = Math.round(
                  (passedInLevel / daysInLevel) * 100,
                );
                const isSelected = selectedLevel.id === level.id;
                return (
                  <div
                    key={level.id}
                    className={cn(
                      'paper-card-soft hover-lift group relative p-2.5',
                      isSelected &&
                        'border-el-accent-strong shadow-[0_6px_0_color-mix(in_srgb,var(--el-accent)_32%,transparent)]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectLevel(level)}
                      aria-pressed={isSelected}
                      aria-label={`${level.name} — ${level.title}: ${statusMeta.label}. Ngày ${level.startDay} đến ${level.endDay}.`}
                      className="focus-ring absolute inset-0 z-10 cursor-pointer rounded-[calc(var(--el-radius)+2px)]"
                    />
                    <div className="relative h-24 w-full overflow-hidden rounded-[14px] border border-el-border-strong bg-el-surface-inset">
                      <KitImage
                        src={getBloomImage(level.cover)}
                        alt={`Ảnh bìa ${level.name} — ${level.title}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span
                        className={cn(
                          'absolute left-2 top-2',
                          statusMeta.chipClass,
                        )}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {statusMeta.label}
                      </span>
                      <span className="chip chip-violet absolute right-2 top-2">
                        {level.hsk}
                      </span>
                    </div>
                    <div className="mt-2.5 px-0.5">
                      <p className="font-display text-base font-extrabold leading-tight text-el-ink">
                        {level.name} · {level.title}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-el-muted">
                        Ngày {level.startDay.toLocaleString('vi-VN')} –{' '}
                        {level.endDay.toLocaleString('vi-VN')}
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-el-ink-soft">
                        {level.subtitle}
                      </p>
                      <div className="mt-2.5">
                        <ProgressBar
                          value={passedInLevel}
                          max={daysInLevel}
                          tone={status === 'done' ? 'success' : 'accent'}
                          label={`Tiến độ ${level.name}: ${levelPercent}%`}
                        />
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-extrabold text-el-muted">
                          <span className="tnum">
                            {passedInLevel}/{daysInLevel} ngày
                          </span>
                          <span className="tnum">{levelPercent}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <PaperCard tape="gold" className="min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                  <CalendarDays className="h-4 w-4 text-el-accent-strong" />
                  {yearDef.label} · Ngày{' '}
                  {yearDef.startDay.toLocaleString('vi-VN')} –{' '}
                  {yearDef.endDay.toLocaleString('vi-VN')}
                </h2>
                <p className="mt-1 text-[11px] font-bold text-el-muted">
                  {yearDef.title} · {yearDef.hsk} · 365 ngày như những con tem
                  sổ tay
                </p>
              </div>
              <span className="chip chip-success">
                <Check className="h-3.5 w-3.5" />
                {yearDoneCount}/{yearDays.length} ngày
              </span>
            </div>

            <ul className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-extrabold text-el-ink-soft">
              <li className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 rounded-[5px] border border-[color-mix(in_srgb,var(--yt-truc)_45%,transparent)] bg-[color-mix(in_srgb,var(--yt-truc)_22%,var(--el-surface-solid))]"
                />
                Đã xong
              </li>
              <li className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 rounded-[5px] border border-el-accent-strong bg-el-accent-strong"
                />
                Hôm nay
              </li>
              <li className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 rounded-[5px] border border-el-border bg-el-surface-solid opacity-50"
                />
                Còn khoá
              </li>
            </ul>

            <div
              role="group"
              aria-label={`Các ngày trong ${yearDef.label}`}
              className="grid grid-cols-9 justify-items-center gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))] 2xl:grid-cols-[repeat(20,minmax(0,1fr))]"
            >
              {yearDays.map((day: number) => {
                const isDone = day < currentDay;
                const isActive = day === currentDay;
                const isLocked = day > currentDay;
                const isSelected = day === selectedDay;
                const stateLabel = getDayStateLabel(day, currentDay);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isLocked}
                    title={
                      isLocked
                        ? 'Hoàn thành ngày trước để mở khoá'
                        : `Ngày ${day}`
                    }
                    aria-label={`Ngày ${day}, ${stateLabel}${isSelected ? ', đang chọn' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDay(day)}
                    className={cn(
                      'day-token tnum focus-ring',
                      isDone && 'is-done',
                      isActive && 'is-active',
                      isLocked && 'is-locked',
                      isSelected &&
                        'outline-2 outline-offset-2 outline-el-accent-2',
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </PaperCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
          <PaperCard
            tape="coral"
            className="paper-wash-accent overflow-hidden p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="chip chip-violet">
                Ngày {selectedDay.toLocaleString('vi-VN')} /{' '}
                {TOTAL_DAYS.toLocaleString('vi-VN')}
              </span>
              <span className={selectedDayMeta.chipClass}>
                <SelectedDayIcon className="h-3.5 w-3.5" />
                {selectedDayMeta.label}
              </span>
            </div>
            <h2 className="font-display mt-3 text-[22px] font-extrabold leading-tight text-el-ink sm:text-2xl">
              Ngày {selectedDay.toLocaleString('vi-VN')}
            </h2>
            <p className="mt-1 text-sm font-bold text-el-ink-soft">
              {selectedLevel.name} · {selectedLevel.title}
            </p>

            <div className="paper-inset mt-4 p-3">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-el-accent-strong">
                Bài học của ngày
              </p>
              <p className="font-display mt-1 text-lg font-extrabold leading-snug text-el-ink">
                {selectedLesson.title}
              </p>
              <p className="mt-1 text-xs font-semibold leading-snug text-el-ink-soft">
                {selectedLesson.objective}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="chip chip-accent">{selectedLesson.hsk}</span>
                <span className="chip">
                  <Clock className="h-3.5 w-3.5" />
                  {selectedLesson.minutes} phút
                </span>
                <span className="chip">
                  <Zap className="h-3.5 w-3.5" />
                  +{selectedLesson.xp} XP
                </span>
                {selectedLesson.tags.map((tag: string) => (
                  <span key={tag} className="chip">
                    {tag}
                  </span>
                ))}
              </div>
              {selectedLessonWord && (
                <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-dashed border-el-border pt-2.5">
                  <span className="font-cn text-base font-extrabold leading-none text-el-ink">
                    {selectedLessonWord.hanzi}
                  </span>
                  <span className="text-[11px] font-extrabold text-el-accent-strong">
                    {selectedLessonWord.pinyin}
                  </span>
                  <span className="text-[11px] font-semibold text-el-ink-soft">
                    {selectedLessonWord.meaning}
                  </span>
                </p>
              )}
            </div>

            <div className="mt-4">
              {selectedDay <= currentDay ? (
                <Button
                  asChild
                  className="btn-paper min-h-11 w-full text-sm sm:w-auto"
                >
                  <Link to={`/lesson/${selectedLesson.id}`}>
                    <Play className="h-4 w-4" />
                    Bắt đầu học
                  </Link>
                </Button>
              ) : (
                <div className="space-y-2">
                  <Button
                    type="button"
                    disabled
                    className="btn-paper min-h-11 w-full text-sm sm:w-auto"
                    aria-describedby="day-locked-note"
                  >
                    <Lock className="h-4 w-4" />
                    Bắt đầu học
                  </Button>
                  <p
                    id="day-locked-note"
                    className="flex items-start gap-1.5 text-xs font-bold text-el-ink-soft"
                  >
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-el-muted" />
                    Hoàn thành ngày trước để mở khoá — ngày này sẽ sẵn sàng khi
                    bạn tới nhé.
                  </p>
                </div>
              )}
            </div>
          </PaperCard>

          <PaperCard className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
                <BookOpen className="h-4 w-4 text-el-accent-2" />
                Bài học trong chặng
              </h2>
              <span className="chip">{selectedLevel.name}</span>
            </div>
            <ul className="space-y-2">
              {selectedLevel.lessonIds.map((lessonId: string) => {
                const item: Lesson = getLesson(lessonId);
                const done = progress.completedLessons.includes(lessonId);
                return (
                  <li key={lessonId}>
                    <Link
                      to={`/lesson/${lessonId}`}
                      className="focus-ring group flex items-center gap-3 rounded-[16px] border border-el-border bg-el-surface-inset p-2.5 transition-colors hover:border-el-border-strong hover:bg-el-surface-hover"
                    >
                      <KitImage
                        src={getBloomImage(item.cover)}
                        alt={`Ảnh minh hoạ bài ${item.title}`}
                        className="h-14 w-14 shrink-0 rounded-[12px] border border-el-border"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="font-display block truncate text-sm font-extrabold text-el-ink">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-bold text-el-ink-soft">
                          Ngày {item.day} · {item.minutes} phút · +{item.xp} XP
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          {done ? (
                            <span className="chip chip-success !min-h-5 !px-2 !text-[10px]">
                              <Check className="h-3 w-3" />
                              Đã xong
                            </span>
                          ) : (
                            <span className="chip !min-h-5 !px-2 !text-[10px]">
                              {item.hsk}
                            </span>
                          )}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-el-muted transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </PaperCard>
        </aside>
      </div>
    </div>
  );
};

export default RoadmapPage;
