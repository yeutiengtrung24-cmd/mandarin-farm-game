import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Copy,
  Image as ImageIcon,
  RotateCcw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BloomDialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/bloom/BloomDialog';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { Button } from '@client/src/components/ui/button';
import { Dialog } from '@client/src/components/ui/dialog';
import { Input } from '@client/src/components/ui/input';
import {
  GALLERY_ASSETS,
  GALLERY_CATEGORIES,
  GALLERY_COUNT,
  type GalleryAsset,
  type GalleryCategory,
} from '@client/src/data/assets';
import { cn } from '@client/src/lib/utils';

const PAGE_SIZE = 24;

type SortMode = 'default' | 'name';

const PHOTO_CATEGORIES: GalleryAsset['category'][] = [
  'characters',
  'scenes',
  'badges',
];

function isPhotoAsset(asset: GalleryAsset): boolean {
  return PHOTO_CATEGORIES.includes(asset.category);
}

const CATEGORY_COUNTS: Map<GalleryCategory, number> = new Map<
  GalleryCategory,
  number
>(
  GALLERY_CATEGORIES.map((item): [GalleryCategory, number] => [
    item.id,
    item.id === 'all'
      ? GALLERY_COUNT
      : GALLERY_ASSETS.filter((asset) => asset.category === item.id).length,
  ]),
);

function getCategoryLabel(category: GalleryAsset['category']): string {
  const found = GALLERY_CATEGORIES.find((item) => item.id === category);
  return found ? found.label : category;
}

