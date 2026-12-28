import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Flame,
  Gamepad2,
  Headphones,
  HeartHandshake,
  Palette,
  PenLine,
  PlayCircle,
  Quote,
  Route,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { BrandMark } from '@client/src/components/bloom/BrandMark';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const ROADMAP_YEARS = [
  {
    year: 'Năm 1',
    title: 'Đặt nền móng',
    days: 'Ngày 1 – 365',
    hsk: 'HSK 1 → HSK 2',
    description:
      'Làm quen thanh điệu, 300 từ vựng đầu tiên và những đoạn hội thoại đời thường.',
    cover: 'scene-1',
    tone: 'bg-[color-mix(in_srgb,var(--yt-truc)_16%,var(--el-surface-solid))]',
  },
  {
    year: 'Năm 2',
    title: 'Tự tin giao tiếp',
    days: 'Ngày 366 – 730',
    hsk: 'HSK 3 → HSK 4',
    description:
      'Kể chuyện, hỏi đường, đi làm và đọc tin ngắn với nhịp học đều mỗi ngày.',
    cover: 'scene-2',
    tone: 'bg-[color-mix(in_srgb,var(--el-accent-2)_12%,var(--el-surface-solid))]',
  },
  {
    year: 'Năm 3',
    title: 'Vươn ra thế giới',
    days: 'Ngày 731 – 1.095',
    hsk: 'HSK 5 → HSK 6',
    description:
      'Đàm phán, viết luận, xem phim và làm việc bằng tiếng Trung tự nhiên hơn.',
    cover: 'scene-4',
    tone: 'bg-[color-mix(in_srgb,var(--el-accent)_11%,var(--el-surface-solid))]',
  },
];

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Flashcard ba lớp',
    description: 'Chữ Hán, pinyin và nghĩa tiếng Việt hiện cùng lúc, kèm ví dụ và audio.',
  },
  {
    icon: PlayCircle,
    title: 'Quiz bốn đáp án',
    description: 'Đúng hoá xanh, sai hoá đỏ kèm gợi ý — bạn luôn chủ động bấm câu tiếp theo.',
  },
  {
    icon: HeartHandshake,
    title: 'Hội thoại nhập vai',
    description: 'Trò chuyện cùng cô Mai và Mầm Mây trong quán trà, văn phòng, phố cổ.',
  },
  {
    icon: PenLine,
    title: 'Luyện viết nét',
    description: 'Bảng ô vuông, nét mẫu có thứ tự và cảm giác viết như trên giấy thật.',
  },
  {
    icon: Headphones,
    title: 'Nghe & đọc song song',
    description: 'Bật tắt pinyin, nghĩa Việt và nghe giọng phổ thông chuẩn.',
  },
  {
    icon: Gamepad2,
    title: 'Sáu trò chơi nhỏ',
    description: 'Ghép thẻ, bắt sóng pinyin, xếp câu và săn kho báu hình ảnh mỗi ngày.',
  },
];

