import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eraser,
  XCircle,
} from 'lucide-react';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import { cn } from '@client/src/lib/utils';
import { SENTENCE_CHALLENGES, type GameResult } from './gameData';

interface SentenceGameProps {
  xp: number;
  onComplete: (result: GameResult) => void;
}

function normalizeSentence(value: string): string {
  return value.replace(/\s+/gu, '');
}

export const SentenceGame: React.FC<SentenceGameProps> = ({ xp, onComplete }) => {
  const challenges = SENTENCE_CHALLENGES;
  const total = challenges.length;
  const [index, setIndex] = useState(0);
  const [chosenIndices, setChosenIndices] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correct, setCorrect] = useState(0);
  const completedRef = useRef(false);

  const challenge = challenges[index];
  if (!challenge) return null;
  const { puzzle, shuffledTokens } = challenge;
  const selectedTokens: string[] = chosenIndices.map(
    (tokenIndex) => shuffledTokens[tokenIndex],
  );
  const allUsed = chosenIndices.length === shuffledTokens.length;

  const handlePickToken = (tokenIndex: number) => {
    if (checked || completedRef.current) return;
    if (chosenIndices.includes(tokenIndex)) return;
    setChosenIndices((prev) => [...prev, tokenIndex]);
  };

  const handleRemoveToken = (position: number) => {
    if (checked || completedRef.current) return;
    setChosenIndices((prev) => prev.filter((_, i) => i !== position));
  };

  const handleClear = () => {
    if (checked || completedRef.current) return;
    setChosenIndices([]);
  };

  const handleCheck = () => {
    if (checked || !allUsed || completedRef.current) return;
    const answerText = normalizeSentence(selectedTokens.join(''));
    const right = answerText === normalizeSentence(puzzle.answer);
    setIsCorrect(right);
    setChecked(true);
    if (right) setCorrect((prev) => prev + 1);
  };

  const handleNext = () => {
    if (!checked || completedRef.current) return;
    if (index + 1 >= total) {
      completedRef.current = true;
      onComplete({ correct, total, xp });
      return;
    }
    setIndex((prev) => prev + 1);
    setChosenIndices([]);
    setChecked(false);
    setIsCorrect(false);
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="chip chip-accent">
            Câu {index + 1}/{total}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-success">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Đúng {correct}
            </span>
            <span className="chip chip-violet tnum">
              Đã chọn {chosenIndices.length}/{shuffledTokens.length}
            </span>
          </div>
        </div>
        <ProgressBar
          value={checked ? index + 1 : index}
          max={total}
          tone="accent"
          label={`Tiến độ câu ${index + 1} trên ${total}`}
        />
      </div>

      <div className="paper-inset flex flex-col items-center gap-1.5 px-4 py-4 text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
          Nghĩa tiếng Việt
        </p>
        <p className="text-base font-extrabold leading-relaxed text-el-ink sm:text-lg">
          {puzzle.meaning}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
            Câu trả lời của bạn
          </p>
          <Button
            type="button"
            variant="secondary"
            className="btn-soft-paper min-h-10 px-3 text-xs"
            onClick={handleClear}
            disabled={checked || chosenIndices.length === 0}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Xoá chọn
          </Button>
        </div>
        <div
          className={cn(
            'flex min-h-[64px] flex-wrap items-center gap-2 rounded-[16px] border-2 border-dashed p-2.5',
            checked
              ? isCorrect
                ? 'border-status-success bg-status-success-soft'
                : 'border-status-error bg-status-error-soft'
              : 'border-el-border-strong bg-el-surface-inset',
          )}
        >
          {selectedTokens.length === 0 ? (
            <span className="px-1 text-sm font-semibold text-el-muted">
              Chạm vào các mảnh từ bên dưới để xếp câu nhé.
            </span>
          ) : (
            chosenIndices.map((tokenIndex: number, position: number) => {
              const token = shuffledTokens[tokenIndex];
              return (
                <button
                  key={`${token}-${position}`}
                  type="button"
                  onClick={() => handleRemoveToken(position)}
                  disabled={checked}
                  className="focus-ring font-cn inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-el-border-strong bg-el-surface-solid px-3 text-base font-extrabold text-el-ink transition-transform hover:-translate-y-0.5 disabled:cursor-default disabled:opacity-80"
                >
                  {token}
                </button>
              );
            })
          )}
        </div>
      </div>

      {!checked && (
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
            Các mảnh từ
          </p>
          <div className="flex flex-wrap gap-2">
            {shuffledTokens.map((token: string, tokenIndex: number) => {
              if (chosenIndices.includes(tokenIndex)) return null;
              return (
                <button
                  key={`${token}-${tokenIndex}`}
                  type="button"
                  onClick={() => handlePickToken(tokenIndex)}
                  className="focus-ring font-cn inline-flex min-h-11 items-center rounded-[14px] border-2 border-el-border-strong bg-el-surface-solid px-3.5 text-lg font-extrabold text-el-ink shadow-[0_3px_0_var(--el-border)] transition-transform hover:-translate-y-0.5 hover:border-el-accent"
                >
                  {token}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!checked && (
        <div className="flex justify-end">
          <Button
            type="button"
            className="btn-paper min-h-11 px-5"
            onClick={handleCheck}
            disabled={!allUsed}
            data-ai-section-type="button"
          >
            Kiểm tra
          </Button>
        </div>
      )}

      {checked && (
        <div
          role="status"
          className={cn(
            'rise space-y-2 rounded-[16px] border-2 p-3 sm:p-4',
            isCorrect
              ? 'border-status-success bg-status-success-soft'
              : 'border-status-error bg-status-error-soft',
          )}
        >
          <span className={cn('chip', isCorrect ? 'chip-success' : 'chip-error')}>
            {isCorrect ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isCorrect ? 'Chính xác!' : 'Chưa đúng rồi'}
          </span>
          <p className="font-cn text-lg font-extrabold text-el-ink">
            {puzzle.answer}
          </p>
          <p className="text-sm font-bold text-el-accent-strong">
            {puzzle.pinyin}
          </p>
          <div className="flex justify-end">
            <Button
              type="button"
              className="btn-paper min-h-11 px-4"
              onClick={handleNext}
              data-ai-section-type="button"
            >
              Câu tiếp theo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentenceGame;
