import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BookMarked,
  BookOpenCheck,
  Check,
  Clock3,
  Headphones,
  ListChecks,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';

import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { XpBurst } from '@client/src/components/bloom/XpBurst';
import { Button } from '@client/src/components/ui/button';
import { Switch } from '@client/src/components/ui/switch';
import { useSpeech } from '@client/src/hooks/useSpeech';
import {
  READING_PASSAGES,
  getReading,
  type ReadingParagraph,
  type ReadingPassage,
  type ReadingQuestion,
} from '@client/src/data/reading';
import { getBloomImage } from '@client/src/data/assets';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

type OptionState = 'idle' | 'correct' | 'wrong' | 'muted';

function getOptionClassName(state: OptionState): string {
  const base =
    'focus-ring flex min-h-[48px] w-full items-center gap-2.5 rounded-[14px] border-2 px-3 py-2 text-left text-sm font-bold leading-snug text-el-ink transition-[transform,box-shadow,border-color,background-color] duration-200 sm:px-3.5';
  if (state === 'correct') {
    return `${base} border-status-success bg-status-success-soft shadow-[0_3px_0_color-mix(in_srgb,var(--status-success)_40%,transparent)]`;
  }
  if (state === 'wrong') {
    return `${base} border-status-error bg-status-error-soft shadow-[0_3px_0_color-mix(in_srgb,var(--status-error)_36%,transparent)]`;
  }
  if (state === 'muted') {
    return `${base} border-el-border bg-el-surface-inset opacity-55`;
  }
  return `${base} border-el-border-strong bg-el-surface-solid shadow-[0_3px_0_var(--el-border)] hover:-translate-y-0.5 hover:border-el-accent hover:bg-el-surface-hover`;
}

