import React from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Check,
  Eye,
  LayoutDashboard,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { Button } from '@client/src/components/ui/button';
import { Switch } from '@client/src/components/ui/switch';
import { getBloomImage } from '@client/src/data/assets';
import { THEMES, type ThemeDefinition } from '@client/src/data/themes';
import { useProgress } from '@client/src/state/ProgressContext';

type ThemeSwatchKey = 'bg' | 'surface' | 'ink' | 'accent' | 'accent2' | 'gold';

const SWATCHES: Array<{ key: ThemeSwatchKey; label: string }> = [
  { key: 'bg', label: 'Nền' },
  { key: 'surface', label: 'Thẻ' },
  { key: 'ink', label: 'Mực' },
  { key: 'accent', label: 'Nhấn' },
  { key: 'accent2', label: 'Phụ' },
  { key: 'gold', label: 'Vàng' },
];

const SUMMARY_SWATCHES: ThemeSwatchKey[] = ['bg', 'surface', 'ink', 'accent'];

const SWATCH_LABELS: Record<ThemeSwatchKey, string> = {
  bg: 'Nền',
  surface: 'Thẻ',
  ink: 'Mực',
  accent: 'Nhấn',
  accent2: 'Phụ',
  gold: 'Vàng',
};

function accentTextColor(theme: ThemeDefinition): string {
  return theme.dark ? theme.bg : theme.surface;
}