export const AssetGallery: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<GalleryAsset | null>(null);

  const filtered = useMemo<GalleryAsset[]>(() => {
    const query = search.trim().toLowerCase();
    const base = GALLERY_ASSETS.filter((asset) => {
      if (category !== 'all' && asset.category !== category) return false;
      if (!query) return true;
      const haystack = `${asset.id} ${asset.name} ${asset.group ?? ''}`.toLowerCase();
      return haystack.includes(query);
    });
    if (sortMode === 'name') {
      return base.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    }
    return base;
  }, [category, search, sortMode]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;
  const remaining = Math.max(0, filtered.length - visible.length);
  const hasActiveFilters =
    search.trim() !== '' || category !== 'all' || sortMode !== 'default';

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleCategoryChange = (next: GalleryCategory) => {
    setCategory(next);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortToggle = () => {
    setSortMode((prev) => (prev === 'default' ? 'name' : 'default'));
    setVisibleCount(PAGE_SIZE);
  };

  const handleReset = () => {
    setSearch('');
    setCategory('all');
    setSortMode('default');
    setVisibleCount(PAGE_SIZE);
  };

  const handleShowMore = () => {
    setVisibleCount((prev) => prev + PAGE_SIZE);
  };

  const handleCopyId = async (asset: GalleryAsset) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      toast.error('Trình duyệt không hỗ trợ sao chép. Bạn hãy sao chép mã thủ công nhé.');
      return;
    }
    try {
      await navigator.clipboard.writeText(asset.id);
      toast.success(`Đã sao chép mã ${asset.id}`);
    } catch {
      toast.error('Không thể sao chép mã asset. Vui lòng thử lại.');
    }
  };

  return (
    <>
      <div className="min-w-0 space-y-4">
        <div className="min-w-0">
          <h2 className="font-display flex flex-wrap items-center gap-2 text-[22px] font-extrabold tracking-tight text-el-ink sm:text-[26px]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft">
              <ImageIcon className="h-4 w-4 text-el-accent-strong" aria-hidden="true" />
            </span>
            Kho báu hình ảnh
            <span className="chip chip-accent">
              {GALLERY_COUNT} hình ảnh &amp; biểu tượng
            </span>
          </h2>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft">
            Bộ sưu tập minh họa Mầm Mây, cô Mai, bối cảnh và biểu tượng SVG của Yêu
            Tiếng Trung. Tìm nhanh theo tên, mã asset hoặc nhóm, rồi chạm vào hình để
            xem lớn.
          </p>
        </div>

        <PaperCard variant="soft" className="space-y-3 p-3.5 sm:p-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-el-muted"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleSearchChange(event.target.value)
                }
                placeholder="Tìm theo tên hoặc mã asset…"
                aria-label="Tìm hình ảnh theo tên hoặc mã asset"
                className="bloom-input w-full pl-10 pr-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                className="btn-soft-paper min-h-11 px-3.5 text-[13px]"
                aria-pressed={sortMode === 'name'}
                onClick={handleSortToggle}
              >
                <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                {sortMode === 'name' ? 'Tên A → Z' : 'Thứ tự mặc định'}
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="secondary"
                  className="btn-soft-paper min-h-11 px-3.5 text-[13px]"
                  onClick={handleReset}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Xoá bộ lọc
                </Button>
              )}
            </div>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Lọc hình ảnh theo nhóm"
          >
            {GALLERY_CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategoryChange(item.id)}
                  className={cn(
                    'focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 px-3.5 text-[13px] font-extrabold transition-colors',
                    active
                      ? 'border-el-accent bg-el-accent-strong text-el-accent-ink'
                      : 'border-el-border-strong bg-el-surface-solid text-el-ink-soft hover:border-el-accent hover:text-el-ink',
                  )}
                >
                  {item.label}
                  <span className="tnum text-[11px] opacity-80">
                    {CATEGORY_COUNTS.get(item.id) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs font-bold text-el-muted" aria-live="polite">
            Hiển thị {visible.length} / {filtered.length} asset · Tổng kho{' '}
            {GALLERY_COUNT} hình ảnh &amp; biểu tượng
          </p>
        </PaperCard>

        {filtered.length === 0 ? (
          <PaperCard
            variant="soft"
            className="flex flex-col items-center gap-3 px-4 py-10 text-center"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-el-border-strong bg-el-surface-inset">
              <ImageIcon className="h-6 w-6 text-el-muted" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-display text-lg font-extrabold text-el-ink">
                Không tìm thấy hình ảnh nào
              </p>
              <p className="text-sm font-medium text-el-ink-soft">
                Thử từ khoá khác hoặc xoá bộ lọc để xem toàn bộ {GALLERY_COUNT} hình
                ảnh &amp; biểu tượng.
              </p>
            </div>
            <Button
              type="button"
              className="btn-paper min-h-11 px-4"
              onClick={handleReset}
              data-ai-section-type="button"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Xoá bộ lọc
            </Button>
          </PaperCard>
        ) : (
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            data-ai-section-type="card-list"
          >
            {visible.map((asset: GalleryAsset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setLightbox(asset)}
                className="paper-card hover-lift focus-ring flex min-w-0 flex-col p-2 text-left"
              >
                <span
                  className={cn(
                    'flex aspect-square w-full items-center justify-center overflow-hidden rounded-[12px] border border-el-border',
                    isPhotoAsset(asset) ? 'bg-el-surface-inset' : 'bg-el-surface-solid',
                  )}
                >
                  <KitImage
                    src={asset.src}
                    alt={asset.name}
                    loading="lazy"
                    className={cn(
                      'h-full w-full',
                      isPhotoAsset(asset) ? 'object-cover' : 'object-contain p-3',
                    )}
                  />
                </span>
                <span className="mt-2 block min-w-0">
                  <span className="block truncate text-[13px] font-extrabold leading-snug text-el-ink">
                    {asset.name}
                  </span>
                  <span className="tnum mt-0.5 block truncate font-mono text-[10px] font-semibold text-el-muted">
                    {asset.id}
                  </span>
                </span>
                <span className="mt-1.5 flex min-w-0 items-center gap-1">
                  <span className="chip">
                    {asset.group ?? getCategoryLabel(asset.category)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="secondary"
              className="btn-soft-paper min-h-11 px-5"
              onClick={handleShowMore}
              data-ai-section-type="button"
            >
              Xem thêm {Math.min(PAGE_SIZE, remaining)} hình ảnh
            </Button>
          </div>
        )}
      </div>

      <Dialog
        open={lightbox !== null}
        onOpenChange={(open: boolean) => {
          if (!open) setLightbox(null);
        }}
      >
        {lightbox && (
          <BloomDialogContent className="max-w-2xl">
            <DialogHeader className="min-w-0 pr-8 text-left">
              <DialogTitle className="font-display text-xl font-extrabold leading-tight text-el-ink">
                {lightbox.name}
              </DialogTitle>
              <DialogDescription className="font-mono text-xs font-semibold text-el-ink-soft">
                {lightbox.id}
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center justify-center overflow-hidden rounded-[16px] border-2 border-el-border bg-el-surface-inset p-3">
              <KitImage
                src={lightbox.src}
                alt={lightbox.name}
                loading="lazy"
                className={cn(
                  'mx-auto h-auto max-h-[52vh] w-full object-contain',
                  isPhotoAsset(lightbox) ? '' : 'p-4',
                )}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip chip-accent">
                {getCategoryLabel(lightbox.category)}
              </span>
              {lightbox.group && (
                <span className="chip chip-violet">{lightbox.group}</span>
              )}
              <span className="chip font-mono">{lightbox.id}</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                className="btn-soft-paper min-h-11 px-4"
                onClick={() => {
                  void handleCopyId(lightbox);
                }}
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                Sao chép mã
              </Button>
              <Button
                type="button"
                className="btn-paper min-h-11 px-4"
                onClick={() => setLightbox(null)}
                data-ai-section-type="button"
              >
                Đóng
              </Button>
            </div>
          </BloomDialogContent>
        )}
      </Dialog>
    </>
  );
};

export default AssetGallery;
