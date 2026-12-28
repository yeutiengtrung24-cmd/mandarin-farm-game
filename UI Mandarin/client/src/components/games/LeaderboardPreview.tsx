import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crown, Flame, Star, Trophy } from 'lucide-react';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { getBloomImage } from '@client/src/data/assets';
import { LEADERBOARD_SEED } from '@client/src/data/gamification';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@client/src/lib/utils';

interface PreviewEntry {
  id: string;
  name: string;
  weeklyXp: number;
  streak: number;
  level: number;
  avatar: string;
  note: string;
  isCurrentUser: boolean;
}

const SEED_TOP_COUNT = 5;

export const LeaderboardPreview: React.FC = () => {
  const { progress, levelInfo } = useProgress();

  const entries = useMemo<PreviewEntry[]>(() => {
    const seedTop = LEADERBOARD_SEED.map((user) => ({
      id: user.id,
      name: user.name,
      weeklyXp: Math.round(user.xp * 0.35),
      streak: user.streak,
      level: user.level,
      avatar: user.avatar,
      note: user.note,
      isCurrentUser: false,
    }))
      .sort((a, b) => b.weeklyXp - a.weeklyXp)
      .slice(0, SEED_TOP_COUNT);

    const myWeeklyXp = progress.weeklyXp.reduce(
      (sum, value) => sum + value,
      0,
    );
    const me: PreviewEntry = {
      id: 'current-user',
      name: progress.name || 'Bạn',
      weeklyXp: myWeeklyXp,
      streak: progress.streak,
      level: levelInfo.level,
      avatar: 'hero-girl',
      note: `Cấp ${levelInfo.level} · HSK ${progress.hsk}`,
      isCurrentUser: true,
    };

    return [...seedTop, me].sort((a, b) => {
      if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
      if (a.isCurrentUser === b.isCurrentUser) return 0;
      return a.isCurrentUser ? 1 : -1;
    });
  }, [
    levelInfo.level,
    progress.hsk,
    progress.name,
    progress.streak,
    progress.weeklyXp,
  ]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display flex flex-wrap items-center gap-2 text-[22px] font-extrabold tracking-tight text-el-ink sm:text-[26px]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-el-border-strong bg-el-surface-inset">
              <Trophy className="h-4 w-4 text-[var(--yt-gold)]" aria-hidden="true" />
            </span>
            Bảng xếp hạng tuần
          </h2>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft">
            Top 5 người học chăm chỉ tuần này và vị trí của bạn — xếp theo XP tuần.
          </p>
        </div>
        <Link
          to="/leaderboard"
          className="focus-ring btn-soft-paper inline-flex min-h-10 w-fit shrink-0 items-center gap-1.5 px-3.5 text-sm"
        >
          Xem đầy đủ
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <PaperCard tape="gold" className="p-3.5 sm:p-4">
        <ol className="space-y-2" aria-label="Bảng xếp hạng tuần rút gọn">
          {entries.map((entry: PreviewEntry, index: number) => {
            const rank = index + 1;
            return (
              <li key={entry.id}>
                <div
                  className={cn(
                    'flex min-w-0 items-center gap-2.5 rounded-[16px] border-2 px-2.5 py-2.5 sm:gap-3',
                    entry.isCurrentUser
                      ? 'border-el-accent bg-el-accent-soft'
                      : 'border-el-border bg-el-surface-solid',
                  )}
                >
                  <span
                    className={cn(
                      'tnum grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold',
                      rank === 1
                        ? 'border-[var(--yt-gold)] bg-[color-mix(in_srgb,var(--yt-gold)_28%,var(--el-surface-solid))] text-el-ink'
                        : 'border-el-border-strong bg-el-surface-inset text-el-ink-soft',
                    )}
                  >
                    <span className="sr-only">Hạng {rank}</span>
                    {rank === 1 ? (
                      <Crown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      rank
                    )}
                  </span>
                  <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-el-border-strong bg-el-surface-inset">
                    <KitImage
                      src={getBloomImage(entry.avatar)}
                      alt={`Ảnh đại diện ${entry.name}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-extrabold text-el-ink">
                        {entry.name}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="chip chip-accent">Bạn</span>
                      )}
                    </span>
                    <span className="block truncate text-[11px] font-semibold text-el-muted">
                      {entry.note}
                    </span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1 text-[11px] font-bold text-el-ink-soft sm:flex">
                    <Flame
                      className="h-3.5 w-3.5 text-el-accent-strong"
                      aria-hidden="true"
                    />
                    <span className="tnum">{entry.streak}</span>
                  </span>
                  <span className="stamp shrink-0">
                    <Star
                      className="h-3.5 w-3.5 text-[var(--yt-gold)]"
                      aria-hidden="true"
                    />
                    <span className="tnum">{entry.weeklyXp} XP</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </PaperCard>
    </div>
  );
};

export default LeaderboardPreview;
