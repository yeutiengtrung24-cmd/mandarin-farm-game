import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { cn } from '@client/src/lib/utils';
import {
  MATCHING_CARDS,
  MATCHING_PAIRS,
  type GameResult,
  type MatchingCard,
} from './gameData';

interface MatchingGameProps {
  xp: number;
  onComplete: (result: GameResult) => void;
}

const MISMATCH_DELAY = 750;

export const MatchingGame: React.FC<MatchingGameProps> = ({ xp, onComplete }) => {
  const cards: MatchingCard[] = MATCHING_CARDS;
  const totalPairs = MATCHING_PAIRS;
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (matched.length !== totalPairs || completedRef.current) return;
    completedRef.current = true;
    onComplete({ correct: totalPairs, total: totalPairs, xp });
  }, [matched.length, totalPairs, xp, onComplete]);

  const handleCardClick = useCallback(
    (card: MatchingCard) => {
      if (locked || completedRef.current) return;
      if (flipped.length >= 2) return;
      if (matched.includes(card.pairId)) return;
      if (flipped.includes(card.key)) return;

      if (flipped.length === 0) {
        setFlipped([card.key]);
        return;
      }

      const firstCard = cards.find((item) => item.key === flipped[0]);
      if (!firstCard) {
        setFlipped([card.key]);
        return;
      }

      setMoves((value) => value + 1);

      if (firstCard.pairId === card.pairId) {
        setMatched((prev) =>
          prev.includes(card.pairId) ? prev : [...prev, card.pairId],
        );
        setFlipped([]);
        return;
      }

      setFlipped([firstCard.key, card.key]);
      setLocked(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setFlipped([]);
        setLocked(false);
      }, MISMATCH_DELAY);
    },
    [cards, flipped, locked, matched],
  );

  return (
    <div className="min-w-0 space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="chip chip-violet">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Đã ghép {matched.length}/{totalPairs} cặp
          </span>
          <span className="chip">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {moves} lượt lật
          </span>
        </div>
        <ProgressBar
          value={matched.length}
          max={totalPairs}
          tone="success"
          label="Số cặp đã ghép"
        />
      </div>

      <p className="text-sm font-medium leading-relaxed text-el-ink-soft">
        Lật hai thẻ để tìm cặp chữ Hán và nghĩa tiếng Việt tương ứng. Ghép đủ{' '}
        {totalPairs} cặp để nhận thưởng.
      </p>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {cards.map((card: MatchingCard) => {
          const isMatched = matched.includes(card.pairId);
          const isOpen = isMatched || flipped.includes(card.key);
          const stateLabel = isMatched
            ? 'đã ghép, đang mở'
            : isOpen
              ? 'đang mở'
              : 'đang úp';
          return (
            <button
              key={card.key}
              type="button"
              aria-label={`Thẻ ${card.content} ${stateLabel}`}
              aria-pressed={isOpen}
              disabled={isMatched}
              onClick={() => handleCardClick(card)}
              className={cn(
                'focus-ring relative flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-[16px] border-2 px-2 py-3 text-center transition-all duration-200 sm:min-h-[104px]',
                isMatched
                  ? 'border-status-success bg-status-success-soft text-el-ink'
                  : isOpen
                    ? 'border-el-accent bg-el-surface-solid text-el-ink shadow-[0_4px_0_var(--el-border)]'
                    : 'border-el-border-strong bg-el-surface-inset text-el-muted hover:-translate-y-0.5 hover:border-el-accent',
              )}
            >
              {isOpen ? (
                card.kind === 'hanzi' ? (
                  <span className="font-cn text-xl font-extrabold leading-none sm:text-2xl">
                    {card.content}
                  </span>
                ) : (
                  <span className="text-[12px] font-extrabold leading-snug sm:text-[13px]">
                    {card.content}
                  </span>
                )
              ) : (
                <Sparkles className="h-5 w-5 text-el-accent" aria-hidden="true" />
              )}
              {isMatched && (
                <Check
                  className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-status-success"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MatchingGame;