const ThemesPage: React.FC = () => {
  const { progress, themeDef, setThemeId, setReduceMotion } = useProgress();

  const handleSelectTheme = (theme: ThemeDefinition): void => {
    setThemeId(theme.id);
    toast.success(`Đã chuyển sang ${theme.name}`);
  };

  const handleReduceMotion = (value: boolean): void => {
    setReduceMotion(value);
    toast.success(
      value ? 'Đã bật giảm chuyển động' : 'Đã tắt giảm chuyển động',
    );
  };

  return (
    <div className="rise mx-auto w-full max-w-[1280px] min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Chủ đề"
        title="Chọn không gian học của bạn"
        description="16 chủ đề đổi cả không gian giấy — từ giấy kem ấm áp đến đèn khuya dịu mắt. Chọn một chủ đề, cả ứng dụng sẽ theo bạn ngay lập tức."
        actions={
          <>
            <span className="chip chip-accent">
              <Palette className="h-3.5 w-3.5" />
              Đang dùng: {themeDef.name}
            </span>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="btn-soft-paper min-h-10 text-xs"
            >
              <Link to="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                Về tổng quan
              </Link>
            </Button>
          </>
        }
      />

      <PaperCard
        tape="gold"
        className="paper-wash-accent mb-8 overflow-hidden p-5 sm:p-6"
      >
        <div className="relative grid gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-extrabold text-el-ink sm:text-2xl">
                Cài nhanh
              </h2>
              <span className="chip chip-violet">
                <Sparkles className="h-3.5 w-3.5" />
                16 chủ đề
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft">
              Chỉnh cảm giác học cho vừa mắt bạn: đổi không gian giấy và tắt
              bớt chuyển động khi muốn một góc yên tĩnh.
            </p>

            <div className="mt-4 flex items-start justify-between gap-3 rounded-[18px] border border-el-border bg-el-surface-solid/80 p-3">
              <label
                htmlFor="reduce-motion"
                className="min-h-10 min-w-0 flex-1 cursor-pointer"
              >
                <span className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-el-ink">
                  <Wind className="h-4 w-4 text-el-accent-strong" />
                  Giảm chuyển động
                  <span className="chip chip-accent !min-h-6 !px-2 !text-[10px]">
                    {progress.reduceMotion ? 'Đang bật' : 'Đang tắt'}
                  </span>
                </span>
                <span className="mt-1 block text-xs font-medium leading-snug text-el-ink-soft">
                  Tắt toàn bộ hiệu ứng và animation — trang đứng yên, dễ chịu
                  hơn khi học buổi tối.
                </span>
              </label>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center">
                <Switch
                  id="reduce-motion"
                  checked={progress.reduceMotion}
                  onCheckedChange={handleReduceMotion}
                  aria-label="Giảm chuyển động"
                  className="h-6 w-11 [&_[data-slot=switch-thumb]]:size-5"
                />
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="chip">
                <Palette className="h-3.5 w-3.5" />
                {themeDef.name}
              </span>
              <span className="chip">{themeDef.originalName}</span>
              <span className="chip">Bo góc {themeDef.radius}px</span>
              <span className="chip">Viền {themeDef.borderWidth}px</span>
              {themeDef.dark ? (
                <span className="chip chip-violet">
                  <Moon className="h-3.5 w-3.5" />
                  Theme tối
                </span>
              ) : (
                <span className="chip">
                  <Sun className="h-3.5 w-3.5" />
                  Theme sáng
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              {SUMMARY_SWATCHES.map((key) => (
                <span
                  key={key}
                  title={`${SWATCH_LABELS[key]}: ${themeDef[key]}`}
                  className="h-5 w-5 rounded-full"
                  style={{
                    backgroundColor: themeDef[key],
                    border: `1px solid ${themeDef.ink}`,
                  }}
                />
              ))}
              <span className="ml-1 text-[11px] font-bold text-el-muted">
                Bảng màu hiện tại
              </span>
            </div>
          </div>

          <div className="flex items-stretch gap-3">
            <div
              className="flex min-w-0 flex-1 flex-col gap-2 p-3"
              style={{
                backgroundColor: themeDef.bg,
                color: themeDef.ink,
                borderRadius: themeDef.radius,
                border: `${themeDef.borderWidth}px solid ${themeDef.ink}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ opacity: 0.7 }}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Xem trước
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                  style={{
                    backgroundColor: themeDef.surface,
                    color: themeDef.ink,
                  }}
                >
                  Lv.4
                </span>
              </div>
              <div>
                <p className="font-cn text-2xl font-extrabold leading-none">
                  你好
                </p>
                <p className="mt-1 text-[11px] font-bold" style={{ opacity: 0.75 }}>
                  nǐ hǎo · Xin chào
                </p>
              </div>
              <span
                className="mt-auto inline-flex min-h-8 w-fit items-center rounded-full px-3 text-xs font-extrabold"
                style={{
                  backgroundColor: themeDef.accent,
                  color: accentTextColor(themeDef),
                }}
              >
                Bắt đầu học
              </span>
            </div>

            <div className="flex shrink-0 flex-col items-center justify-center gap-1.5">
              <KitImage
                src={getBloomImage('mascot-reading')}
                alt="Mầm Mây đang đọc sách"
                className="h-16 w-16 rounded-[18px] border-2 border-el-border-strong sm:h-24 sm:w-24"
              />
              <span className="hidden text-[10px] font-extrabold text-el-muted sm:block">
                Mầm Mây
              </span>
            </div>
          </div>
        </div>
      </PaperCard>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-el-ink sm:text-2xl">
            Bộ sưu tập 16 chủ đề
          </h2>
          <p className="mt-1 text-sm font-medium text-el-ink-soft">
            Bấm vào một thẻ để đổi không gian giấy ngay lập tức.
          </p>
        </div>
        <span className="chip">
          <Palette className="h-3.5 w-3.5" />
          {THEMES.length} chủ đề
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {THEMES.map((theme) => {
          const selected = progress.theme === theme.id;
          return (
            <PaperCard
              key={theme.id}
              variant={selected ? 'solid' : 'soft'}
              className="hover-lift flex h-full flex-col p-0"
              style={selected ? { borderColor: 'var(--el-accent)' } : undefined}
            >
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`Áp dụng chủ đề ${theme.name}`}
                onClick={() => handleSelectTheme(theme)}
                className="focus-ring flex h-full w-full flex-1 flex-col gap-3 rounded-[inherit] p-2.5 text-left text-el-ink"
              >
                <div
                  className="flex flex-col gap-2.5 p-3"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.ink,
                    borderRadius: theme.radius,
                  }}
                >
                  <div
                    className="relative overflow-hidden"
                    style={{
                      borderRadius: Math.max(10, theme.radius - 4),
                      border: `${theme.borderWidth}px solid ${theme.ink}`,
                    }}
                  >
                    <KitImage
                      src={getBloomImage(theme.cover)}
                      alt={`Tranh bìa chủ đề ${theme.name}`}
                      className="h-28 w-full sm:h-24"
                    />
                    <span
                      className="absolute left-2 top-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                      style={{
                        backgroundColor: theme.surface,
                        color: theme.ink,
                      }}
                    >
                      Lv.4
                    </span>
                    {theme.dark && (
                      <span
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: theme.surface,
                          color: theme.ink,
                        }}
                      >
                        <Moon className="h-3 w-3" />
                        Tối
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-cn text-lg font-extrabold leading-none">
                        你好
                      </p>
                      <p
                        className="mt-1 text-[10px] font-bold leading-none"
                        style={{ color: theme.ink, opacity: 0.75 }}
                      >
                        nǐ hǎo · Xin chào
                      </p>
                    </div>
                    <span
                      className="inline-flex min-h-7 shrink-0 items-center rounded-full px-2.5 text-[10px] font-extrabold"
                      style={{
                        backgroundColor: theme.accent,
                        color: accentTextColor(theme),
                      }}
                    >
                      Bắt đầu
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {SWATCHES.map(({ key, label }) => (
                      <span
                        key={key}
                        title={`${label}: ${theme[key]}`}
                        className="h-4 w-4 rounded-full"
                        style={{
                          backgroundColor: theme[key],
                          border: `1px solid ${theme.ink}`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2 px-1.5 pb-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-extrabold leading-tight text-el-ink">
                        {theme.name}
                      </h3>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-el-muted">
                        {theme.originalName}
                      </p>
                    </div>
                    {selected && (
                      <span className="chip chip-accent shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        Đang dùng
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-el-ink-soft">
                    {theme.description}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="chip !min-h-6 !px-2 !text-[10px]">
                      Bo góc {theme.radius}px
                    </span>
                    <span className="chip !min-h-6 !px-2 !text-[10px]">
                      Viền {theme.borderWidth}px
                    </span>
                    {theme.dark && (
                      <span className="chip chip-violet !min-h-6 !px-2 !text-[10px]">
                        <Moon className="h-3 w-3" />
                        Tối
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </PaperCard>
          );
        })}
      </div>

      <p className="mt-6 flex items-start justify-center gap-2 text-center text-xs font-semibold text-el-muted">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Có 16 chủ đề để thử. Lựa chọn của bạn được ghi nhớ cho lần quay lại tiếp
        theo.
      </p>
    </div>
  );
};

export default ThemesPage;
