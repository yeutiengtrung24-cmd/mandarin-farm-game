import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Gauge,
  Headphones,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';

import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { XpBurst } from '@client/src/components/bloom/XpBurst';
import { Button } from '@client/src/components/ui/button';
import { useSpeech } from '@client/src/hooks/useSpeech';
import {
  buildListeningQuestions,
  type ListeningQuestion,
} from '@client/src/data/lessons';
import { getBloomImage } from '@client/src/data/assets';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SPEED_OPTIONS = [1, 0.8];
const XP_PER_CORRECT = 6;
const XP_FINISH_BONUS = 10;

type OptionState = 'idle' | 'correct' | 'wrong' | 'muted';

interface WrongReviewItem {
  questionIndex: number;
  question: ListeningQuestion;
  chosen: number | null;
}

function getOptionClassName(state: OptionState): string {
  const base =
    'focus-ring flex min-h-[54px] w-full items-center gap-3 rounded-[16px] border-2 px-3.5 py-3 text-left text-[15px] font-bold leading-snug text-el-ink transition-[transform,box-shadow,border-color,background-color] duration-200 sm:px-4';
  if (state === 'correct') {
    return `${base} border-status-success bg-status-success-soft shadow-[0_3px_0_color-mix(in_srgb,var(--status-success)_40%,transparent)]`;
  }
  if (state === 'wrong') {
    return `${base} border-status-error bg-status-error-soft shadow-[0_3px_0_color-mix(in_srgb,var(--status-error)_36%,transparent)]`;
  }
  if (state === 'muted') {
    return `${base} border-el-border bg-el-surface-inset opacity-55`;
  }
  return `${base} border-el-border-strong bg-el-surface-solid shadow-[0_4px_0_var(--el-border)] hover:-translate-y-0.5 hover:border-el-accent hover:bg-el-surface-hover`;
}

function getLetterClassName(state: OptionState): string {
  const base =
    'font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold';
  if (state === 'correct') {
    return `${base} border-status-success bg-status-success text-el-surface-solid`;
  }
  if (state === 'wrong') {
    return `${base} border-status-error bg-status-error text-el-surface-solid`;
  }
  if (state === 'muted') {
    return `${base} border-el-border bg-el-surface-solid text-el-muted`;
  }
  return `${base} border-el-border-strong bg-el-surface-inset text-el-ink-soft`;
}

function getOptionState(
  optionIndex: number,
  correctIndex: number,
  selectedIndex: number | null,
): OptionState {
  if (selectedIndex === null) return 'idle';
  if (optionIndex === correctIndex) return 'correct';
  if (optionIndex === selectedIndex) return 'wrong';
  return 'muted';
}

