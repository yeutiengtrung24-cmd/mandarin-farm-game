import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bookmark,
  Check,
  Crown,
  Flame,
  ListChecks,
  Lock,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import {
  BADGES,
  BADGE_TIER_META,
  type BadgeTier,
} from '@client/src/data/gamification';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

type TierFilter = BadgeTier | 'all';

const TIER_ORDER: BadgeTier[] = ['bronze', 'silver', 'gold', 'diamond'];

const UNLOCK_TIPS = [
  {
    icon: Flame,
    title: 'Học đều giữ chuỗi',
    body: 'Mỗi ngày một bài ngắn để giữ chuỗi 7 ngày và 30 ngày liên tiếp.',
  },
  {
    icon: Bookmark,
    title: 'Lưu từ khi gặp từ mới',
    body: 'Bấm lưu vào sổ tay mỗi lần gặp từ hay — 20 từ đầu tiên đã có huy hiệu.',
  },
  {
    icon: ListChecks,
    title: 'Hoàn thành quiz, hội thoại, luyện viết',
    body: 'Đi hết các phần luyện tập trong bài để chạm bậc vàng và kim cương.',
  },
];

const BadgesPage: React.FC = () => {
  const { progress, levelInfo, badgeStatuses, openPaywall } = useProgress();
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');

  const earnedCount = badgeStatuses.filter((status) => status.earned).length;

  const tierStats = useMemo(
    () =>
      TIER_ORDER.map((tier) => {
        const items = badgeStatuses.filter(
          (status) => status.badge.tier === tier,
        );
        return {
          tier,
          total: items.length,
          earned: items.filter((status) => status.earned).length,
        };
      }),
    [badgeStatuses],
  );

  const filteredStatuses = useMemo(
    () =>
      tierFilter === 'all'
        ? badgeStatuses
        : badgeStatuses.filter((status) => status.badge.tier === tierFilter),
    [badgeStatuses, tierFilter],
  );

  const filterButtonClass = (active: boolean): string =>
    cn(
      'focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-extrabold transition-colors',
      active
        ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink shadow-[0_3px_0_var(--el-border)]'
        : 'border-el-border bg-el-surface-solid text-el-ink-soft hover:bg-el-surface-hover hover:text-el-ink',
    );

  return (
    <div className="rise mx-auto w-full max-w-[1280px] min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Phòng trưng bày"
        title="Huy hiệu của bạn"
        description="Mỗi huy hiệu là một dấu tem nhỏ ghi lại những ngày bạn chăm chỉ. Huy hiệu tự động mở khoá khi bạn đạt mốc, không cần bấm nhận."
        actions={
          <>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="btn-soft-paper min-h-10 text-xs"
            >
              <Link to="/leaderboard">
                <Trophy className="h-4 w-4" />
                Bảng xếp hạng
              </Link>
            </Button>
            {progress.premium ? (
              <span className="chip chip-accent">
                <Crown className="h-3.5 w-3.5" />
                Đang dùng Plus
              </span>
            ) : (
              <Button
                type="button"
                size="sm"
                className="btn-paper min-h-10 text-xs"
                onClick={openPaywall}
              >
                <Crown className="h-4 w-4" />
                Mở khoá Plus
              </Button>
            )}
          </>
        }
      />

      <PaperCard
        tape="coral"
        className="paper-wash-accent mb-6 overflow-hidden p-5 sm:p-6"
      >
        <div className="relative grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="relative mx-auto w-[150px] shrink-0 sm:w-[180px] lg:mx-0">
            <div className="rotate-[-2deg] overflow-hidden rounded-[24px] border-2 border-el-border-strong bg-el-surface-solid p-2 shadow-[0_6px_0_var(--el-border)]">
              <KitImage
                src={getBloomImage('mascot-5')}
                alt="Mầm Mây vui mừng khi mở khoá huy hiệu"
                className="aspect-square w-full rounded-[16px]"
              />
            </div>
            <span className="stamp absolute -right-3 -top-3 rotate-6">
              <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
              {earnedCount} huy hiệu
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip chip-accent">
                <Award className="h-3.5 w-3.5" />
                Bộ sưu tập huy hiệu
              </span>
              <span className="chip">
                <Sparkles className="h-3.5 w-3.5" />
                Tự động mở khoá khi học
              </span>
            </div>

            <h2 className="font-display mt-2 text-2xl font-extrabold leading-tight text-el-ink sm:text-[28px]">
              Đã mở khoá {earnedCount} / {BADGES.length} huy hiệu
            </h2>
            <ProgressBar
              className="mt-3"
              value={earnedCount}
              max={BADGES.length}
              tone="gold"
              label="Tiến độ bộ sưu tập huy hiệu"
            />

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 text-[var(--yt-gold)]" aria-hidden="true" />
                <span className="font-display tnum text-lg font-extrabold text-el-ink">
                  {progress.xp.toLocaleString('vi-VN')}
                </span>
                <span className="text-xs font-bold text-el-muted">XP tích luỹ</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles
                  className="h-4 w-4 text-el-accent-2"
                  aria-hidden="true"
                />
                <span className="font-display tnum text-lg font-extrabold text-el-ink">
                  Cấp {levelInfo.level}
                </span>
                <span className="text-xs font-bold text-el-muted">hiện tại</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Flame
                  className="h-4 w-4 text-el-accent-strong"
                  aria-hidden="true"
                />
                <span className="font-display tnum text-lg font-extrabold text-el-ink">
                  {progress.streak}
                </span>
                <span className="text-xs font-bold text-el-muted">
                  ngày liên tiếp
                </span>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                Theo bậc huy hiệu
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tierStats.map(({ tier, earned, total }) => {
                  const meta = BADGE_TIER_META[tier];
                  return (
                    <div
                      key={tier}
                      className="rounded-[14px] border border-el-border p-2.5"
                      style={{ backgroundColor: meta.soft }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-extrabold text-el-ink">
                          {meta.label}
                        </span>
                      </div>
                      <p className="font-display tnum mt-1 text-xl font-extrabold leading-none text-el-ink">
                        {earned}
                        <span className="text-sm font-bold text-el-muted">
                          {' '}
                          / {total}
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </PaperCard>

      <div
        role="group"
        aria-label="Lọc huy hiệu theo bậc"
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          aria-pressed={tierFilter === 'all'}
          onClick={() => setTierFilter('all')}
          className={filterButtonClass(tierFilter === 'all')}
        >
          Tất cả
          <span className="tnum opacity-80">{badgeStatuses.length}</span>
        </button>
        {tierStats.map(({ tier, earned, total }) => {
          const meta = BADGE_TIER_META[tier];
          const active = tierFilter === tier;
          return (
            <button
              key={tier}
              type="button"
              aria-pressed={active}
              onClick={() => setTierFilter(tier)}
              className={filterButtonClass(active)}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.label}
              <span className="tnum opacity-80">
                {earned}/{total}
              </span>
            </button>
          );
        })}
      </div>

      {filteredStatuses.length === 0 ? (
        <PaperCard variant="soft" className="p-6 text-center">
          <p className="text-sm font-extrabold text-el-ink">
            Chưa có huy hiệu nào ở bậc này.
          </p>
          <p className="mt-1 text-xs font-medium text-el-ink-soft">
            Chọn “Tất cả” để xem toàn bộ bộ sưu tập của bạn.
          </p>
        </PaperCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredStatuses.map((status) => {
            const meta = BADGE_TIER_META[status.badge.tier];
            return (
              <PaperCard
                key={status.badge.id}
                variant={status.earned ? 'solid' : 'soft'}
                className={cn(
                  'hover-lift flex h-full flex-col p-4',
                  status.earned && 'paper-wash-accent',
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[18px] border-2 border-el-border-strong bg-el-surface-inset">
                    <KitImage
                      src={getBloomImage(status.badge.icon)}
                      alt={`Huy hiệu ${status.badge.name}`}
                      className={cn(
                        'h-full w-full',
                        !status.earned && 'opacity-60 grayscale-[35%]',
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="chip !min-h-6 !px-2 !text-[10px]"
                        style={{
                          backgroundColor: meta.soft,
                          borderColor: meta.color,
                          color: 'var(--el-ink)',
                        }}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        {meta.label}
                      </span>
                      {status.earned ? (
                        <span className="chip chip-success !min-h-6 !px-2 !text-[10px]">
                          <Check className="h-3 w-3" />
                          Đã mở khoá
                        </span>
                      ) : (
                        <span className="chip !min-h-6 !px-2 !text-[10px]">
                          <Lock className="h-3 w-3" />
                          Còn {status.remaining} {status.badge.unit}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-2 text-lg font-extrabold leading-tight text-el-ink">
                      {status.badge.name}
                    </h3>
                  </div>
                </div>

                <p className="mt-2 text-xs font-medium leading-relaxed text-el-ink-soft">
                  {status.badge.description}
                </p>

                <div className="mt-auto pt-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-extrabold">
                    <span className="text-el-muted">Tiến độ</span>
                    <span className="tnum text-el-ink">
                      {status.value.toLocaleString('vi-VN')} /{' '}
                      {status.badge.target.toLocaleString('vi-VN')}{' '}
                      {status.badge.unit}
                    </span>
                  </div>
                  <ProgressBar
                    value={status.value}
                    max={status.badge.target}
                    tone={status.earned ? 'success' : 'gold'}
                    label={`Tiến độ huy hiệu ${status.badge.name}`}
                  />
                </div>
              </PaperCard>
            );
          })}
        </div>
      )}

      <PaperCard tape="violet" className="mt-8 overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-xl font-extrabold text-el-ink sm:text-2xl">
            Cách mở khoá
          </h2>
          <span className="chip chip-violet">
            <Sparkles className="h-3.5 w-3.5" />
            Mẹo nhỏ
          </span>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {UNLOCK_TIPS.map((tip) => {
            const Icon = tip.icon;
            return (
              <li
                key={tip.title}
                className="flex gap-3 rounded-[16px] border border-el-border bg-el-surface-inset p-3.5"
              >
                <Icon
                  className="mt-0.5 h-4 w-4 shrink-0 text-el-accent-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold leading-snug text-el-ink">
                    {tip.title}
                  </p>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-el-ink-soft">
                    {tip.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            asChild
            size="sm"
            className="btn-paper min-h-10 text-xs"
          >
            <Link to="/dashboard">
              Về tổng quan
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="btn-soft-paper min-h-10 text-xs"
          >
            <Link to="/lesson/greetings">Học bài đầu tiên</Link>
          </Button>
        </div>
      </PaperCard>
    </div>
  );
};

export default BadgesPage;
