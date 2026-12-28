import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Crown,
  Flame,
  Gamepad2,
  Medal,
  Sparkles,
  Trophy,
} from 'lucide-react';

import { useProgress, type UserProgress } from '@client/src/state/ProgressContext';
import {
  LEADERBOARD_SEED,
  type LeaderboardUser,
} from '@client/src/data/gamification';
import { getBloomImage } from '@client/src/data/assets';
import PageHeader from '@client/src/components/bloom/PageHeader';
import PaperCard from '@client/src/components/bloom/PaperCard';
import KitImage from '@client/src/components/bloom/KitImage';
import { Button } from '@client/src/components/ui/button';
import { cn } from '@/lib/utils';

type RangeId = 'week' | 'month' | 'friends';

interface RangeOption {
  id: RangeId;
  label: string;
  hint: string;
}

interface RankedUser extends LeaderboardUser {
  rank: number;
  isMe: boolean;
}

interface PodiumStyle {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  chipClass: string;
  heightClass: string;
}

const RANGE_OPTIONS: RangeOption[] = [
  {
    id: 'week',
    label: 'Tuần này',
    hint: 'XP cộng dồn trong 7 ngày gần nhất',
  },
  {
    id: 'month',
    label: 'Tháng này',
    hint: 'XP cộng dồn trong 30 ngày gần nhất',
  },
  {
    id: 'friends',
    label: 'Bạn bè',
    hint: 'Nhóm bạn thân cùng học với bạn',
  },
];

const WEEK_FACTOR = 0.35;
const MONTH_FACTOR = 0.85;
const FRIEND_COUNT = 5;
const MY_USER_ID = 'me';

const PODIUM_STYLES: Record<number, PodiumStyle> = {
  1: {
    icon: Crown,
    label: 'Quán quân',
    chipClass: 'chip-accent',
    heightClass: 'min-h-[186px] sm:min-h-[246px]',
  },
  2: {
    icon: Medal,
    label: 'Á quân',
    chipClass: 'chip-violet',
    heightClass: 'min-h-[166px] sm:min-h-[216px]',
  },
  3: {
    icon: Award,
    label: 'Hạng ba',
    chipClass: 'chip-success',
    heightClass: 'min-h-[152px] sm:min-h-[198px]',
  },
};

function formatXp(value: number): string {
  return value.toLocaleString('vi-VN');
}

function buildRankedUsers(
  range: RangeId,
  userProgress: UserProgress,
  level: number,
  weeklySum: number,
): RankedUser[] {
  const baseSeed: LeaderboardUser[] =
    range === 'friends'
      ? LEADERBOARD_SEED.slice(0, FRIEND_COUNT)
      : LEADERBOARD_SEED;
  const factor: number =
    range === 'week' ? WEEK_FACTOR : range === 'month' ? MONTH_FACTOR : 1;
  const others: LeaderboardUser[] = baseSeed.map(
    (seedUser: LeaderboardUser): LeaderboardUser => ({
      ...seedUser,
      xp: Math.round(seedUser.xp * factor),
    }),
  );
  const myXp: number = range === 'week' ? weeklySum : userProgress.xp;
  const me: LeaderboardUser = {
    id: MY_USER_ID,
    name: userProgress.name || 'Bạn',
    xp: myXp,
    streak: userProgress.streak,
    level,
    avatar: 'hero-girl',
    note: `Cấp ${level} · HSK ${userProgress.hsk}`,
  };
  const sorted: LeaderboardUser[] = [...others, me].sort(
    (a: LeaderboardUser, b: LeaderboardUser) => b.xp - a.xp,
  );
  return sorted.map(
    (user: LeaderboardUser, index: number): RankedUser => ({
      ...user,
      rank: index + 1,
      isMe: user.id === MY_USER_ID,
    }),
  );
}

