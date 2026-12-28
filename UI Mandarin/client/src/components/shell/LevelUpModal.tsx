import React from 'react';
import { Link } from 'react-router-dom';
import { Award, ChevronRight, Sparkles, Star } from 'lucide-react';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { BloomDialogContent } from '@client/src/components/bloom/BloomDialog';
import { Button } from '@client/src/components/ui/button';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { getBloomImage } from '@client/src/data/assets';
import { useProgress } from '@client/src/state/ProgressContext';

export const LevelUpModal: React.FC = () => {
  const { levelUp, closeLevelUp, levelInfo, progress } = useProgress();
  const open = Boolean(levelUp);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeLevelUp();
      }}
    >
      <BloomDialogContent className="max-w-md overflow-hidden text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_srgb,var(--yt-gold)_32%,transparent),transparent_70%)]" />
        <span className="tape tape-coral -top-2 left-1/2 w-24 -translate-x-1/2" aria-hidden="true" />

        <DialogHeader className="items-center text-center">
          <div className="relative mx-auto mb-1 w-36">
            <div className="animate-bob overflow-hidden rounded-[24px] border-[3px] border-el-border-strong bg-el-surface-solid shadow-[0_6px_0_var(--el-border)]">
              <KitImage
                src={getBloomImage('mascot-5')}
                alt="Mầm Mây nhảy cẫng lên chúc mừng"
                className="aspect-square w-full rounded-[20px]"
              />
            </div>
            <span className="stamp absolute -right-3 top-2 rotate-6 bg-el-surface-solid">
              <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
              +1 cấp
            </span>
            <Sparkles className="animate-sparkle absolute -left-4 top-4 h-5 w-5 text-[var(--yt-gold)]" />
          </div>
          <span className="chip chip-accent mx-auto">
            <Sparkles className="h-3.5 w-3.5" />
            Mầm Mây vui quá!
          </span>
          <DialogTitle className="font-display text-[28px] font-extrabold leading-tight text-el-ink">
            Lên cấp {levelUp?.to ?? levelInfo.level} rồi!
          </DialogTitle>
          <DialogDescription className="mx-auto max-w-sm text-sm font-medium leading-relaxed text-el-ink-soft">
            {levelUp
              ? `Bạn vừa đi từ cấp ${levelUp.from} lên cấp ${levelUp.to}. Những bước nhỏ đều đang cộng lại thành một hành trình thật đẹp.`
              : 'Mỗi ngày học thêm một chút, bạn lại tiến gần hơn tới giấc mơ Trung Hoa của mình.'}
          </DialogDescription>
        </DialogHeader>

        <div className="paper-wash-accent relative mt-1 rounded-[20px] border-2 border-el-border-strong p-4 text-left">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
            Phần thưởng lần này
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border-2 border-el-border-strong bg-el-surface-solid">
              <KitImage
                src={getBloomImage('reward-3')}
                alt="Vương miện phần thưởng"
                className="h-9 w-9 rounded-[8px] object-cover"
              />
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-extrabold text-el-ink">
                Một cuộn phần thưởng từ Mầm Mây
              </p>
              <p className="text-xs font-semibold leading-snug text-el-ink-soft">
                Huy hiệu cấp {levelUp?.to ?? levelInfo.level} đã sẵn sàng trong phòng trưng bày.
              </p>
            </div>
          </div>
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-el-ink-soft">
              <span>Tiến độ tới cấp {Math.min(7, levelInfo.level + 1)}</span>
              <span className="tnum">
                {progress.xp} / {levelInfo.nextMin} XP
              </span>
            </div>
            <ProgressBar value={levelInfo.progressPercent} tone="gold" />
          </div>
        </div>

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button
            asChild
            variant="ghost"
            className="btn-soft-paper w-full sm:w-auto"
            onClick={closeLevelUp}
          >
            <Link to="/badges">
              <Award className="h-4 w-4" />
              Xem huy hiệu
            </Link>
          </Button>
          <Button
            type="button"
            className="btn-paper w-full sm:w-auto"
            onClick={closeLevelUp}
          >
            Tiếp tục học
            <ChevronRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </BloomDialogContent>
    </Dialog>
  );
};

export default LevelUpModal;
