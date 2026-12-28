import React from 'react';
import { CheckCircle2, RotateCcw, Star } from 'lucide-react';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { XpBurst } from '@client/src/components/bloom/XpBurst';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import type { GameMeta } from '@client/src/data/gamification';
import type { GameResult } from './gameData';

interface GameSummaryProps {
  game: GameMeta;
  result: GameResult;
  burstTrigger: number;
  onReplay: () => void;
  onClose: () => void;
}

function getSummaryLine(game: GameMeta, result: GameResult): string {
  if (game.id === 'matching') {
    return `Bạn đã ghép đủ ${result.total} cặp chữ Hán với nghĩa tiếng Việt.`;
  }
  if (game.id === 'sentence') {
    return `Bạn xếp đúng ${result.correct}/${result.total} câu tiếng Trung.`;
  }
  if (result.detail === 'Hết giờ') {
    return `Hết giờ! Bạn trả lời đúng ${result.correct}/${result.total} câu.`;
  }
  return `Bạn trả lời đúng ${result.correct}/${result.total} câu.`;
}

export const GameSummary: React.FC<GameSummaryProps> = ({
  game,
  result,
  burstTrigger,
  onReplay,
  onClose,
}) => {
  const percent =
    result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
  const heading =
    percent >= 80
      ? 'Tuyệt vời! Bạn làm rất tốt'
      : percent >= 50
        ? 'Làm tốt lắm!'
        : 'Cố thêm chút nữa nhé!';
  const mascotKey =
    percent >= 80 ? 'mascot-5' : percent >= 50 ? 'mascot-8' : 'mascot-12';
  const scoreLabel =
    game.id === 'matching'
      ? `Đã ghép ${result.correct}/${result.total} cặp`
      : `Đúng ${result.correct}/${result.total} câu`;

  return (
    <div className="rise min-w-0 space-y-4">
      <PaperCard variant="soft" className="paper-wash-accent p-4 sm:p-5">
        <XpBurst amount={result.xp} trigger={burstTrigger} />
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-el-border-strong bg-el-surface-solid">
            <KitImage
              src={getBloomImage(mascotKey, 'mascot-reading')}
              alt="Mầm Mây ăn mừng"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-display text-xl font-extrabold leading-tight text-el-ink">
              {heading}
            </p>
            <p className="text-sm font-semibold text-el-ink-soft">
              {getSummaryLine(game, result)}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="chip chip-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {scoreLabel}
              </span>
              <span className="chip chip-violet tnum">{percent}%</span>
              <span className="stamp">
                <Star
                  className="h-3.5 w-3.5 text-[var(--yt-gold)]"
                  aria-hidden="true"
                />
                <span className="tnum">+{result.xp} XP</span>
              </span>
            </div>
          </div>
        </div>
      </PaperCard>
      <p className="text-center text-xs font-semibold text-el-muted">
        +{result.xp} XP đã được cộng vào tiến độ học của bạn.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button
          type="button"
          className="btn-paper min-h-11 px-5"
          onClick={onReplay}
          data-ai-section-type="button"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Chơi lại
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="btn-soft-paper min-h-11 px-5"
          onClick={onClose}
          data-ai-section-type="button"
        >
          Đóng
        </Button>
      </div>
    </div>
  );
};

export default GameSummary;
