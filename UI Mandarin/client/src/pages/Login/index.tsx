import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Library,
  Sparkles,
} from 'lucide-react';
import { BrandMark } from '@client/src/components/bloom/BrandMark';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import {
  BloomDialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/bloom/BloomDialog';
import { Button } from '@client/src/components/ui/button';
import { Dialog } from '@client/src/components/ui/dialog';
import { getBloomImage } from '@client/src/data/assets';
import { LOGIN_BOOKS } from '@client/src/data/gamification';
import { useProgress } from '@client/src/state/ProgressContext';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const [activeBookId, setActiveBookId] = useState<string | null>(null);

  const activeBook =
    LOGIN_BOOKS.find((book) => book.id === activeBookId) ?? null;

  const handleDialogOpenChange = (open: boolean): void => {
    if (!open) setActiveBookId(null);
  };

  const handleBookCta = (to: string): void => {
    setActiveBookId(null);
    navigate(to);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-el-bg text-el-ink">
      <header className="border-b-2 border-el-border bg-el-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="focus-ring shrink-0 rounded-2xl"
            aria-label="Về trang chủ Yêu Tiếng Trung"
          >
            <BrandMark compact className="sm:hidden" />
            <BrandMark className="hidden sm:flex" />
          </Link>
          <Link
            to="/"
            className="focus-ring inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-el-ink-soft transition-colors hover:text-el-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Về trang chủ
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-10">
          <section className="rise min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="chip chip-accent">
                <BookOpen className="h-3.5 w-3.5" />
                Giá sách mở đầu
              </span>
              <span className="stamp">
                <Sparkles className="h-3.5 w-3.5" />
                5 cuốn sách nhỏ
              </span>
            </div>

            <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-tight text-el-ink sm:text-[44px] lg:text-[50px]">
              Trước giờ vào lớp, ghé tiệm sách của Mầm Mây.
            </h1>

            <p className="mt-4 max-w-xl text-[15px] font-medium leading-relaxed text-el-ink-soft sm:text-base">
              Năm cuốn sách nhỏ kể về lộ trình 1.095 ngày, tuần học thử đầu tiên,
              những góc kỹ năng trong lớp học và cách giữ tiến độ an toàn. Chạm
              vào bất kỳ cuốn nào để mở ra xem nhé.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                asChild
                size="lg"
                className="btn-paper min-h-12 w-full px-6 text-[15px] sm:w-auto"
              >
                <Link to="/onboarding">
                  Mở lớp học của tôi
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="btn-soft-paper min-h-12 w-full px-6 text-[15px] sm:w-auto"
              >
                <Link to="/dashboard">
                  Vào thẳng lớp học
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {progress.onboardingDone && (
              <p className="mt-3 text-xs font-bold text-el-ink-soft">
                Chào mừng trở lại, {progress.name || 'bạn học nhỏ'}! Tiến độ
                học của bạn vẫn đang chờ ở lớp học.
              </p>
            )}

            <PaperCard
              variant="soft"
              className="paper-wash-accent mt-7 flex items-center gap-3 p-3 sm:gap-4 sm:p-4"
            >
              <KitImage
                src={getBloomImage('mascot-reading')}
                alt="Mầm Mây đang đọc sách chờ bạn chọn cuốn đầu tiên"
                className="h-20 w-20 shrink-0 rounded-[16px] border-2 border-el-border-strong sm:h-24 sm:w-24"
                sizes="96px"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                  Mầm Mây nói
                </p>
                <p className="mt-1 text-sm font-bold leading-snug text-el-ink">
                  Mình đã xếp sẵn năm cuốn sách nhỏ cho bạn rồi đó!
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-el-ink-soft">
                  <span className="font-cn text-base leading-none text-el-ink">
                    你好
                  </span>
                  <span>nǐ hǎo</span>
                  <span>· Xin chào</span>
                </p>
              </div>
            </PaperCard>
          </section>

          <section
            className="rise min-w-0"
            style={{ animationDelay: '80ms' }}
            aria-label="Kệ sách mở đầu"
          >
            <PaperCard tape="gold" className="p-4 sm:p-5 lg:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-muted">
                    Kệ sách mở đầu
                  </p>
                  <h2 className="font-display text-xl font-extrabold leading-tight text-el-ink sm:text-2xl">
                    Năm cuốn sách nhỏ của lớp học
                  </h2>
                </div>
                <span className="stamp shrink-0">
                  <Library className="h-3.5 w-3.5" />
                  5 cuốn
                </span>
              </div>

              <div className="rounded-[22px] border-2 border-el-border-strong bg-[color-mix(in_srgb,var(--yt-gold)_16%,var(--el-surface-inset))] p-3 sm:p-4">
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
                  {LOGIN_BOOKS.map((book) => (
                    <li key={book.id} className="min-w-0">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setActiveBookId(book.id)}
                        className="focus-ring paper-card hover-lift group flex h-full min-h-[104px] w-full items-stretch gap-3 p-3 text-left lg:flex-col lg:gap-2.5"
                      >
                        <span className="relative block w-[84px] shrink-0 overflow-hidden rounded-[12px] border-2 border-el-border-strong bg-el-surface-inset lg:w-full">
                          <KitImage
                            src={getBloomImage(book.cover)}
                            alt={`Bìa sách ${book.title}`}
                            sizes="(min-width: 1024px) 170px, 84px"
                            className="aspect-[3/4] w-full object-cover"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-2.5"
                            style={{ backgroundColor: book.spine }}
                          />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 lg:justify-start">
                          <span className="stamp w-fit">{book.sticker}</span>
                          <span className="font-display text-[15px] font-extrabold leading-snug text-el-ink">
                            {book.title}
                          </span>
                          <span className="text-xs font-semibold leading-snug text-el-ink-soft">
                            {book.subtitle}
                          </span>
                          <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[11px] font-extrabold text-el-accent-strong">
                            Mở xem
                            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div
                  aria-hidden="true"
                  className="mt-4 hidden h-3.5 rounded-full border-2 border-el-border-strong bg-el-surface-solid shadow-[0_4px_0_color-mix(in_srgb,var(--el-ink)_12%,transparent)] lg:block"
                />
              </div>

              <p className="mt-4 text-xs font-semibold text-el-muted">
                Mỗi cuốn sách chỉ chiếm một chút thời gian — đọc xong rồi mình
                vào lớp nhé!
              </p>
            </PaperCard>
          </section>
        </div>
      </main>

      <Dialog open={activeBook !== null} onOpenChange={handleDialogOpenChange}>
        <BloomDialogContent className="sm:max-w-2xl">
          {activeBook && (
            <>
              <DialogHeader className="gap-1.5 pr-8 text-left">
                <span className="stamp w-fit">{activeBook.sticker}</span>
                <DialogTitle className="font-display text-2xl font-extrabold leading-tight text-el-ink">
                  {activeBook.title}
                </DialogTitle>
                <DialogDescription className="text-sm font-bold text-el-ink-soft">
                  {activeBook.subtitle}
                </DialogDescription>
              </DialogHeader>

              <div className="grid min-w-0 gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                <div className="relative h-44 overflow-hidden rounded-[18px] border-2 border-el-border-strong bg-el-surface-inset sm:h-full sm:min-h-[220px]">
                  <KitImage
                    src={getBloomImage(activeBook.cover)}
                    alt={`Bìa sách ${activeBook.title}`}
                    sizes="(min-width: 640px) 200px, 90vw"
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-3"
                    style={{ backgroundColor: activeBook.spine }}
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <p className="text-sm font-medium leading-relaxed text-el-ink-soft">
                    {activeBook.description}
                  </p>
                  <ul className="space-y-2">
                    {activeBook.highlights.map((item) => (
                      <li key={item.title} className="paper-inset p-3">
                        <p className="font-display text-sm font-extrabold leading-snug text-el-ink">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs font-semibold leading-snug text-el-ink-soft">
                          {item.body}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <DialogFooter className="mt-1 gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="btn-soft-paper min-h-11 text-sm"
                  onClick={() => setActiveBookId(null)}
                >
                  Đóng lại
                </Button>
                <Button
                  type="button"
                  className="btn-paper min-h-11 text-sm"
                  onClick={() => handleBookCta(activeBook.ctaTo)}
                >
                  {activeBook.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </>
          )}
        </BloomDialogContent>
      </Dialog>
    </div>
  );
};

export default LoginPage;