const LeaderboardPage: React.FC = () => {
  const { progress, levelInfo } = useProgress();
  const [range, setRange] = useState<RangeId>('week');

  const weeklySum: number = useMemo<number>(
    () =>
      progress.weeklyXp.reduce(
        (total: number, value: number) => total + value,
        0,
      ),
    [progress.weeklyXp],
  );

  const ranked: RankedUser[] = useMemo<RankedUser[]>(
    () => buildRankedUsers(range, progress, levelInfo.level, weeklySum),
    [range, progress, levelInfo.level, weeklySum],
  );

  const meEntry: RankedUser | undefined = ranked.find(
    (item: RankedUser) => item.isMe,
  );
  const myRank: number = meEntry?.rank ?? ranked.length;
  const myXp: number = meEntry?.xp ?? 0;
  const aboveEntry: RankedUser | undefined =
    myRank > 1 ? ranked[myRank - 2] : undefined;
  const xpGap: number =
    meEntry && aboveEntry ? Math.max(0, aboveEntry.xp - meEntry.xp) : 0;
  const activeRange: RangeOption =
    RANGE_OPTIONS.find((option: RangeOption) => option.id === range) ??
    RANGE_OPTIONS[0];
  const podiumEntries: Array<RankedUser | undefined> = [
    ranked[1],
    ranked[0],
    ranked[2],
  ];

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Cộng đồng"
        title="Bảng xếp hạng tuần này"
        description="Những người bạn cùng học chăm chỉ và vị trí của bạn trên bảng. Mỗi bài học, chuỗi ngày và trò chơi nhỏ đều cộng thêm XP."
        actions={
          <>
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper min-h-11 text-sm"
            >
              <Link to="/badges">
                <Award className="h-4 w-4" />
                Huy hiệu của tôi
              </Link>
            </Button>
            <Button asChild className="btn-paper min-h-11 text-sm">
              <Link to="/dashboard">
                <Sparkles className="h-4 w-4" />
                Tổng quan hôm nay
              </Link>
            </Button>
          </>
        }
      />

      <div
        role="group"
        aria-label="Khoảng thời gian xếp hạng"
        className="mb-5 flex flex-wrap gap-1.5 rounded-full border-2 border-el-border bg-el-surface-inset p-1.5"
      >
        {RANGE_OPTIONS.map((option: RangeOption) => {
          const active: boolean = option.id === range;
          return (
            <Button
              key={option.id}
              type="button"
              variant={active ? 'default' : 'ghost'}
              size="sm"
              aria-pressed={active}
              onClick={() => setRange(option.id)}
              className={cn(
                'min-h-10 rounded-full px-4 font-display text-sm font-extrabold',
                active
                  ? 'btn-paper'
                  : 'text-el-ink-soft hover:bg-el-surface-hover hover:text-el-ink',
              )}
            >
              {option.label}
            </Button>
          );
        })}
      </div>

      {ranked.length >= 3 && (
        <PaperCard
          tape="coral"
          className="paper-wash-accent mb-5 p-3 sm:mb-6 sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-el-surface-solid text-el-accent-strong shadow-sm">
                <Trophy className="h-5 w-5" />
              </span>
              <h2 className="font-display text-lg font-extrabold text-el-ink sm:text-xl">
                Bảng vàng · {activeRange.label}
              </h2>
            </div>
            <span className="chip chip-accent">
              <CalendarDays className="h-3.5 w-3.5" />
              Bảng xếp hạng tuần
            </span>
          </div>
          <p className="mb-4 text-xs font-semibold text-el-ink-soft sm:text-sm">
            {activeRange.hint}. Xếp hạng dựa trên XP tích luỹ trên thiết bị này.
          </p>
          <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {podiumEntries.map((user: RankedUser | undefined) => {
              if (!user) return null;
              const style: PodiumStyle =
                PODIUM_STYLES[user.rank] ?? PODIUM_STYLES[3];
              const Icon = style.icon;
              return (
                <div
                  key={user.id}
                  className={cn(
                    'paper-card flex flex-col items-center justify-end gap-1 p-2 text-center sm:gap-1.5 sm:p-3',
                    style.heightClass,
                    user.isMe && 'outline-2 outline-offset-2 outline-el-accent',
                  )}
                >
                  <span className={cn('chip', style.chipClass)}>
                    <Icon className="h-3.5 w-3.5" />
                    #{user.rank}
                  </span>
                  <KitImage
                    src={getBloomImage(user.avatar)}
                    alt={`Ảnh đại diện ${user.name}`}
                    width={64}
                    height={64}
                    sizes="64px"
                    className="mt-1 h-12 w-12 rounded-full border-2 border-el-border-strong sm:h-16 sm:w-16"
                  />
                  <p className="w-full truncate font-display text-[11px] font-extrabold leading-tight text-el-ink sm:text-sm">
                    {user.name}
                  </p>
                  {user.isMe && <span className="chip chip-accent">Bạn</span>}
                  <p className="tnum text-[11px] font-extrabold text-el-accent-strong sm:text-xs">
                    {formatXp(user.xp)} XP
                  </p>
                  <p className="tnum inline-flex items-center gap-1 text-[11px] font-bold text-el-muted sm:text-xs">
                    <Flame className="h-3 w-3" />
                    {user.streak} ngày
                  </p>
                  <span className="sr-only">{style.label}</span>
                </div>
              );
            })}
          </div>
        </PaperCard>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <PaperCard tape="violet" className="p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-el-ink">
              Thứ hạng đầy đủ
            </h2>
            <span className="chip chip-violet">
              {ranked.length} người học · {activeRange.label}
            </span>
          </div>
          <ol className="space-y-1.5">
            {ranked.map((user: RankedUser) => (
              <li key={user.id}>
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-2xl border px-2 py-2.5 transition-colors sm:gap-3 sm:px-3',
                    user.isMe
                      ? 'border-el-accent bg-el-accent-soft'
                      : 'border-transparent hover:bg-el-surface-hover',
                  )}
                >
                  <span
                    className={cn(
                      'tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-extrabold sm:h-8 sm:w-8 sm:text-sm',
                      user.rank <= 3
                        ? 'bg-el-accent-soft text-el-accent-strong'
                        : 'text-el-muted',
                      user.isMe &&
                        'bg-el-accent-strong text-el-accent-ink',
                    )}
                  >
                    {user.rank}
                  </span>
                  <KitImage
                    src={getBloomImage(user.avatar)}
                    alt={`Ảnh đại diện ${user.name}`}
                    width={40}
                    height={40}
                    sizes="40px"
                    className="h-9 w-9 shrink-0 rounded-full border-2 border-el-border-strong sm:h-10 sm:w-10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate font-display text-sm font-extrabold text-el-ink">
                        {user.name}
                      </span>
                      {user.isMe && (
                        <span className="chip chip-accent">Bạn</span>
                      )}
                    </div>
                    <p className="mt-0.5 break-words text-xs font-semibold text-el-muted">
                      {user.note}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="chip chip-accent tnum">
                        <Flame className="h-3.5 w-3.5" />
                        {user.streak} ngày
                      </span>
                      <span className="chip chip-violet tnum">
                        Cấp {user.level}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="tnum block font-display text-base font-extrabold text-el-accent-strong">
                      {formatXp(user.xp)}
                    </span>
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-el-muted">
                      XP
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </PaperCard>

        <div className="space-y-5">
          <PaperCard tape="gold" className="paper-wash-accent p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-el-surface-solid text-el-accent-strong shadow-sm">
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-accent-strong">
                  Hạng của bạn
                </p>
                <p className="tnum font-display text-2xl font-extrabold leading-none text-el-ink">
                  #{myRank}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm font-semibold text-el-ink-soft">
              {progress.name || 'Bạn'} ·{' '}
              <span className="tnum font-extrabold text-el-ink">
                {formatXp(myXp)} XP
              </span>{' '}
              · {activeRange.label}
            </p>
            <div className="paper-inset mt-3 p-3 text-sm font-semibold text-el-ink">
              {aboveEntry ? (
                <>
                  Còn{' '}
                  <span className="tnum font-extrabold text-el-accent-strong">
                    {formatXp(xpGap)} XP
                  </span>{' '}
                  nữa để vượt{' '}
                  <span className="font-extrabold">{aboveEntry.name}</span> và
                  lên hạng #{myRank - 1}.
                </>
              ) : (
                <>Bạn đang đứng đầu bảng — giữ vững phong độ mỗi ngày nhé!</>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild className="btn-paper min-h-11 text-sm">
                <Link to="/lesson/greetings">
                  Tiếp tục học
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="btn-soft-paper min-h-11 text-sm"
              >
                <Link to="/dashboard">Về tổng quan</Link>
              </Button>
            </div>
          </PaperCard>

          <PaperCard variant="soft" className="p-4 sm:p-5">
            <h2 className="font-display text-base font-extrabold text-el-ink sm:text-lg">
              Cách leo hạng
            </h2>
            <ul className="mt-3 space-y-3">
              <li className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-el-accent-soft text-el-accent-strong">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-el-ink">
                    Hoàn thành bài học
                  </p>
                  <p className="text-xs font-semibold text-el-ink-soft">
                    Mỗi bài học xong cộng thêm XP vào bảng tuần.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-el-accent-soft text-el-accent-strong">
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-el-ink">
                    Giữ chuỗi ngày
                  </p>
                  <p className="text-xs font-semibold text-el-ink-soft">
                    Học mỗi ngày một chút để chuỗi ngày không đứt.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-el-accent-soft text-el-accent-strong">
                  <Gamepad2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-extrabold text-el-ink">
                    Chơi trò chơi
                  </p>
                  <p className="text-xs font-semibold text-el-ink-soft">
                    Các trò chơi nhỏ cũng cộng XP nhanh chỉ trong vài phút.
                  </p>
                </div>
              </li>
            </ul>
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper mt-4 min-h-10 w-full text-sm"
            >
              <Link to="/games">
                Chơi một ván
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </PaperCard>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