const ListeningPage: React.FC = () => {
  const { awardXp } = useProgress();
  const { speak, stop, speakingText } = useSpeech();
  const questions = useMemo<ListeningQuestion[]>(
    () => buildListeningQuestions(6),
    [],
  );
  const total = questions.length;

  const [index, setIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    questions.map(() => null),
  );
  const [speedIndex, setSpeedIndex] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);
  const [answerBurst, setAnswerBurst] = useState<number>(0);
  const [finishBurst, setFinishBurst] = useState<number>(0);
  const [awardedXp, setAwardedXp] = useState<number>(0);
  const awardedRef = useRef<boolean>(false);

  const rate: number = SPEED_OPTIONS[speedIndex] ?? 1;
  const current: ListeningQuestion | undefined = questions[index];
  const selected: number | null = answers[index] ?? null;
  const answered: boolean = selected !== null;
  const isLast: boolean = index === total - 1;

  const correctCount = useMemo<number>(
    () =>
      questions.reduce(
        (count: number, question: ListeningQuestion, questionIndex: number) =>
          answers[questionIndex] === question.correctIndex ? count + 1 : count,
        0,
      ),
    [answers, questions],
  );

  const answeredCount = useMemo<number>(
    () => answers.filter((value: number | null) => value !== null).length,
    [answers],
  );

  const wrongItems = useMemo<WrongReviewItem[]>(
    () =>
      questions
        .map((question: ListeningQuestion, questionIndex: number) => ({
          questionIndex,
          question,
          chosen: answers[questionIndex] ?? null,
        }))
        .filter(
          (item: WrongReviewItem) => item.chosen !== item.question.correctIndex,
        ),
    [answers, questions],
  );

  const accuracy: number =
    total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const isSpeaking: boolean = Boolean(
    current && speakingText === current.audioText,
  );
  const isCorrect: boolean = Boolean(
    current && selected !== null && selected === current.correctIndex,
  );

  const playCurrent = useCallback(() => {
    if (!current) return;
    speak(current.audioText, { rate });
  }, [current, rate, speak]);

  const handleToggleSpeed = useCallback(() => {
    setSpeedIndex((prev: number) => (prev + 1) % SPEED_OPTIONS.length);
  }, []);

  const handleSelect = useCallback(
    (optionIndex: number) => {
      if (!current) return;
      if ((answers[index] ?? null) !== null) return;
      setAnswers((prev: Array<number | null>) => {
        const next = prev.slice();
        next[index] = optionIndex;
        return next;
      });
      if (optionIndex === current.correctIndex) {
        setAnswerBurst((prev: number) => prev + 1);
      }
    },
    [answers, current, index],
  );

  const finishRound = useCallback(() => {
    const xp = correctCount * XP_PER_CORRECT + XP_FINISH_BONUS;
    stop();
    setFinished(true);
    setAwardedXp(xp);
    setFinishBurst((prev: number) => prev + 1);
    if (awardedRef.current) return;
    awardedRef.current = true;
    awardXp(xp);
  }, [awardXp, correctCount, stop]);

  const handleNext = useCallback(() => {
    if (isLast) {
      finishRound();
      return;
    }
    stop();
    setIndex((prev: number) => prev + 1);
  }, [finishRound, isLast, stop]);

  const handleRestart = useCallback(() => {
    stop();
    setIndex(0);
    setAnswers(questions.map(() => null));
    setFinished(false);
    setAwardedXp(0);
    setAnswerBurst(0);
    setFinishBurst(0);
    awardedRef.current = false;
  }, [questions, stop]);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Luyện nghe"
        title="Nghe một chút, tiếng Trung sẽ quen dần"
        description="Mỗi câu chỉ có một từ tiếng Trung được đọc lên. Bạn nghe thật thoải mái rồi chọn nghĩa tiếng Việt đúng — nghe lại bao nhiêu lần cũng được."
        actions={
          <>
            <Button
              asChild
              className="btn-paper min-h-10 px-4 text-sm font-extrabold"
            >
              <Link to="/quiz/greetings">
                <Sparkles className="h-4 w-4" />
                Làm quiz nhanh
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper min-h-10 px-4 text-sm font-extrabold"
            >
              <Link to="/reading">
                <BookOpen className="h-4 w-4" />
                Luyện đọc
              </Link>
            </Button>
          </>
        }
      />

      {finished ? (
        <div className="space-y-5">
          <PaperCard
            tape="coral"
            className="paper-wash-accent rise relative overflow-hidden p-5 sm:p-7"
          >
            <XpBurst amount={awardedXp} trigger={finishBurst} />
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] border-2 border-el-border-strong bg-el-surface-solid shadow-[0_4px_0_var(--el-border)] sm:h-32 sm:w-32">
                <KitImage
                  src={getBloomImage('mascot-8', 'mascot-reading')}
                  alt="Mầm Mây mừng khi bạn hoàn thành bài luyện nghe"
                  width={256}
                  height={256}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="chip chip-accent">
                  <Trophy className="h-3.5 w-3.5" />
                  Hoàn thành luyện nghe
                </span>
                <h2 className="font-display mt-2 text-2xl font-extrabold leading-tight text-el-ink sm:text-3xl">
                  Nghe xong rồi, tai đã quen hơn một chút
                </h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-el-ink-soft">
                  Bạn trả lời đúng {correctCount}/{total} câu. Nghe lại những từ
                  chưa đúng một lần nữa là nhớ lâu hơn nhiều đó.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="paper-inset rounded-[14px] px-2 py-2.5 text-center">
                    <p className="tnum font-display text-lg font-extrabold text-el-ink sm:text-xl">
                      {correctCount}/{total}
                    </p>
                    <p className="text-[11px] font-bold text-el-ink-soft">
                      Câu đúng
                    </p>
                  </div>
                  <div className="paper-inset rounded-[14px] px-2 py-2.5 text-center">
                    <p className="tnum font-display text-lg font-extrabold text-el-ink sm:text-xl">
                      {accuracy}%
                    </p>
                    <p className="text-[11px] font-bold text-el-ink-soft">
                      Chính xác
                    </p>
                  </div>
                  <div className="paper-inset rounded-[14px] px-2 py-2.5 text-center">
                    <p className="tnum font-display text-lg font-extrabold text-el-ink sm:text-xl">
                      +{awardedXp} XP
                    </p>
                    <p className="text-[11px] font-bold text-el-ink-soft">
                      Đã nhận
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </PaperCard>

          {wrongItems.length > 0 ? (
            <PaperCard className="rise p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-el-accent-strong" />
                <h3 className="font-display text-lg font-extrabold text-el-ink">
                  Nghe lại những câu chưa đúng
                </h3>
              </div>
              <ul className="space-y-3">
                {wrongItems.map((item: WrongReviewItem) => (
                  <li
                    key={item.question.id}
                    className="paper-inset flex items-start gap-3 rounded-[16px] p-3 sm:p-4"
                  >
                    <span className="chip shrink-0">
                      Câu {item.questionIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-cn text-2xl font-extrabold leading-tight text-el-ink">
                        {item.question.answerHanzi}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-el-accent-strong">
                        {item.question.answerPinyin}
                      </p>
                      <p className="text-sm font-medium text-el-ink-soft">
                        {item.question.answerMeaning}
                      </p>
                      {item.chosen !== null &&
                        item.question.options[item.chosen] && (
                          <p className="mt-1.5 text-xs font-semibold text-status-error">
                            Bạn chọn: {item.question.options[item.chosen]}
                          </p>
                        )}
                    </div>
                    <SpeakButton
                      text={item.question.answerHanzi}
                      rate={rate}
                      label={`Nghe lại ${item.question.answerHanzi}`}
                    />
                  </li>
                ))}
              </ul>
            </PaperCard>
          ) : (
            <PaperCard className="rise p-5 text-center sm:p-6">
              <span className="chip chip-success mx-auto">
                <Sparkles className="h-3.5 w-3.5" />
                Đúng hết cả {total} câu
              </span>
              <p className="mt-2 text-sm font-medium text-el-ink-soft">
                Tuyệt lắm! Bạn có thể nghe lại từ đầu để luyện phản xạ nhanh
                hơn.
              </p>
            </PaperCard>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={handleRestart}
              className="btn-soft-paper min-h-11 px-5 text-sm font-extrabold"
            >
              <RotateCcw className="h-4 w-4" />
              Nghe lại từ đầu
            </Button>
            <Button
              asChild
              className="btn-paper min-h-11 px-5 text-sm font-extrabold"
            >
              <Link to="/reading">
                <BookOpen className="h-4 w-4" />
                Luyện đọc
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="btn-soft-paper min-h-11 px-5 text-sm font-extrabold"
            >
              <Link to="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                Về tổng quan
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {index === 0 && !answered && (
            <PaperCard
              variant="soft"
              tape="coral"
              className="paper-wash-accent rise flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[18px] border-2 border-el-border-strong bg-el-surface-solid shadow-[0_3px_0_var(--el-border)] sm:h-24 sm:w-24">
                <KitImage
                  src={getBloomImage('mascot-2', 'mascot-reading')}
                  alt="Mầm Mây đang lắng nghe"
                  width={192}
                  height={192}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-extrabold leading-snug text-el-ink">
                  Bạn sẽ nghe một từ tiếng Trung và chọn nghĩa tiếng Việt đúng.
                </p>
                <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                  Có thể nghe lại bao nhiêu lần tuỳ thích. Nghe chưa rõ thì đổi
                  tốc độ 0.8x cho chậm rãi nhé.
                </p>
              </div>
              <Button
                type="button"
                onClick={playCurrent}
                className="btn-paper min-h-11 shrink-0 px-5 text-sm font-extrabold"
              >
                <Volume2 className="h-4 w-4" />
                Bắt đầu nghe
              </Button>
            </PaperCard>
          )}

          {current && (
            <PaperCard tape="gold" className="relative p-4 sm:p-6 lg:p-7">
              <XpBurst amount={XP_PER_CORRECT} trigger={answerBurst} />
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="chip chip-accent">
                  <Headphones className="h-3.5 w-3.5" />
                  Câu {index + 1}/{total}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleToggleSpeed}
                  aria-label={`Đổi tốc độ đọc, hiện tại ${rate}x`}
                  className="btn-soft-paper min-h-10 px-4 text-xs font-extrabold"
                >
                  <Gauge className="h-4 w-4" />
                  Tốc độ {rate}x
                </Button>
              </div>

              <ProgressBar
                value={answeredCount}
                max={total}
                tone="accent"
                className="mt-4"
                label="Tiến độ luyện nghe"
              />

              <div className="mt-6 flex flex-col items-center gap-2.5">
                <div className="relative flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
                  {isSpeaking && (
                    <span
                      aria-hidden="true"
                      className="pulse-ring absolute inset-2 rounded-full border-2 border-el-accent"
                    />
                  )}
                  <button
                    type="button"
                    onClick={playCurrent}
                    aria-label="Phát âm thanh câu hỏi"
                    className={cn(
                      'focus-ring relative flex h-28 w-28 items-center justify-center rounded-full border-2 transition-[transform,box-shadow,border-color,background-color] duration-200 sm:h-32 sm:w-32',
                      isSpeaking
                        ? 'border-el-accent bg-el-accent-soft shadow-[0_5px_0_var(--el-accent)]'
                        : 'border-el-border-strong bg-el-surface-solid shadow-[0_5px_0_var(--el-border)] hover:-translate-y-0.5 hover:border-el-accent hover:bg-el-surface-hover',
                    )}
                  >
                    <Volume2
                      className={cn(
                        'h-11 w-11 text-el-ink sm:h-12 sm:w-12',
                        isSpeaking &&
                          'animate-pulse-soft text-el-accent-strong',
                      )}
                    />
                  </button>
                </div>
                <p className="text-sm font-bold text-el-ink-soft">
                  {isSpeaking ? 'Đang phát...' : 'Bấm để nghe'}
                </p>
                <p className="text-center text-xs font-semibold text-el-muted">
                  Có thể nghe lại tuỳ thích · Đổi tốc độ ở góc trên bên phải
                </p>
              </div>

              <h2 className="font-display mt-6 text-center text-xl font-extrabold leading-snug text-el-ink sm:text-2xl">
                {current.prompt}
              </h2>

              <div
                role="group"
                aria-label="Các lựa chọn nghĩa tiếng Việt"
                className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
              >
                {current.options.map((option: string, optionIndex: number) => {
                  const state = getOptionState(
                    optionIndex,
                    current.correctIndex,
                    selected,
                  );
                  const letter =
                    OPTION_LETTERS[optionIndex] ?? String(optionIndex + 1);
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={answered}
                      aria-label={`Đáp án ${letter}: ${option}`}
                      onClick={() => handleSelect(optionIndex)}
                      className={cn(
                        getOptionClassName(state),
                        answered && 'cursor-default',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={getLetterClassName(state)}
                      >
                        {letter}
                      </span>
                      <span className="min-w-0 flex-1 break-words">
                        {option}
                      </span>
                      {state === 'correct' && (
                        <Check
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 text-status-success"
                        />
                      )}
                      {state === 'wrong' && (
                        <X
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 text-status-error"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div className="rise paper-inset mt-5 rounded-[18px] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'chip',
                        isCorrect ? 'chip-success' : 'chip-error',
                      )}
                    >
                      {isCorrect ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                      {isCorrect ? 'Chính xác' : 'Chưa đúng'}
                    </span>
                    {!isCorrect && (
                      <span className="text-xs font-bold text-el-ink-soft">
                        Đáp án đúng: {current.answerMeaning}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-cn text-2xl font-extrabold leading-tight text-el-ink sm:text-3xl">
                        {current.answerHanzi}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-el-accent-strong sm:text-[15px]">
                        {current.answerPinyin}
                      </p>
                      <p className="text-sm font-medium text-el-ink-soft">
                        {current.answerMeaning}
                      </p>
                    </div>
                    <SpeakButton
                      text={current.answerHanzi}
                      rate={rate}
                      label={`Nghe lại ${current.answerHanzi}`}
                    />
                  </div>
                  <p className="mt-3 text-sm font-medium leading-relaxed text-el-ink-soft">
                    {current.explanation}
                  </p>
                  <div className="mt-4 flex justify-end">
                    <Button
                      type="button"
                      onClick={handleNext}
                      className="btn-paper min-h-11 px-5 text-sm font-extrabold"
                    >
                      {isLast ? 'Xem kết quả' : 'Câu tiếp theo'}
                      {isLast ? (
                        <Trophy className="h-4 w-4" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </PaperCard>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-el-muted">
            <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
            Mỗi câu đúng +{XP_PER_CORRECT} XP · hoàn thành cả bài +{XP_FINISH_BONUS}{' '}
            XP
          </div>
        </div>
      )}
    </div>
  );
};

export default ListeningPage;
