import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  BookText,
  Crown,
  Flame,
  Gamepad2,
  Headphones,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  MoreHorizontal,
  Palette,
  PenLine,
  RefreshCw,
  Route,
  Settings,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from '@client/src/components/bloom/BrandMark';
import { Button } from '@client/src/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@client/src/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@client/src/components/ui/sheet';
import { cn } from '@/lib/utils';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { useProgress } from '@client/src/state/ProgressContext';
import { PaywallModal } from '@client/src/components/shell/PaywallModal';
import { LevelUpModal } from '@client/src/components/shell/LevelUpModal';
import { SrsReviewModal } from '@client/src/components/shell/SrsReviewModal';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Học tập',
    items: [
      { label: 'Tổng quan', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Lộ trình', to: '/roadmap', icon: Route },
      { label: 'Bài học', to: '/lesson/greetings', icon: BookOpen },
    ],
  },
  {
    label: 'Luyện tập',
    items: [
      { label: 'Hội thoại', to: '/dialogue', icon: MessagesSquare },
      { label: 'Luyện viết', to: '/writing', icon: PenLine },
      { label: 'Luyện nghe', to: '/listening', icon: Headphones },
      { label: 'Luyện đọc', to: '/reading', icon: BookText },
    ],
  },
  {
    label: 'Khám phá',
    items: [
      { label: 'Trò chơi & Kho báu', to: '/games', icon: Gamepad2 },
      { label: 'Chủ đề', to: '/themes', icon: Palette },
      { label: 'Huy hiệu', to: '/badges', icon: Award },
      { label: 'Bảng xếp hạng', to: '/leaderboard', icon: Trophy },
    ],
  },
  {
    label: 'Hệ thống',
    items: [{ label: 'Quản trị', to: '/admin', icon: Settings }],
  },
];

const MOBILE_MAIN: NavItem[] = [
  { label: 'Tổng quan', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Lộ trình', to: '/roadmap', icon: Route },
  { label: 'Học', to: '/lesson/greetings', icon: BookOpen },
  { label: 'Trò chơi', to: '/games', icon: Gamepad2 },
];

interface AppNotification {
  title: string;
  body: string;
  icon: LucideIcon;
}

function getNotifications(streak: number, srsDue: number): AppNotification[] {
  return [
    {
      title: `Chuỗi ${streak} ngày đang cháy!`,
      body: 'Học thêm 10 phút hôm nay để giữ ngọn lửa nhé.',
      icon: Flame,
    },
    {
      title:
        srsDue > 0
          ? `Có ${srsDue} thẻ SRS đến hạn`
          : 'Hôm nay đã ôn xong SRS',
      body:
        srsDue > 0
          ? 'Ôn tập nhanh trước khi vào bài mới.'
          : 'Trí nhớ được tưới mát rồi, mai gặp lại nhé.',
      icon: Sparkles,
    },
    {
      title: 'Mầm Mây gửi lời chào',
      body: 'Bài “Chào hỏi đầu tiên” đang chờ bạn.',
      icon: Star,
    },
  ];
}

function DesktopNavList({ onNavigate }: { onNavigate?: () => void }) {
  const { openSrs, progress } = useProgress();

  return (
    <nav className="flex flex-col gap-5" aria-label="Điều hướng chính">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-el-muted">
            {group.label}
          </p>
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'focus-ring group flex min-h-10 items-center gap-2.5 rounded-[14px] border border-transparent px-3 py-2 text-sm font-bold text-el-ink-soft transition-all duration-200',
                      'hover:border-el-border hover:bg-el-surface-hover hover:text-el-ink',
                      isActive &&
                        'border-el-border-strong bg-el-accent-soft text-el-ink shadow-[0_2px_0_var(--el-border)]',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'grid h-7 w-7 place-items-center rounded-[10px] border transition-colors',
                          isActive
                            ? 'border-el-accent-strong bg-el-accent-strong text-white'
                            : 'border-el-border bg-el-surface-solid text-el-ink-soft group-hover:text-el-ink',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
            {group.label === 'Luyện tập' && (
              <button
                type="button"
                onClick={() => {
                  openSrs();
                  onNavigate?.();
                }}
                className="focus-ring group flex min-h-10 items-center gap-2.5 rounded-[14px] border border-transparent px-3 py-2 text-left text-sm font-bold text-el-ink-soft transition-all duration-200 hover:border-el-border hover:bg-el-surface-hover hover:text-el-ink"
              >
                <span className="grid h-7 w-7 place-items-center rounded-[10px] border border-el-border bg-el-surface-solid text-el-ink-soft group-hover:text-el-ink">
                  <RefreshCw className="h-3.5 w-3.5" />
                </span>
                <span className="truncate">Ôn tập SRS</span>
                <span className="chip ml-auto !min-h-5 !px-1.5 !text-[10px]">
                  {progress.srsDue}
                </span>
              </button>
            )}
          </div>
        </div>
      ))}
    </nav>
  );
}

