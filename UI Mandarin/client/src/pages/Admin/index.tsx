import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Database,
  Download,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  MessagesSquare,
  PenLine,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  useProgress,
  type BadgeStatus,
  type GoalId,
} from '@client/src/state/ProgressContext';
import { BADGES } from '@client/src/data/gamification';
import {
  LESSONS,
  LEVELS,
  TOTAL_DAYS,
  type Lesson,
  type LevelInfo as CurriculumLevel,
} from '@client/src/data/lessons';
import { DIALOGUES } from '@client/src/data/dialogues';
import { READING_PASSAGES } from '@client/src/data/reading';
import { WRITING_CHARACTERS } from '@client/src/data/writing';
import PageHeader from '@client/src/components/bloom/PageHeader';
import PaperCard from '@client/src/components/bloom/PaperCard';
import ProgressBar from '@client/src/components/bloom/ProgressBar';
import {
  BloomDialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/bloom/BloomDialog';
import { Dialog } from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { Switch } from '@client/src/components/ui/switch';
import { cn } from '@/lib/utils';

type StatTone = 'accent' | 'violet' | 'gold' | 'success';

interface StatBar {
  value: number;
  max: number;
}

interface StatCardData {
  id: string;
  label: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: StatTone;
  bar?: StatBar;
}

const GOAL_LABELS: Record<GoalId, string> = {
  casual: 'Nhẹ nhàng',
  regular: 'Đều đặn',
  intense: 'Tập trung',
};

const TONE_TAB: Record<StatTone, string> = {
  accent: 'bg-el-accent',
  violet: 'bg-el-accent-2',
  gold: 'bg-[var(--yt-gold)]',
  success: 'bg-status-success',
};

function formatNumber(value: number): string {
  return value.toLocaleString('vi-VN');
}

const StatCard: React.FC<{ stat: StatCardData }> = ({ stat }) => {
  const Icon = stat.icon;
  return (
    <PaperCard
      variant="soft"
      className="relative overflow-hidden p-3.5 pl-4 sm:p-4 sm:pl-5"
    >
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-1.5', TONE_TAB[stat.tone])}
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-el-muted">
          {stat.label}
        </p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-el-border bg-el-surface-inset text-el-ink-soft">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="tnum mt-1.5 font-display text-2xl font-extrabold leading-tight text-el-ink">
        {stat.value}
      </p>
      {stat.bar && (
        <ProgressBar
          value={stat.bar.value}
          max={stat.bar.max}
          tone="accent"
          className="mt-2"
          label={`Tiến độ ${stat.label}`}
        />
      )}
      <p className="mt-1.5 text-xs font-semibold text-el-ink-soft">{stat.hint}</p>
    </PaperCard>
  );
};

const AdminPage: React.FC = () => {
  const {
    progress,
    levelInfo,
    themeDef,
    badgeStatuses,
    setPremium,
    resetProgress,
    exportProgress,
  } = useProgress();
  const [resetOpen, setResetOpen] = useState<boolean>(false);

  const completedSet: Set<string> = useMemo<Set<string>>(
    () => new Set(progress.completedLessons),
    [progress.completedLessons],
  );

  const earnedBadges: number = badgeStatuses.filter(
    (item: BadgeStatus) => item.earned,
  ).length;

  const handleExport = (): void => {
    const payload: string = exportProgress();
    const blob: Blob = new Blob([payload], { type: 'application/json' });
    const url: string = URL.createObjectURL(blob);
    const anchor: HTMLAnchorElement = document.createElement('a');
    anchor.href = url;
    anchor.download = `yeu-tieng-trung-progress-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success('Đã xuất dữ liệu học về máy.');
  };

  const handlePremiumChange = (checked: boolean): void => {
    setPremium(checked);
    if (checked) {
      toast.success('Đã bật gói Plus trên thiết bị này.');
    } else {
      toast('Đã tắt gói Plus trên thiết bị này.');
    }
  };

  const handleResetConfirm = (): void => {
    resetProgress();
    setResetOpen(false);
  };

  const levelSpan: number = Math.max(1, levelInfo.nextMin - levelInfo.currentMin);
  const levelValue: number = progress.xp - levelInfo.currentMin;

  const stats: StatCardData[] = [
    {
      id: 'xp',
      label: 'Tổng XP',
      value: formatNumber(progress.xp),
      hint: `Mục tiêu mỗi ngày: ${formatNumber(progress.dailyGoalXp)} XP`,
      icon: Sparkles,
      tone: 'gold',
    },
    {
      id: 'level',
      label: 'Cấp độ hiện tại',
      value: `Cấp ${levelInfo.level}`,
      hint: `Còn ${formatNumber(levelInfo.remaining)} XP để lên cấp ${
        levelInfo.level + 1
      }`,
      icon: GraduationCap,
      tone: 'accent',
      bar: { value: levelValue, max: levelSpan },
    },
    {
      id: 'streak',
      label: 'Chuỗi ngày',
      value: `${progress.streak} ngày`,
      hint: 'Chuỗi học liên tiếp trên thiết bị này',
      icon: Flame,
      tone: 'gold',
    },
    {
      id: 'day',
      label: 'Ngày đang học',
      value: `${formatNumber(progress.currentDay)} / ${formatNumber(
        TOTAL_DAYS,
      )}`,
      hint: 'Lộ trình 3 năm · 1.095 ngày',
      icon: CalendarDays,
      tone: 'violet',
    },
    {
      id: 'lessons',
      label: 'Bài đã hoàn thành',
      value: `${progress.completedLessons.length} / ${LESSONS.length}`,
      hint: 'Bài học trong chương trình',
      icon: BookOpen,
      tone: 'success',
    },
    {
      id: 'words',
      label: 'Từ đã lưu',
      value: formatNumber(progress.savedWords.length),
      hint: 'Từ vựng trong sổ tay cá nhân',
      icon: Bookmark,
      tone: 'accent',
    },
    {
      id: 'dialogues',
      label: 'Hội thoại đã xong',
      value: `${progress.completedDialogues.length} / ${DIALOGUES.length}`,
      hint: 'Tình huống hội thoại nhập vai',
      icon: MessagesSquare,
      tone: 'violet',
    },
    {
      id: 'readings',
      label: 'Bài đọc đã xong',
      value: `${progress.completedReadings.length} / ${
        READING_PASSAGES.length
      }`,
      hint: 'Bài đọc hiểu ngắn',
      icon: FileText,
      tone: 'success',
    },
    {
      id: 'writing',
      label: 'Chữ đã luyện',
      value: `${progress.completedWriting.length} / ${WRITING_CHARACTERS.length}`,
      hint: 'Chữ Hán đã luyện viết',
      icon: PenLine,
      tone: 'gold',
    },
    {
      id: 'badges',
      label: 'Huy hiệu đã mở',
      value: `${earnedBadges} / ${BADGES.length}`,
      hint: 'Huy hiệu trong phòng trưng bày',
      icon: Award,
      tone: 'accent',
    },
  ];

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Quản trị"
        title="Bảng điều khiển lớp học"
        description="Theo dõi tiến độ học và quản lý dữ liệu học được lưu trên chính thiết bị này. Mọi thay đổi ở đây chỉ ảnh hưởng tới trình duyệt bạn đang dùng."
        actions={
          <>
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper min-h-11 text-sm"
            >
              <Link to="/dashboard">
                <Layers className="h-4 w-4" />
                Tổng quan học tập
              </Link>
            </Button>
            <Button
              type="button"
              className="btn-paper min-h-11 text-sm"
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Xuất dữ liệu học
            </Button>
          </>
        }
      />

      <div className="space-y-5">
        <div
          className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          data-ai-section-type="card-stat"
        >
          {stats.map((stat: StatCardData) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <PaperCard tape="gold" className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold text-el-ink sm:text-xl">
                  Chương trình học
                </h2>
                <p className="mt-1 text-xs font-semibold text-el-ink-soft">
                  {LEVELS.length} chặng · {formatNumber(TOTAL_DAYS)} ngày · HSK
                  1–6
                </p>
              </div>
              <span className="chip chip-violet tnum">
                <Layers className="h-3.5 w-3.5" />
                {progress.completedLessons.length} / {LESSONS.length} bài
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {LEVELS.map((level: CurriculumLevel) => {
                const levelLessons: Lesson[] = LESSONS.filter(
                  (lesson: Lesson) => lesson.levelId === level.id,
                );
                const doneCount: number = levelLessons.filter((lesson: Lesson) =>
                  completedSet.has(lesson.id),
                ).length;
                const allDone: boolean =
                  levelLessons.length > 0 && doneCount === levelLessons.length;
                return (
                  <div key={level.id} className="paper-inset p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-el-border bg-el-surface-solid font-display text-sm font-extrabold text-el-accent-strong">
                        {level.index}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="font-display text-sm font-extrabold text-el-ink sm:text-base">
                            {level.name} · {level.title}
                          </h3>
                          <span className="chip tnum">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Ngày {formatNumber(level.startDay)}–
                            {formatNumber(level.endDay)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-el-ink-soft">
                          {level.subtitle}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'chip tnum',
                          allDone
                            ? 'chip-success'
                            : doneCount > 0
                              ? 'chip-accent'
                              : '',
                        )}
                      >
                        {doneCount} / {levelLessons.length} bài
                      </span>
                    </div>
                    <ProgressBar
                      value={doneCount}
                      max={Math.max(1, levelLessons.length)}
                      tone={allDone ? 'success' : 'accent'}
                      className="mt-3"
                      label={`Tiến độ ${level.name}`}
                    />
                    <ul className="mt-3 space-y-1.5">
                      {levelLessons.map((lesson: Lesson) => {
                        const done: boolean = completedSet.has(lesson.id);
                        return (
                          <li key={lesson.id}>
                            <Link
                              to={`/lesson/${lesson.id}`}
                              className="focus-ring flex items-center gap-2 rounded-xl border border-el-border bg-el-surface-solid px-2.5 py-2 transition-colors hover:bg-el-surface-hover sm:gap-3 sm:px-3"
                            >
                              <span className="chip chip-violet tnum shrink-0">
                                Ngày {lesson.day}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-display text-sm font-extrabold text-el-ink">
                                  {lesson.title}
                                </span>
                                <span className="block text-[11px] font-semibold text-el-muted">
                                  {lesson.hsk} · {lesson.minutes} phút
                                </span>
                              </span>
                              {done ? (
                                <span className="chip chip-success shrink-0">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Đã xong
                                </span>
                              ) : (
                                <span className="chip shrink-0">
                                  <Circle className="h-3.5 w-3.5" />
                                  Chưa học
                                </span>
                              )}
                              <ChevronRight className="hidden h-4 w-4 shrink-0 text-el-muted sm:block" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </PaperCard>

          <div className="space-y-5">
            <PaperCard tape="coral" className="p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-el-accent-soft text-el-accent-strong">
                  <Database className="h-4 w-4" />
                </span>
                <h2 className="font-display text-lg font-extrabold text-el-ink">
                  Quản lý dữ liệu cục bộ
                </h2>
              </div>
              <p className="mt-2 text-xs font-semibold text-el-ink-soft">
                Tiến độ được lưu trong trình duyệt trên chính thiết bị này. Bạn
                có thể xuất ra file hoặc đặt lại về ngày đầu tiên.
              </p>

              <div className="paper-inset mt-4 flex items-start justify-between gap-3 p-3">
                <div className="min-w-0">
                  <label
                    htmlFor="admin-plus-switch"
                    className="flex items-center gap-1.5 font-display text-sm font-extrabold text-el-ink"
                  >
                    <Sparkles className="h-4 w-4 text-el-accent-strong" />
                    Gói Plus
                  </label>
                  <p className="mt-1 text-xs font-semibold text-el-ink-soft">
                    Bật để mở khoá toàn bộ nội dung Plus trên thiết bị này.
                    Trạng thái được lưu cùng tiến độ học.
                  </p>
                </div>
                <Switch
                  id="admin-plus-switch"
                  checked={progress.premium}
                  onCheckedChange={handlePremiumChange}
                  aria-label="Bật gói Plus"
                  className="mt-0.5"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="chip chip-violet">
                  Theme: {themeDef.name}
                </span>
                <span className="chip">
                  Onboarding: {progress.onboardingDone ? 'Đã xong' : 'Chưa xong'}
                </span>
                <span className="chip">
                  Giảm chuyển động: {progress.reduceMotion ? 'Bật' : 'Tắt'}
                </span>
                <span className="chip chip-accent">
                  Gói Plus: {progress.premium ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="btn-paper min-h-11 text-sm"
                  onClick={handleExport}
                >
                  <Download className="h-4 w-4" />
                  Xuất dữ liệu học
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="btn-soft-paper min-h-11 text-sm"
                  onClick={() => setResetOpen(true)}
                >
                  <RotateCcw className="h-4 w-4" />
                  Đặt lại tiến độ
                </Button>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-el-muted">
                File xuất ra có dạng JSON, bạn có thể cất giữ để mang tiến độ
                sang thiết bị khác.
              </p>
            </PaperCard>

            <PaperCard variant="soft" className="p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-el-surface-inset text-el-ink-soft">
                  <User className="h-4 w-4" />
                </span>
                <h2 className="font-display text-lg font-extrabold text-el-ink">
                  Tài khoản
                </h2>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2.5 text-sm">
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    Tên
                  </dt>
                  <dd className="truncate font-display font-extrabold text-el-ink">
                    {progress.name || 'Bạn'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    HSK mục tiêu
                  </dt>
                  <dd className="font-display font-extrabold text-el-ink">
                    HSK {progress.hsk}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    Mục tiêu học
                  </dt>
                  <dd className="font-display font-extrabold text-el-ink">
                    {GOAL_LABELS[progress.goal]}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    XP mỗi ngày
                  </dt>
                  <dd className="tnum font-display font-extrabold text-el-ink">
                    {formatNumber(progress.dailyGoalXp)} XP
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    Không gian giấy
                  </dt>
                  <dd className="truncate font-display font-extrabold text-el-ink">
                    {themeDef.name}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-el-muted">
                    Gói hiện tại
                  </dt>
                  <dd className="font-display font-extrabold text-el-ink">
                    {progress.premium ? 'Plus' : 'Miễn phí'}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] font-semibold text-el-muted">
                Thông tin chỉ đọc trên trang quản trị. Không có máy chủ nào
                được gọi — mọi dữ liệu nằm trên thiết bị này.
              </p>
            </PaperCard>
          </div>
        </div>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <BloomDialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-extrabold text-el-ink">
              Đặt lại tiến độ học?
            </DialogTitle>
            <DialogDescription className="text-sm font-semibold text-el-ink-soft">
              Toàn bộ tiến độ trên thiết bị này sẽ quay về ngày đầu tiên. Thao
              tác này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <ul className="paper-inset space-y-1.5 p-3 text-sm font-semibold text-el-ink-soft">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-el-accent-strong" />
              XP, cấp độ và chuỗi ngày quay về 0.
            </li>
            <li className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-el-accent-strong" />
              Bài học, hội thoại, bài đọc và chữ đã luyện về trống.
            </li>
            <li className="flex items-start gap-2">
              <Bookmark className="mt-0.5 h-4 w-4 shrink-0 text-el-accent-strong" />
              Từ đã lưu và huy hiệu đã mở về trống.
            </li>
          </ul>
          <DialogFooter className="mt-1">
            <Button
              type="button"
              variant="outline"
              className="btn-soft-paper min-h-11 text-sm"
              onClick={() => setResetOpen(false)}
            >
              Giữ lại
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11 rounded-full font-display text-sm font-bold"
              onClick={handleResetConfirm}
            >
              <RotateCcw className="h-4 w-4" />
              Đặt lại
            </Button>
          </DialogFooter>
        </BloomDialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPage;
