import React, { useEffect, useMemo, useState } from 'react';
import { Eye, RotateCcw, Sparkles, Star } from 'lucide-react';
import { toast } from 'sonner';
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
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { getBloomImage } from '@client/src/data/assets';
import { ALL_WORDS, WORD_MAP, type Word } from '@client/src/data/lessons';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

const DECK_SIZE = 8;

const RATINGS = [
  { id: 'again', label: 'Lại', hint: '1 phút', className: 'bg-status-error-soft text-status-error border-status-error/40' },
  { id: 'hard', label: 'Khó', hint: '10 phút', className: 'bg-status-warning-soft text-status-warning border-status-warning/40' },
  { id: 'good', label: 'Tốt', hint: '1 ngày', className: 'bg-status-success-soft text-status-success border-status-success/40' },
  { id: 'easy', label: 'Dễ', hint: '4 ngày', className: 'bg-el-accent-soft text-el-accent-strong border-el-accent/40' },
];

export const SrsReviewModal: React.FC = () => {
  const { srsOpen, closeSrs, progress, recordSrs } = useProgress();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const deck = useMemo<Word[]>(() => {
    const saved = progress.savedWords
      .map((id) => WORD_MAP[id])
      .filter((word): word is Word => Boolean(word));
    const savedIds = new Set(saved.map((word) => word.id));
    const rest = ALL_WORDS.filter((word) => !savedIds.has(word.id));
    return [...saved, ...rest].slice(0, DECK_SIZE);
  }, [progress.savedWords]);

  useEffect(() => {
    if (!srsOpen) return;
    setIndex(0);
    setRevealed(false);
    setCompleted(false);
    setReviewed(0);
  }, [srsOpen]);

  const current = deck[index];

  const handleRate = (ratingId: string) => {
    if (!current) return;
    const nextReviewed = reviewed + 1;
    setReviewed(nextReviewed);
    if (index + 1 >= deck.length) {
      setCompleted(true);
      recordSrs(deck.length);
      toast.success(`Ôn xong ${deck.length} thẻ! +${deck.length * 5} XP cho trí nhớ ngọc ngà.`);
      return;
    }
    setIndex(index + 1);
    setRevealed(false);
    void ratingId;
  };

  return (
    <Dialog
      open={srsOpen}
      onOpenChange={(open) => {
        if (!open) closeSrs();
      }}
    >
      <BloomDialogContent className="max-w-xl">
        <DialogHeader>
          <span className="chip chip-violet w-fit">
            <RotateCcw className="h-3.5 w-3.5" />
            Ôn tập ngắt quãng
          </span>
          <DialogTitle className="font-display text-left text-2xl font-extrabold leading-tight text-el-ink">
            Ôn lại một chút trước khi học bài mới
          </DialogTitle>
          <DialogDescription className="text-left text-sm font-medium leading-relaxed text-el-ink-soft">
            Nhớ lại trong đầu trước, rồi lật thẻ để kiểm tra. Mỗi câu trả lời giúp Mầm Mây biết khi nào nên nhắc bạn lần sau.
          </DialogDescription>
        </DialogHeader>

        {completed ? (
          <div className="paper-wash-accent relative mt-1 overflow-hidden rounded-[24px] border-2 border-el-border-strong p-6 text-center">
            <div className="mx-auto mb-3 w-28">
              <div className="animate-bob overflow-hidden rounded-[22px] border-2 border-el-border-strong bg-el-surface-solid p-2 shadow-[0_5px_0_var(--el-border)]">
                <KitImage
                  src={getBloomImage('mascot-8')}
                  alt="Mầm Mây vui vì bạn đã ôn tập xong"
                  className="aspect-square w-full rounded-[16px]"
                />
              </div>
            </div>
            <span className="chip chip-success mx-auto">
              <Sparkles className="h-3.5 w-3.5" />
              Hoàn thành hôm nay
            </span>
            <h3 className="font-display mt-2 text-2xl font-extrabold text-el-ink">
              Trí nhớ được tưới mát rồi!
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm font-medium text-el-ink-soft">
              Bạn đã ôn {deck.length} thẻ. Hẹn gặp lại những thẻ này vào lần tới nhé.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-el-border-strong bg-el-surface-solid px-4 py-2 text-sm font-extrabold text-el-ink">
              <Star className="h-4 w-4 text-[var(--yt-gold)]" />+{deck.length * 5} XP
            </div>
            <div className="mt-5">
              <Button type="button" className="btn-paper w-full sm:w-auto" onClick={closeSrs}>
                Quay lại lớp học
              </Button>
            </div>
          </div>
        ) : current ? (
          <div className="mt-1 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-el-ink-soft">
                <span>
                  Thẻ {index + 1} / {deck.length}
                </span>
                <span className="tnum">Còn {progress.srsDue} thẻ đến hạn</span>
              </div>
              <ProgressBar value={index} max={deck.length} tone="violet" />
            </div>

            <div className="paper-card paper-wash-accent relative overflow-hidden rounded-[24px] p-6 text-center">
              <span className="tape -top-2 left-1/2 w-20 -translate-x-1/2" aria-hidden="true" />
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-muted">
                Nhớ lại cách đọc và nghĩa
              </p>
              <div className="flex items-center justify-center gap-3">
                <span className="font-cn text-[60px] font-bold leading-none text-el-ink sm:text-[76px]">
                  {current.hanzi}
                </span>
                <SpeakButton text={current.hanzi} className="h-11 w-11" />
              </div>

              {revealed ? (
                <div className="animate-pop mt-4 space-y-2">
                  <p className="font-display text-2xl font-extrabold tracking-wide text-el-accent-strong">
                    {current.pinyin}
                  </p>
                  <p className="text-base font-extrabold text-el-ink">{current.meaning}</p>
                  <div className="mx-auto mt-3 max-w-md rounded-[16px] border border-el-border bg-el-surface-solid/85 px-4 py-3 text-left">
                    <p className="font-cn text-sm font-semibold leading-relaxed text-el-ink">
                      {current.exampleHanzi}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-el-ink-soft">
                      {current.examplePinyin}
                    </p>
                    <p className="mt-1 text-xs font-medium text-el-muted">
                      {current.exampleMeaning}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5">
                  <Button
                    type="button"
                    className="btn-paper min-h-11 px-6"
                    onClick={() => setRevealed(true)}
                  >
                    <Eye className="h-4 w-4" />
                    Lật thẻ để kiểm tra
                  </Button>
                </div>
              )}
            </div>

            {revealed && (
              <div>
                <p className="mb-2 text-center text-xs font-extrabold uppercase tracking-[0.12em] text-el-muted">
                  Bạn nhớ từ này ở mức nào?
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {RATINGS.map((rating) => (
                    <button
                      key={rating.id}
                      type="button"
                      onClick={() => handleRate(rating.id)}
                      className={cn(
                        'focus-ring rounded-[16px] border-2 px-3 py-2.5 text-center transition-all hover:-translate-y-0.5 hover:shadow-[0_4px_0_var(--el-border)]',
                        rating.className,
                      )}
                    >
                      <span className="font-display block text-sm font-extrabold">
                        {rating.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-bold opacity-80">
                        {rating.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="paper-card mt-1 p-6 text-center">
            <p className="font-display text-lg font-extrabold text-el-ink">
              Hôm nay bạn đã ôn xong rồi!
            </p>
            <p className="mt-1 text-sm font-medium text-el-ink-soft">
              Không còn thẻ nào đến hạn. Quay lại học bài mới hoặc chơi một ván nhỏ nhé.
            </p>
            <Button type="button" className="btn-paper mt-4" onClick={closeSrs}>
              Quay lại lớp học
            </Button>
          </div>
        )}

        {!completed && current && (
          <DialogFooter  className="mt-1">
            <Button
              type="button"
              variant="ghost"
              className="btn-soft-paper w-full sm:w-auto"
              onClick={closeSrs}
            >
              Để sau
            </Button>
          </DialogFooter>
        )}
      </BloomDialogContent>
    </Dialog>
  );
};

export default SrsReviewModal;