function getLetterClassName(state: OptionState): string {
  const base =
    'font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold';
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

const ReadingPage: React.FC = () => {
  const { progress, completeReading } = useProgress();
  const { speak, stop, speakingText } = useSpeech();

  const [passageId, setPassageId] = useState<string>(
    READING_PASSAGES[0]?.id ?? '',
  );
  const passage: ReadingPassage = useMemo<ReadingPassage>(
    () => getReading(passageId),
    [passageId],
  );

  const [showPinyin, setShowPinyin] = useState<boolean>(true);
  const [showMeaning, setShowMeaning] = useState<boolean>(true);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [burstTrigger, setBurstTrigger] = useState<number>(0);
  const [burstXp, setBurstXp] = useState<number>(0);
  const completeGuardRef = useRef<boolean>(false);

  useEffect(() => {
    setAnswers({});
    setBurstTrigger(0);
    setBurstXp(0);
    completeGuardRef.current = false;
    stop();
  }, [passage.id, stop]);

  const isCompleted: boolean = progress.completedReadings.includes(passage.id);

  const fullText = useMemo<string>(
    () =>
      passage.paragraphs
        .map((paragraph: ReadingParagraph) => paragraph.hanzi)
        .join('。'),
    [passage],
  );
  const isSpeakingAll: boolean =
    fullText.length > 0 && speakingText === fullText;

  const answeredCount = useMemo<number>(
    () =>
      passage.questions.reduce(
        (count: number, question: ReadingQuestion) =>
          answers[question.id] !== undefined ? count + 1 : count,
        0,
      ),
    [answers, passage.questions],
  );

  const correctCount = useMemo<number>(
    () =>
      passage.questions.reduce(
        (count: number, question: ReadingQuestion) =>
          answers[question.id] === question.correctIndex ? count + 1 : count,
        0,
      ),
    [answers, passage.questions],
  );

  const totalQuestions: number = passage.questions.length;
  const allAnswered: boolean =
    totalQuestions > 0 && answeredCount === totalQuestions;

  const handleSpeakAll = useCallback(() => {
    if (!fullText) return;
    speak(fullText, { rate: 0.88 });
  }, [fullText, speak]);

  const handleSelectAnswer = useCallback(
    (questionId: string, optionIndex: number) => {
      setAnswers((prev: Record<string, number>) => {
        if (prev[questionId] !== undefined) return prev;
        return { ...prev, [questionId]: optionIndex };
      });
    },
    [],
  );

  const handleResetQuestions = useCallback(() => {
    setAnswers({});
  }, []);

  const handleComplete = useCallback(() => {
    if (completeGuardRef.current) return;
    completeGuardRef.current = true;
    const firstTime = completeReading(passage.id, passage.xp);
    if (!firstTime) return;
    setBurstXp(passage.xp);
    setBurstTrigger((prev: number) => prev + 1);
    toast.success(`Đã hoàn thành bài đọc! +${passage.xp} XP`);
  }, [completeReading, passage.id, passage.xp]);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Luyện đọc"
        title="Đọc chậm thôi, hiểu là được rồi"
        description="Ba bài đọc ngắn kèm pinyin, nghĩa tiếng Việt và câu hỏi kiểm tra hiểu bài. Cứ đọc chậm, nghe phát âm từng đoạn rồi trả lời thật thoải mái nhé."
        actions={
          <Button
            asChild
            variant="ghost"
            className="btn-soft-paper min-h-10 px-4 text-sm font-extrabold"
          >
            <Link to="/listening">
              <Headphones className="h-4 w-4" />
              Luyện nghe
            </Link>
          </Button>
        }
      />

      <div
        role="group"
        aria-label="Chọn bài đọc"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
      >
        {READING_PASSAGES.map((item: ReadingPassage, itemIndex: number) => {
          const active = item.id === passage.id;
          const done = progress.completedReadings.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPassageId(item.id)}
              className={cn(
                'focus-ring flex min-h-[84px] w-full flex-col items-start gap-1.5 rounded-[18px] border-2 p-3.5 text-left transition-[transform,box-shadow,border-color,background-color] duration-200 sm:p-4',
                active
                  ? 'paper-wash-accent border-el-accent-strong shadow-[0_5px_0_var(--el-accent)]'
                  : 'border-el-border-strong bg-el-surface-solid shadow-[0_4px_0_var(--el-border)] hover:-translate-y-0.5 hover:border-el-accent',
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
                  Bài {itemIndex + 1}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="chip chip-violet">{item.level}</span>
                  {done && (
                    <span className="chip chip-success">
                      <Check className="h-3 w-3" />
                      Đã xong
                    </span>
                  )}
                </span>
              </span>
              <span className="font-display text-sm font-extrabold leading-snug text-el-ink sm:text-[15px]">
                {item.title}
              </span>
              <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-el-ink-soft">
                <Clock3 className="h-3 w-3" />
                {item.minutes} phút
                <Star className="ml-1 h-3 w-3 text-[var(--yt-gold)]" />
                +{item.xp} XP
              </span>
            </button>
          );
        })}
      </div>

      <PaperCard tape="gold" className="rise mt-5 overflow-hidden p-0">
        <div className="relative h-44 w-full overflow-hidden border-b-2 border-el-border bg-el-surface-inset sm:h-60 lg:h-72">
          <KitImage
            src={getBloomImage(passage.cover)}
            alt={`Minh hoạ bài đọc ${passage.title}`}
            width={1200}
            height={600}
            sizes="(min-width: 1024px) 960px, 100vw"
            className="h-full w-full"
          />
        </div>

        <div className="p-4 sm:p-6 lg:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-violet">{passage.level}</span>
            <span className="chip">
              <Clock3 className="h-3.5 w-3.5" />
              {passage.minutes} phút đọc
            </span>
            <span className="chip chip-accent">
              <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
              +{passage.xp} XP
            </span>
            {isCompleted && (
              <span className="chip chip-success">
                <Check className="h-3.5 w-3.5" />
                Đã hoàn thành
              </span>
            )}
          </div>

          <h1 className="font-display mt-3 text-2xl font-extrabold leading-tight text-el-ink sm:text-3xl">
            {passage.title}
          </h1>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
            {passage.subtitle}
          </p>

          <div className="mt-4 flex flex-col gap-3 rounded-[16px] border border-el-border bg-el-surface-inset px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <div className="flex items-center gap-2">
                <Switch
                  id="reading-show-pinyin"
                  checked={showPinyin}
                  onCheckedChange={setShowPinyin}
                  aria-label="Hiện pinyin"
                />
                <label
                  htmlFor="reading-show-pinyin"
                  className="cursor-pointer text-sm font-bold text-el-ink"
                >
                  Hiện pinyin
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="reading-show-meaning"
                  checked={showMeaning}
                  onCheckedChange={setShowMeaning}
                  aria-label="Hiện nghĩa tiếng Việt"
                />
                <label
                  htmlFor="reading-show-meaning"
                  className="cursor-pointer text-sm font-bold text-el-ink"
                >
                  Hiện nghĩa tiếng Việt
                </label>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={handleSpeakAll}
              aria-label="Nghe đọc cả bài"
              className="btn-soft-paper min-h-10 shrink-0 px-4 text-xs font-extrabold"
            >
              <Volume2
                className={cn('h-4 w-4', isSpeakingAll && 'animate-pulse-soft')}
              />
              {isSpeakingAll ? 'Đang đọc...' : 'Nghe cả bài'}
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {passage.paragraphs.map(
              (paragraph: ReadingParagraph, paragraphIndex: number) => (
                <div
                  key={`${passage.id}-p${paragraphIndex + 1}`}
                  className="paper-inset rounded-[18px] p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <p className="font-cn min-w-0 flex-1 break-words text-lg font-medium leading-relaxed text-el-ink sm:text-xl">
                      {paragraph.hanzi}
                    </p>
                    <SpeakButton
                      text={paragraph.hanzi}
                      label={`Nghe đoạn ${paragraphIndex + 1}`}
                    />
                  </div>
                  {showPinyin && (
                    <p className="mt-2 break-words text-sm font-semibold leading-relaxed text-el-accent-strong sm:text-[15px]">
                      {paragraph.pinyin}
                    </p>
                  )}
                  {showMeaning && (
                    <p className="mt-2 break-words text-sm font-medium leading-relaxed text-el-ink-soft sm:text-[15px]">
                      {paragraph.meaning}
                    </p>
                  )}
                </div>
              ),
            )}
          </div>

          <div className="mt-5">
            <h3 className="font-display flex items-center gap-2 text-base font-extrabold text-el-ink">
              <BookMarked className="h-4 w-4 text-el-accent-strong" />
              Từ vựng trong bài
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {passage.vocab.map((word) => (
                <span key={word.hanzi} className="chip gap-1.5">
                  <span className="font-cn text-sm font-extrabold text-el-ink">
                    {word.hanzi}
                  </span>
                  <span className="text-el-accent-strong">{word.pinyin}</span>
                  <span className="text-el-ink-soft">{word.meaning}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </PaperCard>

      <PaperCard tape="violet" className="rise mt-5 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0">
            <span className="chip chip-violet">
              <ListChecks className="h-3.5 w-3.5" />
              Kiểm tra hiểu bài
            </span>
            <h2 className="font-display mt-2 text-xl font-extrabold leading-snug text-el-ink sm:text-2xl">
              {totalQuestions} câu hỏi nhỏ cho bài đọc
            </h2>
            <p className="mt-1 text-xs font-semibold text-el-ink-soft">
              Đã trả lời {answeredCount}/{totalQuestions} câu
            </p>
          </div>
          {answeredCount > 0 && !allAnswered && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleResetQuestions}
              className="btn-soft-paper min-h-10 shrink-0 px-4 text-xs font-extrabold"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại câu hỏi
            </Button>
          )}
        </div>

        <div className="space-y-3.5">
          {passage.questions.map(
            (question: ReadingQuestion, questionIndex: number) => {
              const chosen: number | undefined = answers[question.id];
              const selectedIndex: number | null =
                chosen === undefined ? null : chosen;
              const answered: boolean = selectedIndex !== null;
              const isCorrect: boolean = selectedIndex === question.correctIndex;
              return (
                <div
                  key={question.id}
                  className="paper-inset rounded-[18px] p-3.5 sm:p-5"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="chip chip-accent shrink-0">
                      Câu {questionIndex + 1}
                    </span>
                    <p className="font-cn min-w-0 flex-1 break-words text-base font-extrabold leading-snug text-el-ink sm:text-lg">
                      {question.prompt}
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label={`Lựa chọn cho câu ${questionIndex + 1}`}
                    className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5"
                  >
                    {question.options.map(
                      (option: string, optionIndex: number) => {
                        const state = getOptionState(
                          optionIndex,
                          question.correctIndex,
                          selectedIndex,
                        );
                        const letter =
                          OPTION_LETTERS[optionIndex] ??
                          String(optionIndex + 1);
                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={answered}
                            aria-label={`Đáp án ${letter}: ${option}`}
                            onClick={() =>
                              handleSelectAnswer(question.id, optionIndex)
                            }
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
                                className="h-4 w-4 shrink-0 text-status-success"
                              />
                            )}
                            {state === 'wrong' && (
                              <X
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 text-status-error"
                              />
                            )}
                          </button>
                        );
                      },
                    )}
                  </div>
                  {answered && (
                    <div
                      className={cn(
                        'rise mt-3 rounded-[14px] border-2 px-3 py-2.5 sm:px-4',
                        isCorrect
                          ? 'border-status-success bg-status-success-soft'
                          : 'border-status-error bg-status-error-soft',
                      )}
                    >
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
                            Đáp án đúng:{' '}
                            {question.options[question.correctIndex]}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm font-medium leading-relaxed text-el-ink-soft">
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            },
          )}
        </div>

        {allAnswered && (
          <div className="relative mt-4">
            <XpBurst amount={burstXp || passage.xp} trigger={burstTrigger} />
            <div className="paper-wash-accent rise flex flex-col gap-3 rounded-[18px] border-2 border-el-border-strong p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <span className="chip chip-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  Đã trả lời xong {totalQuestions} câu
                </span>
                <p className="font-display mt-2 text-xl font-extrabold leading-snug text-el-ink">
                  Bạn trả lời đúng {correctCount}/{totalQuestions} câu
                </p>
                <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                  {isCompleted
                    ? 'Bài đọc này đã được ghi vào nhật ký học tập của bạn.'
                    : `Hoàn thành bài đọc để nhận +${passage.xp} XP nhé.`}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleResetQuestions}
                  className="btn-soft-paper min-h-11 px-4 text-sm font-extrabold"
                >
                  <RotateCcw className="h-4 w-4" />
                  Làm lại câu hỏi
                </Button>
                {isCompleted ? (
                  <Button
                    type="button"
                    disabled
                    className="btn-soft-paper min-h-11 px-5 text-sm font-extrabold"
                  >
                    <Check className="h-4 w-4" />
                    Đã hoàn thành
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleComplete}
                    className="btn-paper min-h-11 px-5 text-sm font-extrabold"
                  >
                    <BookOpenCheck className="h-4 w-4" />
                    Hoàn thành bài đọc
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </PaperCard>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-el-muted">
        <Star className="h-3.5 w-3.5 text-[var(--yt-gold)]" />
        Hoàn thành mỗi bài đọc để tích thêm XP và giữ chuỗi ngày học
      </div>
    </div>
  );
};

export default ReadingPage;