function PlusCard({ onNavigate }: { onNavigate?: () => void }) {
  const { openPaywall, progress } = useProgress();

  return (
    <div className="paper-wash-accent relative overflow-hidden rounded-[20px] border-2 border-el-border-strong p-3.5 shadow-[0_4px_0_var(--el-border)]">
      <span className="tape tape-coral -top-2 right-4 w-14" aria-hidden="true" />
      <div className="flex items-start gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] border border-el-border-strong bg-el-surface-solid text-el-accent-strong">
          <Crown className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold leading-tight text-el-ink">
            {progress.premium ? 'Bạn đang dùng Plus' : 'Mở khóa Plus'}
          </p>
          <p className="mt-1 text-[11px] font-semibold leading-snug text-el-ink-soft">
            {progress.premium
              ? 'Tất cả nội dung mở rộng đã sẵn sàng cho bạn.'
              : 'Không giới hạn ôn tập, thêm bộ đề và huy hiệu đặc biệt.'}
          </p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        className="btn-paper mt-3 min-h-9 w-full text-xs"
        onClick={() => {
          openPaywall();
          onNavigate?.();
        }}
      >
        {progress.premium ? 'Xem quyền lợi Plus' : 'Khám phá Plus'}
      </Button>
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

const AppShell: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { progress, levelInfo } = useProgress();
  const initials = getInitials(progress.name);
  const notifications = getNotifications(progress.streak, progress.srsDue);

  return (
    <div className="min-h-screen w-full bg-el-bg text-el-ink">
      <UniversalLink
        to="#main-content"
        className="focus-ring sr-only z-50 rounded-full bg-el-surface-solid px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Đi đến nội dung chính
      </UniversalLink>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r-2 border-el-border bg-el-bg/95 lg:flex">
        <div className="px-5 pb-4 pt-5">
          <Link to="/dashboard" className="focus-ring inline-flex rounded-2xl">
            <BrandMark />
          </Link>
          <div className="mt-3 flex items-center gap-2">
            <span className="stamp">
              <Flame className="h-3.5 w-3.5 text-el-accent-strong" />
              {progress.streak} ngày
            </span>
            <span className="chip">
              <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
              {progress.xp.toLocaleString('vi-VN')} XP
            </span>
          </div>
        </div>

        <div className="hide-scrollbar flex-1 overflow-y-auto px-3 pb-4">
          <DesktopNavList />
        </div>

        <div className="space-y-3 border-t border-el-border px-4 py-4">
          <PlusCard />
          <Link
            to="/badges"
            className="focus-ring flex items-center gap-3 rounded-[16px] border border-el-border bg-el-surface-solid p-2.5 transition-colors hover:bg-el-surface-hover"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft font-display text-sm font-extrabold text-el-ink">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-extrabold text-el-ink">
                {progress.name}
              </span>
              <span className="block truncate text-[11px] font-semibold text-el-muted">
                Cấp {levelInfo.level} · HSK {progress.hsk} ·{' '}
                {progress.xp.toLocaleString('vi-VN')} XP
              </span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b-2 border-el-border bg-el-bg/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mở menu"
              className="btn-soft-paper h-10 w-10 shrink-0 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Link to="/dashboard" className="focus-ring rounded-xl lg:hidden">
              <BrandMark compact />
            </Link>
            <div className="hidden min-w-0 lg:block">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                Góc học tập hôm nay
              </p>
              <p className="font-display truncate text-[17px] font-extrabold leading-tight text-el-ink">
                Chào {progress.name}, cùng Mầm Mây học tiếp nhé!
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="chip chip-accent hidden sm:inline-flex">
              <Star className="h-3.5 w-3.5" />
              {progress.xp.toLocaleString('vi-VN')} XP
            </span>
            <span className="chip hidden md:inline-flex">
              <Flame className="h-3.5 w-3.5 text-el-accent-strong" />
              {progress.streak} ngày
            </span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Thông báo"
                  className="btn-soft-paper relative h-10 w-10"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full border border-el-surface-solid bg-el-accent" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[min(320px,calc(100vw-2rem))] rounded-[22px] border-2 border-el-border-strong bg-el-surface-solid p-3 shadow-[var(--el-shadow-lg)]"
              >
                <p className="font-display px-1 pb-2 text-base font-extrabold text-el-ink">
                  Thông báo nhỏ
                </p>
                <div className="space-y-1">
                  {notifications.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex gap-2.5 rounded-[14px] p-2 transition-colors hover:bg-el-surface-hover"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-el-border bg-el-accent-soft text-el-accent-strong">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-extrabold text-el-ink">
                            {item.title}
                          </p>
                          <p className="text-xs font-medium leading-snug text-el-ink-soft">
                            {item.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
            <Link
              to="/themes"
              aria-label="Đổi chủ đề"
              className="focus-ring btn-soft-paper hidden h-10 w-10 items-center justify-center sm:inline-flex"
            >
              <Palette className="h-4 w-4" />
            </Link>
            <Link
              to="/badges"
              aria-label="Trang cá nhân"
              className="focus-ring grid h-10 w-10 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft font-display text-xs font-extrabold text-el-ink shadow-[0_2px_0_var(--el-border)]"
            >
              {initials}
            </Link>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 pb-24 lg:pb-8">
          <Outlet />
        </main>

        <footer className="hidden items-center justify-between px-8 pb-6 text-[11px] font-semibold text-el-muted lg:flex">
          <span>Yêu Tiếng Trung · Từng bước nhỏ, giấc mơ lớn</span>
          <span>Học hôm nay, tự tin ngày mai</span>
        </footer>
      </div>

      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-el-border bg-el-bg/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {MOBILE_MAIN.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'focus-ring flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[14px] px-1 py-1 text-[10px] font-extrabold transition-colors',
                    isActive
                      ? 'bg-el-accent-soft text-el-accent-strong'
                      : 'text-el-muted hover:bg-el-surface-hover hover:text-el-ink',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="focus-ring flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[14px] px-1 py-1 text-[10px] font-extrabold text-el-muted transition-colors hover:bg-el-surface-hover hover:text-el-ink"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
            <span>Thêm</span>
          </button>
        </div>
      </nav>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[min(310px,88vw)] border-r-2 border-el-border-strong bg-el-bg p-0"
        >
          <SheetHeader className="px-4 pb-2 pt-5">
            <SheetTitle className="sr-only">Menu Yêu Tiếng Trung</SheetTitle>
            <SheetDescription className="sr-only">
              Điều hướng tất cả khu vực học tập và cá nhân hóa.
            </SheetDescription>
            <BrandMark />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="stamp">
                <Flame className="h-3.5 w-3.5" />
                {progress.streak} ngày
              </span>
              <span className="chip">
                <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
                {progress.xp.toLocaleString('vi-VN')} XP
              </span>
            </div>
          </SheetHeader>
          <div className="hide-scrollbar flex-1 overflow-y-auto px-3 py-2">
            <DesktopNavList onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="border-t border-el-border px-4 py-4">
            <PlusCard onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <SrsReviewModal />
      <LevelUpModal />
      <PaywallModal />
    </div>
  );
};

export default AppShell;
