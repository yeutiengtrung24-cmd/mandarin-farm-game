import React, { useCallback, useRef, useState } from 'react';
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/bloom/BloomDialog';
import type { GameId, GameMeta } from '@client/src/data/gamification';
import { useProgress } from '@client/src/state/ProgressContext';
import {
  FILL_QUESTIONS,
  LISTENING_QUESTIONS,
  PINYIN_QUESTIONS,
  SPEED_QUESTIONS,
  type GameResult,
} from './gameData';
import { GAME_ICON_MAP } from './gameIcons';
import { MatchingGame } from './MatchingGame';
import { QuizGame } from './QuizGame';
import { SentenceGame } from './SentenceGame';
import { GameSummary } from './GameSummary';

interface GamePlayerProps {
  game: GameMeta;
  onClose: () => void;
  onFinished?: (gameId: GameId) => void;
}

export const GamePlayer: React.FC<GamePlayerProps> = ({
  game,
  onClose,
  onFinished,
}) => {
  const { awardXp } = useProgress();
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const awardedRef = useRef(false);

  const handleComplete = useCallback(
    (nextResult: GameResult) => {
      if (awardedRef.current) return;
      awardedRef.current = true;
      setResult(nextResult);
      setBurstTrigger((value) => value + 1);
      awardXp(nextResult.xp);
      onFinished?.(game.id);
    },
    [awardXp, game.id, onFinished],
  );

  const handleReplay = useCallback(() => {
    awardedRef.current = false;
    setResult(null);
    setRound((value) => value + 1);
  }, []);

  const renderGame = () => {
    switch (game.id) {
      case 'matching':
        return (
          <MatchingGame
            key={`matching-${round}`}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
      case 'listening':
        return (
          <QuizGame
            key={`listening-${round}`}
            mode="listening"
            questions={LISTENING_QUESTIONS}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
      case 'speed':
        return (
          <QuizGame
            key={`speed-${round}`}
            mode="speed"
            questions={SPEED_QUESTIONS}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
      case 'pinyin':
        return (
          <QuizGame
            key={`pinyin-${round}`}
            mode="pinyin"
            questions={PINYIN_QUESTIONS}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
      case 'sentence':
        return (
          <SentenceGame
            key={`sentence-${round}`}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
      case 'fill':
      default:
        return (
          <QuizGame
            key={`fill-${round}`}
            mode="fill"
            questions={FILL_QUESTIONS}
            xp={game.xp}
            onComplete={handleComplete}
          />
        );
    }
  };

  const GameIcon = GAME_ICON_MAP[game.id];

  return (
    <>
      <DialogHeader className="min-w-0 pr-8 text-left">
        <DialogTitle className="font-display flex items-center gap-2 text-xl font-extrabold leading-tight text-el-ink">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft">
            <GameIcon className="h-4 w-4 text-el-accent-strong" aria-hidden="true" />
          </span>
          {game.title}
        </DialogTitle>
        <DialogDescription className="text-sm font-semibold text-el-ink-soft">
          {game.subtitle} · +{game.xp} XP
        </DialogDescription>
      </DialogHeader>

      {result ? (
        <GameSummary
          game={game}
          result={result}
          burstTrigger={burstTrigger}
          onReplay={handleReplay}
          onClose={onClose}
        />
      ) : (
        renderGame()
      )}
    </>
  );
};

export default GamePlayer;