const STATS = [
  { value: '1.095', label: 'ngày lộ trình' },
  { value: '16', label: 'chủ đề không gian' },
  { value: '6', label: 'kỹ năng & trò chơi' },
  { value: '150+', label: 'hình ảnh minh hoạ' },
];

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-el-bg text-el-ink">
      <header className="sticky top-0 z-40 border-b-2 border-el-border bg-el-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-ring shrink-0 rounded-2xl">
            <BrandMark compact className="sm:hidden" />
            <BrandMark className="hidden sm:flex" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-bold text-el-ink-soft md:flex">
            <UniversalLink to="#lo-trinh" className="bloom-link no-underline hover:underline">
              Lộ trình 3 năm
            </UniversalLink>
            <UniversalLink to="#tinh-nang" className="bloom-link no-underline hover:underline">
              Tính năng
            </UniversalLink>
            <UniversalLink to="#khong-gian" className="bloom-link no-underline hover:underline">
              16 chủ đề
            </UniversalLink>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="btn-soft-paper hidden min-h-9 text-xs sm:inline-flex"
            >
              <Link to="/login">Giá sách mở đầu</Link>
            </Button>
            <Button asChild size="sm" className="btn-paper min-h-10 text-xs sm:text-sm">
              <Link to="/login">
                Bắt đầu học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative mx-auto w-full max-w-[1280px] px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="pointer-events-none absolute -left-24 top-24 h-64 w-64 rounded-full bg-[color-mix(in_srgb,var(--el-accent)_16%,transparent)] blur-3xl" />
          <div className="pointer-events-none absolute -right-16 top-52 h-72 w-72 rounded-full bg-[color-mix(in_srgb,var(--el-accent-2)_12%,transparent)] blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
            <div className="rise min-w-0">
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="chip chip-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  Tiếng Trung cho người Việt
                </span>
                <span className="stamp">
                  <Flame className="h-3.5 w-3.5" />
                  Học vui mỗi ngày
                </span>
              </div>

              <h1 className="font-display text-[38px] font-extrabold leading-[1.14] tracking-tight text-el-ink sm:text-[54px] sm:leading-[1.1] lg:text-[64px]">
                Từng bước nhỏ,
                <span className="relative mx-1 inline-block pb-1.5 text-el-accent-strong">
                  giấc mơ Trung Hoa
                  <svg
                    viewBox="0 0 300 16"
                    className="absolute bottom-0 left-0 h-2 w-full text-[var(--yt-gold)]"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 11C58 2 104 14 150 8s92-2 146 2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                lớn dần mỗi ngày.
              </h1>

              <p className="mt-6 max-w-xl text-[15px] font-medium leading-relaxed text-el-ink-soft sm:text-base">
                Yêu Tiếng Trung là cuốn nhật ký học tập có Mầm Mây đồng hành: lộ trình
                1.095 ngày, flashcard thông minh, hội thoại nhập vai và những trò chơi
                nhỏ biến tiếng Trung thành thói quen ấm áp mỗi ngày.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="btn-paper min-h-12 px-6 text-[15px]">
                  <Link to="/login">
                    Bắt đầu học miễn phí
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="btn-soft-paper min-h-12 px-6 text-[15px]"
                >
                  <UniversalLink to="#lo-trinh">
                    <PlayCircle className="h-4 w-4" />
                    Xem lộ trình 3 năm
                  </UniversalLink>
                </Button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                {STATS.map((stat) => (
                  <div key={stat.label} className="flex items-baseline gap-1.5">
                    <span className="font-display tnum text-2xl font-extrabold text-el-ink">
                      {stat.value}
                    </span>
                    <span className="text-xs font-bold text-el-muted">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rise relative z-10 min-w-0 pb-14" style={{ animationDelay: '90ms' }}>
              <div className="paper-wash-accent relative overflow-hidden rounded-[34px] border-[3px] border-el-border-strong p-3 shadow-[0_10px_0_var(--el-border),0_30px_50px_-32px_color-mix(in_srgb,var(--el-ink)_55%,transparent)] sm:p-4">
                <span className="tape left-8 top-0 z-10 w-24" aria-hidden="true" />
                <div className="relative aspect-[1.08/1] overflow-hidden rounded-[24px] border-2 border-el-border-strong bg-el-surface-inset">
                  <KitImage
                    src={getBloomImage('hero-girl')}
                    alt="Cô Mai và Mầm Mây đang học bài bên khung cửa sổ hoa anh đào"
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[color-mix(in_srgb,var(--el-ink)_46%,transparent)] to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <div className="rounded-[16px] border-2 border-el-border-strong bg-el-surface-solid/95 px-3 py-2 shadow-[0_3px_0_var(--el-border)] backdrop-blur">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-el-muted">
                        Bạn đồng hành hôm nay
                      </p>
                      <p className="font-display text-base font-extrabold text-el-ink">
                        Mầm Mây &amp; cô Mai
                      </p>
                    </div>
                    <span className="stamp rotate-2 bg-el-surface-solid">
                      <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
                      +20 XP
                    </span>
                  </div>
                </div>
              </div>

              <div className="animate-float absolute right-3 -top-7 z-20 hidden w-[196px] sm:block">
                <div className="paper-card-soft flex items-center gap-3 rounded-[18px] p-3">
                  <KitImage
                    src={getBloomImage('mascot-reading')}
                    alt="Mầm Mây đang đọc sách"
                    className="h-12 w-12 shrink-0 rounded-[12px]"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-el-ink">Mầm Mây nói:</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-relaxed text-el-ink-soft">
                      “你好! Hôm nay học 10 phút thôi nhé!”
                    </p>
                  </div>
                </div>
              </div>

              <div className="paper-card-soft absolute -bottom-10 left-4 z-20 hidden w-[196px] rounded-[18px] p-3.5 sm:block">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-el-ink">
                    Mục tiêu hôm nay
                  </span>
                  <span className="tnum text-[11px] font-extrabold text-el-accent-strong">
                    60 / 80 XP
                  </span>
                </div>
                <ProgressBar value={60} max={80} />
                <div className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-el-muted">
                  <Flame className="h-3 w-3 text-el-accent-strong" />
                  Chuỗi 7 ngày sắp tròn!
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="lo-trinh" className="relative border-y-2 border-el-border bg-el-surface/55 py-14 sm:py-16">
          <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <span className="chip chip-violet mb-3">
                  <Route className="h-3.5 w-3.5" />
                  Lộ trình 3 năm
                </span>
                <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-tight text-el-ink sm:text-[38px]">
                  Một ngày một bước, không cần vội
                </h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
                  1.095 ngày được chia thành 7 chặng HSK, mỗi chặng có bài học, hội thoại,
                  luyện viết và những ngày ôn tập nhẹ nhàng.
                </p>
              </div>
              <Button asChild variant="ghost" className="btn-soft-paper min-h-10 shrink-0 text-sm">
                <Link to="/roadmap">
                  Xem bản đồ đầy đủ
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {ROADMAP_YEARS.map((item, index) => (
                <PaperCard
                  key={item.year}
                  tape={index === 0 ? 'gold' : index === 1 ? 'violet' : 'coral'}
                  className={`hover-lift overflow-hidden p-3 ${item.tone}`}
                >
                  <div className="relative h-40 overflow-hidden rounded-[18px] border-2 border-el-border-strong">
                    <KitImage
                      src={getBloomImage(item.cover)}
                      alt={`Bối cảnh ${item.title}`}
                      className="h-full w-full"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-el-border-strong bg-el-surface-solid/95 px-2.5 py-1 text-[11px] font-extrabold text-el-ink">
                      {item.year}
                    </span>
                  </div>
                  <div className="px-2 pb-2 pt-4">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-extrabold text-el-ink">
                        {item.title}
                      </h3>
                      <span className="chip">{item.hsk}</span>
                    </div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-el-muted">
                      {item.days}
                    </p>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-el-ink-soft">
                      {item.description}
                    </p>
                  </div>
                </PaperCard>
              ))}
            </div>
          </div>
        </section>

        <section id="tinh-nang" className="mx-auto w-full max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="chip chip-accent mb-3">
                <Sparkles className="h-3.5 w-3.5" />
                Một ngày học của bạn
              </span>
              <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-tight text-el-ink sm:text-[38px]">
                Đủ đủ kỹ năng, vừa vặn một buổi tối
              </h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
                Không nhồi nhét. Mỗi ngày chỉ vài thẻ từ, một đoạn hội thoại và một trò
                chơi nhỏ — nhưng đều đặn đến hết 3 năm.
              </p>
            </div>
            <span className="stamp w-fit rotate-1">
              <Trophy className="h-3.5 w-3.5" />
              Giữ chuỗi mỗi ngày
            </span>
          </div>

          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <PaperCard
                  key={feature.title}
                  variant={index === 0 ? 'solid' : 'soft'}
                  className={`hover-lift p-5 ${index === 0 ? 'paper-wash-violet' : ''}`}
                >
                  <span
                    className={`mb-4 inline-grid h-11 w-11 place-items-center rounded-[14px] border-2 border-el-border-strong ${
                      index % 2 === 0
                        ? 'bg-el-accent-soft text-el-accent-strong'
                        : 'bg-[color-mix(in_srgb,var(--el-accent-2)_14%,var(--el-surface-solid))] text-el-ink'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-el-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft">
                    {feature.description}
                  </p>
                </PaperCard>
              );
            })}
          </div>
        </section>

        <section id="khong-gian" className="relative border-y-2 border-el-border bg-el-surface/55 py-14 sm:py-16">
          <div className="mx-auto grid w-full max-w-[1280px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
            <div>
              <span className="chip chip-violet mb-3">
                <Palette className="h-3.5 w-3.5" />
                16 chủ đề
              </span>
              <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-tight text-el-ink sm:text-[38px]">
                Đổi không gian, đổi cả tâm trạng học
              </h2>
              <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
                Từ giấy cắt hoa, tranh thủy mặc đến đèn khuya và cyberpunk — mọi màu sắc
                đều được chăm chút để bạn ngồi học lâu hơn mà không mỏi mắt.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {[
                  'Giấy cắt hoa',
                  'Truyện tranh ấm áp',
                  'Tranh thủy mặc',
                  'Đèn khuya học bài',
                  'Vườn màu nước',
                ].map((name) => (
                  <span key={name} className="chip">
                    {name}
                  </span>
                ))}
                <span className="chip chip-accent">+11 chủ đề khác</span>
              </div>
              <Button asChild size="lg" className="btn-paper mt-6 min-h-11 px-5 text-sm">
                <Link to="/themes">
                  Chọn không gian của tôi
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {['scene-1', 'season-1', 'scene-2', 'dialogue-2', 'season-3', 'mascot-reading'].map(
                (key, index) => (
                  <div
                    key={key}
                    className={`relative overflow-hidden rounded-[20px] border-2 border-el-border-strong bg-el-surface-solid p-2 shadow-[0_4px_0_var(--el-border)] ${
                      index === 1 || index === 4 ? 'translate-y-3' : ''
                    }`}
                  >
                    <KitImage
                      src={getBloomImage(key)}
                      alt={`Ảnh minh hoạ không gian học ${index + 1}`}
                      className="aspect-[4/3] w-full rounded-[13px]"
                    />
                  </div>
                ),
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="paper-wash-accent relative overflow-hidden rounded-[32px] border-[3px] border-el-border-strong p-6 shadow-[0_8px_0_var(--el-border)] sm:p-10">
            <span className="tape -top-2 left-10 w-24" aria-hidden="true" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <span className="chip chip-accent mb-3">
                  <Quote className="h-3.5 w-3.5" />
                  Bắt đầu hôm nay
                </span>
                <h2 className="font-display max-w-2xl text-[30px] font-extrabold leading-tight tracking-tight text-el-ink sm:text-[42px]">
                  Ngày đầu tiên của 1.095 ngày bắt đầu từ một câu “你好”
                </h2>
                <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed text-el-ink-soft sm:text-base">
                  Mở giá sách nhỏ, chọn một cuốn để bắt đầu, hoặc vào thẳng lớp học để
                  Mầm Mây dẫn bạn qua bài đầu tiên.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="btn-paper min-h-12 px-6 text-[15px]">
                    <Link to="/login">
                      Mở giá sách &amp; bắt đầu
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="lg"
                    className="btn-soft-paper min-h-12 px-6 text-[15px]"
                  >
                    <Link to="/onboarding">Kiểm tra trình độ HSK</Link>
                  </Button>
                </div>
              </div>
              <div className="relative mx-auto w-[190px] shrink-0 sm:w-[230px]">
                <div className="animate-bob rounded-[28px] border-[3px] border-el-border-strong bg-el-surface-solid p-3 shadow-[0_7px_0_var(--el-border)]">
                  <KitImage
                    src={getBloomImage('mascot-reading')}
                    alt="Mầm Mây đang đọc sách chào bạn"
                    className="aspect-square w-full rounded-[20px]"
                  />
                </div>
                <span className="stamp absolute -right-2 top-4 rotate-6">
                  <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
                  Chào bạn!
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-el-border bg-el-surface/55">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <BrandMark />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold text-el-ink-soft">
            <Link to="/login" className="bloom-link no-underline hover:underline">
              Giá sách mở đầu
            </Link>
            <Link to="/roadmap" className="bloom-link no-underline hover:underline">
              Lộ trình
            </Link>
            <Link to="/themes" className="bloom-link no-underline hover:underline">
              Chủ đề
            </Link>
            <Link to="/dashboard" className="bloom-link no-underline hover:underline">
              Lớp học
            </Link>
          </div>
          <p className="text-xs font-semibold text-el-muted">
            Yêu Tiếng Trung · Học mỗi ngày, lớn mỗi ngày
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
