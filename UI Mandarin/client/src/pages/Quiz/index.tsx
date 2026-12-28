import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';

import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { XpBurst } from '@client/src/components/bloom/XpBurst';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import {
  buildQuizQuestions,
  getLesson,
  type QuizQuestion,
} from '@client/src/data/lessons';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

interface AnswerRecord {
  questionId: string;
  selectedIndex: number;
  correct: boolean;
}

interface QuizResult {
  correct: number;
  total: number;
  percent: number;
  xp: number;
  newBest: boolean;
}

interface KindMeta {
  label: string;
  chipClass: string;
}

const KIND_META: Record<QuizQuestion['kind'], KindMeta> = {
  meaning: { label: 'Nghĩa tiếng Việt', chipClass: 'chip chip-accent' },
  pinyin: { label: 'Pinyin', chipClass: 'chip chip-violet' },
  example: { label: 'Điền từ vào câu', chipClass: 'chip' },
  audio: { label: 'Nghe và chọn', chipClass: 'chip' },
};

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const QUIZ_DESCRIPTION =
  'Chọn một đáp án. Đúng hoá xanh kèm burst XP, sai hoá đỏ kèm gợi ý — bạn luôn chủ động bấm câu tiếp theo.';

const QuizPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId?: string }>();
  const lesson = useMemo(() => getLesson(lessonId), [lessonId]);
  const questions = useMemo(
    () => buildQuizQuestions(lesson.id),
    [lesson.id],
  );
  const total = questions.length;
  const { progress, recordQuiz } = useProgress();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const recordedRef = useRef(false);

  const resetQuiz = useCallback(() => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setAnswers([]);
    setFinished(false);
    setBurstTrigger(0);
    setResult(null);
    recordedRef.current = false;
  }, []);

  useEffect(() => {
    resetQuiz();
  }, [lesson.id, resetQuiz]);

  const safeIndex = Math.min(
    Math.max(currentIndex, 0),
    Math.max(total - 1, 0),
  );
  const question: QuizQuestion | undefined = questions[safeIndex];
  const answered = selectedIndex !== null;
  const isLastQuestion = safeIndex >= total - 1;

  const handleSelect = useCallback(
    (optionIndex: number) => {
      if (!question || selectedIndex !== null) return;
      const isCorrect = optionIndex === question.correctIndex;
      setSelectedIndex(optionIndex);
      setAnswers((prev: AnswerRecord[]) => [
        ...prev,
        {
          questionId: question.id,
          selectedIndex: optionIndex,
          correct: isCorrect,
        },
      ]);
      if (isCorrect) {
        setBurstTrigger((value: number) => value + 1);
      }
    },
    [question, selectedIndex],
  );

  const handleNext = () => {
    if (selectedIndex === null || isLastQuestion) return;
    setCurrentIndex((value: number) => Math.min(value + 1, total - 1));
    setSelectedIndex(null);
  };

  const handleFinish = () => {
    if (recordedRef.current) return;
    const correctCount = answers.filter(
      (item: AnswerRecord) => item.correct,
    ).length;
    recordedRef.current = true;
    const payload = recordQuiz(lesson.id, correctCount, total);
    setResult({
      correct: correctCount,
      total,
      percent: payload.percent,
      xp: payload.xp,
      newBest: payload.newBest,
    });
    setFinished(true);
  };

  const pageHeader = (
    <PageHeader
      eyebrow={`${lesson.hsk} · Quiz`}
      title={`Kiểm tra nhanh: ${lesson.title}`}
      description={QUIZ_DESCRIPTION}
      backTo={`/lesson/${lesson.id}`}
      backLabel="Về bài học"
      actions={
        <Button asChild variant="outline" className="btn-soft-paper min-h-10">
          <Link to={`/lesson/${lesson.id}`}>
            <BookOpen className="h-4 w-4" />
            Học lại bài
          </Link>
        </Button>
      }
    />
  );

  const resultCorrect =
    result?.correct ??
    answers.filter((item: AnswerRecord) => item.correct).length;
  const accuracy =
    result?.percent ??
    Math.round((resultCorrect / Math.max(total, 1)) * 100);
  const xpEarned = result?.xp ?? resultCorrect * 10;
  const bestPercent = progress.quizBest[lesson.id] ?? accuracy;
  const wrongItems = answers
    .filter((item: AnswerRecord) => !item.correct)
    .map((item: AnswerRecord) => ({
      answer: item,
      question: questions.find(
        (candidate: QuizQuestion) => candidate.id === item.questionId,
      ),
    }))
    .filter(
      (
        entry,
      ): entry is { answer: AnswerRecord; question: QuizQuestion } =>
        Boolean(entry.question),
    );

  if (finished) {
    const summaryHeading =
      accuracy >= 80
        ? 'Tuyệt vời!'
        : accuracy >= 50
          ? 'Khá lắm!'
          : 'Luyện thêm chút nhé!';
    const mascotKey = accuracy >= 80 ? 'mascot-8' : 'mascot-5';
    const summaryNote =
      accuracy >= 80
        ? 'Bạn nắm bài rất chắc. Tiếp tục giữ phong độ này nhé!'
        : accuracy >= 50
          ? 'Bạn đã nhớ được phần lớn từ vựng. Xem lại vài câu sai rồi thử lại nhé.'
          : 'Không sao đâu — học lại từ vựng rồi làm lại quiz, bạn sẽ tiến bộ nhanh thôi.';

    return (
      <div className="mx-auto w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {pageHeader}

        <div className="flex flex-col gap-6">
          <PaperCard tape="gold" className="rise overflow-visible p-5 sm:p-8">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
              <KitImage
                src={getBloomImage(mascotKey)}
                alt="Mầm Mây chúc mừng kết quả quiz"
                width={180}
                height={180}
                sizes="(min-width: 640px) 180px, 140px"
                className="h-32 w-32 shrink-0 object-contain sm:h-44 sm:w-44"
              />
              <div className="min-w-0 flex-1">
                <span className="chip chip-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hoàn thành quiz
                </span>
                <h2 className="font-display mt-3 text-[28px] font-extrabold leading-tight text-el-ink sm:text-[34px]">
                  {summaryHeading}
                </h2>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-el-ink-soft sm:text-base">
                  {summaryNote}
                </p>
                {result?.newBest && (
                  <span className="chip chip-success mt-3">
                    <Trophy className="h-3.5 w-3.5" />
                    Kỷ lục mới
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="paper-inset p-3 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
                  Số câu đúng
                </p>
                <p className="font-display tnum mt-1 text-xl font-extrabold text-el-ink">
                  {resultCorrect}/{total}
                </p>
              </div>
              <div className="paper-inset p-3 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
                  Chính xác
                </p>
                <p className="font-display tnum mt-1 text-xl font-extrabold text-el-ink">
                  {accuracy}%
                </p>
              </div>
              <div className="paper-inset p-3 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
                  XP nhận được
                </p>
                <p className="font-display tnum mt-1 text-xl font-extrabold text-el-accent-strong">
                  +{xpEarned} XP
                </p>
              </div>
              <div className="paper-inset p-3 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-muted">
                  Điểm tốt nhất
                </p>
                <p className="font-display tnum mt-1 text-xl font-extrabold text-el-ink">
                  {bestPercent}%
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs font-semibold text-el-muted">
              XP và điểm tốt nhất đã được cộng vào tiến độ học của bạn.
            </p>
          </PaperCard>

          <PaperCard variant="soft" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-el-accent-strong" />
              <h2 className="font-display text-lg font-extrabold text-el-ink">
                Xem lại câu chưa đúng
              </h2>
            </div>
            {wrongItems.length === 0 ? (
              <p className="mt-3 text-sm font-semibold text-el-ink-soft">
                Không có câu sai — bạn đã làm đúng tất cả. Giỏi lắm!
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {wrongItems.map(
                  ({
                    answer,
                    question: item,
                  }: {
                    answer: AnswerRecord;
                    question: QuizQuestion;
                  }) => {
                    const questionNumber =
                      questions.findIndex(
                        (candidate: QuizQuestion) =>
                          candidate.id === answer.questionId,
                      ) + 1;
                    return (
                      <li key={answer.questionId} className="paper-inset p-4">
                        <div className="flex flex-wrap items-start gap-2">
                          <span className="chip chip-error tnum">
                            Câu {questionNumber}
                          </span>
                          <p className="min-w-0 flex-1 break-words text-sm font-extrabold text-el-ink">
                            {item.prompt}
                          </p>
                        </div>
                        <p className="mt-3 flex items-start gap-2 break-words text-sm font-semibold text-status-error">
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            Bạn chọn: {item.options[answer.selectedIndex]}
                          </span>
                        </p>
                        <p className="mt-1 flex items-start gap-2 break-words text-sm font-semibold text-status-success">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            Đáp án đúng: {item.options[item.correctIndex]}
                          </span>
                        </p>
                        <p className="mt-2 break-words text-sm font-medium leading-relaxed text-el-ink-soft">
                          {item.explanation}
                        </p>
                      </li>
                    );
                  },
                )}
              </ul>
            )}
          </PaperCard>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              onClick={resetQuiz}
              className="btn-paper min-h-12 w-full px-6 sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại
            </Button>
            <Button
              asChild
              variant="outline"
              className="btn-soft-paper min-h-12 w-full px-6 sm:w-auto"
            >
              <Link to={`/lesson/${lesson.id}`}>
                <BookOpen className="h-4 w-4" />
                Học lại bài
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="btn-soft-paper min-h-12 w-full px-6 sm:w-auto"
            >
              <Link to="/roadmap">
                <ArrowRight className="h-4 w-4" />
                Về lộ trình
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="mx-auto w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {pageHeader}
        <PaperCard variant="soft" className="p-6 text-center">
          <p className="text-sm font-semibold text-el-ink-soft">
            Bài học này chưa có câu hỏi quiz. Hãy quay lại bài học nhé.
          </p>
        </PaperCard>
      </div>
    );
  }

  const isCorrectAnswer =
    answered && selectedIndex === question.correctIndex;
  const kindMeta = KIND_META[question.kind];

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {pageHeader}

      <PaperCard
        tape="violet"
        className="rise relative overflow-visible p-5 sm:p-7"
      >
        <XpBurst amount={10} trigger={burstTrigger} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="tnum text-sm font-extrabold text-el-ink-soft">
            Câu {safeIndex + 1}/{total}
          </span>
          <span className={kindMeta.chipClass}>{kindMeta.label}</span>
        </div>
        <ProgressBar
          value={safeIndex + 1}
          max={total}
          tone="accent"
          className="mt-3"
          label={`Tiến độ quiz câu ${safeIndex + 1} trên ${total}`}
        />

        <div className="mt-6">
          {question.kind === 'audio' && question.audioText && (
            <div className="mb-4 flex justify-center">
              <SpeakButton
                text={question.audioText}
                label="Nghe lại âm thanh của câu hỏi"
                className="h-14 w-14 border-el-accent bg-el-accent-soft"
              />
            </div>
          )}
          <h2 className="font-display break-words text-xl font-extrabold leading-snug text-el-ink sm:text-2xl">
            {question.prompt}
          </h2>
          {question.helper && (
            <p className="mt-1.5 break-words text-sm font-semibold text-el-ink-soft">
              {question.helper}
            </p>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {question.options.map((option: string, optionIndex: number) => {
            const isSelected = selectedIndex === optionIndex;
            const showCorrect =
              answered && optionIndex === question.correctIndex;
            const showWrong =
              answered && isSelected && optionIndex !== question.correctIndex;
            const dimmed = answered && !showCorrect && !showWrong;
            const letter = OPTION_LABELS[optionIndex] ?? '?';
            return (
              <Button
                key={`${question.id}-${optionIndex}`}
                type="button"
                variant="outline"
                onClick={() => handleSelect(optionIndex)}
                aria-pressed={isSelected}
                aria-disabled={answered}
                aria-label={`Đáp án ${letter}: ${option}`}
                className={cn(
                  'flex h-auto min-h-[56px] w-full items-center justify-start gap-3 whitespace-normal rounded-[16px] border-2 px-4 py-3 text-left',
                  !answered &&
                    'border-el-border bg-el-surface-solid text-el-ink hover:border-el-accent hover:bg-el-accent-soft',
                  showCorrect &&
                    'border-status-success bg-status-success-soft text-el-ink',
                  showWrong &&
                    'border-status-error bg-status-error-soft text-el-ink',
                  dimmed &&
                    'border-el-border bg-el-surface-inset text-el-muted opacity-60',
                )}
              >
                <span
                  className={cn(
                    'font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold',
                    !answered &&
                      'border-el-border-strong bg-el-surface-inset text-el-ink-soft',
                    showCorrect &&
                      'border-status-success bg-status-success text-el-surface-solid',
                    showWrong &&
                      'border-status-error bg-status-error text-el-surface-solid',
                    dimmed &&
                      'border-el-border bg-el-surface-inset text-el-muted',
                  )}
                >
                  {letter}
                </span>
                <span className="font-cn min-w-0 flex-1 break-words text-base font-bold leading-snug sm:text-lg">
                  {option}
                </span>
                {showCorrect && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />
                )}
                {showWrong && (
                  <XCircle className="h-4 w-4 shrink-0 text-status-error" />
                )}
              </Button>
            );
          })}
        </div>

        {answered && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'mt-5 rounded-[16px] border-2 p-4 sm:p-5',
              isCorrectAnswer
                ? 'border-status-success bg-status-success-soft'
                : 'border-status-error bg-status-error-soft',
            )}
          >
            <div className="flex items-center gap-2">
              {isCorrectAnswer ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0 text-status-error" />
              )}
              <p
                className={cn(
                  'font-display text-base font-extrabold sm:text-lg',
                  isCorrectAnswer ? 'text-status-success' : 'text-status-error',
                )}
              >
                {isCorrectAnswer ? 'Chính xác! +10 XP' : 'Chưa đúng rồi'}
              </p>
            </div>
            {!isCorrectAnswer && (
              <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-el-border bg-el-surface-solid p-3">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
                <p className="min-w-0 flex-1 break-words text-sm font-semibold text-el-ink">
                  <span className="font-extrabold">Gợi ý: </span>
                  {question.hint}
                </p>
              </div>
            )}
            <p className="mt-3 break-words text-sm font-medium leading-relaxed text-el-ink">
              {question.explanation}
            </p>
          </div>
        )}

        {answered && (
          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-el-muted">
              {isLastQuestion
                ? 'Đây là câu cuối cùng — bấm xem kết quả nhé.'
                : 'Bạn chủ động bấm câu tiếp theo khi đã sẵn sàng.'}
            </p>
            <Button
              type="button"
              onClick={isLastQuestion ? handleFinish : handleNext}
              className="btn-paper min-h-12 w-full shrink-0 px-6 sm:w-auto"
            >
              {isLastQuestion ? 'Xem kết quả' : 'Câu tiếp theo'}
              {isLastQuestion ? (
                <Trophy className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          </div>
        )}
      </PaperCard>
    </div>
  );
};

export default QuizPage;
