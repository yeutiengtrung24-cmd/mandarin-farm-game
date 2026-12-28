import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Headphones,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { Button } from '@client/src/components/ui/button';
import { useSpeech } from '@client/src/hooks/useSpeech';
import { cn } from '@client/src/lib/utils';
import {
  SPEED_SECONDS,
  type GameResult,
  type QuizMode,
  type QuizQuestion,
} from './gameData';

interface QuizGameProps {
  mode: QuizMode;
  questions: QuizQuestion[];
  xp: number;
  onComplete: (result: GameResult) => void;
}

export const QuizGame: React.FC<QuizGameProps> = ({
  mode,
  questions,
  xp,
  onComplete,
}) => {
  const total = questions.length;
  const isSpeed = mode === 'speed';
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [timeLeft, setTimeLeft] = useState(isSpeed ? SPEED_SECONDS : 0);
  const completedRef = useRef(false);
  const { speak } = useSpeech();

  const timedOut = isSpeed && timeLeft <= 0;

  useEffect(() => {
    if (!isSpeed || timedOut) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSpeed, timedOut]);

  useEffect(() => {
    if (!isSpeed || !timedOut || completedRef.current) return;
    completedRef.current = true;
    onComplete({ correct, total, xp, detail: 'Hết giờ' });
  }, [isSpeed, timedOut, correct, total, xp, onComplete]);

  const question: QuizQuestion | undefined = questions[index];
  if (!question) return null;
  const activeQuestion: QuizQuestion = question;

  const answered = selected !== null;
  const isCorrect = answered && selected === activeQuestion.correctIndex;

  const handleSelect = (optionIndex: number) => {
    if (selected !== null || completedRef.current) return;
    setSelected(optionIndex);
    if (optionIndex === activeQuestion.correctIndex) {
      setCorrect((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (selected === null || completedRef.current) return;
    if (index + 1 >= total) {
      completedRef.current = true;
      onComplete({ correct, total, xp });
      return;
    }
    setIndex((prev) => prev + 1);
    setSelected(null);
  };

  const renderPrompt = () => {
    if (mode === 'listening') {
      return (
        <div className="paper-inset flex flex-col items-center gap-3 px-4 py-5 text-center">
          <p className="text-sm font-bold text-el-ink-soft">
            Nghe phát âm rồi chọn đúng chữ Hán
          </p>
          <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft">
            <Headphones className="h-7 w-7 text-el-accent-strong" aria-hidden="true" />
          </span>
          <Button
            type="button"
            className="btn-paper min-h-11 px-4"
            onClick={() => speak(activeQuestion.audioText)}
            data-ai-section-type="button"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Nghe lại
          </Button>
        </div>
      );
    }
    if (mode === 'fill') {
      return (
        <div className="paper-inset flex flex-col items-center gap-2 px-4 py-5 text-center">
          <p className="text-sm font-bold text-el-ink-soft">
            Chọn từ điền vào chỗ trống
          </p>
          <p className="font-cn text-[22px] font-extrabold leading-relaxed text-el-ink sm:text-[26px]">
            {activeQuestion.promptSentence}
          </p>
        </div>
      );
    }
    return (
      <div className="paper-inset flex flex-col items-center gap-2 px-4 py-5 text-center">
        <p className="text-sm font-bold text-el-ink-soft">
          {mode === 'speed'
            ? 'Chọn nghĩa tiếng Việt đúng'
            : 'Chọn cách đọc pinyin đúng'}
        </p>
        <p className="font-cn text-[38px] font-extrabold leading-tight text-el-ink sm:text-[44px]">
          {activeQuestion.word.hanzi}
        </p>
        {mode === 'speed' && (
          <p className="text-xs font-semibold text-el-muted">
            Đồng hồ đang chạy — chọn thật nhanh nhé!
          </p>
        )}
      </div>
    );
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
            {isSpeed && (
              <span
                className={cn(
                  'chip tnum',
                  timeLeft <= 10 ? 'chip-error' : 'chip-violet',
                )}
                aria-label={`Thời gian còn lại ${timeLeft} giây`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {timeLeft}s
              </span>
            )}
          </div>
        </div>
        <ProgressBar
          value={answered ? index + 1 : index}
          max={total}
          tone="accent"
          label={`Tiến độ câu ${index + 1} trên ${total}`}
        />
        {isSpeed && (
          <ProgressBar
            value={timeLeft}
            max={SPEED_SECONDS}
            tone="gold"
            className="h-2"
            label="Thời gian còn lại"
          />
        )}
      </div>

      {renderPrompt()}

      <div
        className={cn(
          'grid gap-2.5',
          mode === 'speed' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2',
        )}
      >
        {activeQuestion.options.map((option: string, optionIndex: number) => {
          const showSuccess =
            answered && optionIndex === activeQuestion.correctIndex;
          const showError =
            answered &&
            selected === optionIndex &&
            optionIndex !== activeQuestion.correctIndex;
          return (
            <button
              key={`${activeQuestion.id}-${optionIndex}`}
              type="button"
              disabled={answered}
              onClick={() => handleSelect(optionIndex)}
              className={cn(
                'focus-ring flex min-h-12 items-center justify-center gap-2 rounded-[16px] border-2 px-3 py-3 text-center transition-all duration-200',
                showSuccess
                  ? 'border-status-success bg-status-success-soft text-el-ink'
                  : showError
                    ? 'border-status-error bg-status-error-soft text-el-ink'
                    : 'border-el-border-strong bg-el-surface-solid text-el-ink hover:-translate-y-0.5 hover:border-el-accent',
                answered && !showSuccess && !showError && 'opacity-60',
                mode === 'listening' || mode === 'fill'
                  ? 'font-cn text-xl font-extrabold'
                  : mode === 'pinyin'
                    ? 'font-display text-lg font-extrabold'
                    : 'text-sm font-extrabold',
              )}
            >
              {showSuccess && (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-status-success"
                  aria-hidden="true"
                />
              )}
              {showError && (
                <XCircle
                  className="h-4 w-4 shrink-0 text-status-error"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 break-words">{option}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          role="status"
          className={cn(
            'rise space-y-2 rounded-[16px] border-2 p-3 sm:p-4',
            isCorrect
              ? 'border-status-success bg-status-success-soft'
              : 'border-status-error bg-status-error-soft',
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('chip', isCorrect ? 'chip-success' : 'chip-error')}>
              {isCorrect ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isCorrect ? 'Chính xác!' : 'Chưa đúng rồi'}
            </span>
            {!isCorrect && (
              <span className="text-xs font-bold text-el-ink-soft">
                Đáp án đúng:{' '}
                {activeQuestion.options[activeQuestion.correctIndex]}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-cn text-lg font-extrabold text-el-ink">
              {activeQuestion.word.hanzi}
            </span>
            <span className="text-sm font-bold text-el-accent-strong">
              {activeQuestion.word.pinyin}
            </span>
            <span className="text-sm font-bold text-el-ink-soft">
              {activeQuestion.word.meaning}
            </span>
            <SpeakButton
              text={activeQuestion.word.hanzi}
              className="ml-auto h-9 w-9"
            />
          </div>
          {mode === 'fill' && (
            <div className="space-y-0.5 text-xs font-semibold text-el-ink-soft">
              <p className="font-cn text-sm font-extrabold text-el-ink">
                {activeQuestion.word.exampleHanzi}
              </p>
              <p>{activeQuestion.word.examplePinyin}</p>
              <p>{activeQuestion.word.exampleMeaning}</p>
            </div>
          )}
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

export default QuizGame;
