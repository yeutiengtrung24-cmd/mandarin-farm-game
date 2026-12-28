import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Home,
  Info,
  RotateCcw,
  Rocket,
  SkipForward,
  Sprout,
  XCircle,
} from 'lucide-react';
import { BrandMark } from '@client/src/components/bloom/BrandMark';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { getBloomImage } from '@client/src/data/assets';
import {
  PLACEMENT_QUESTIONS,
  scorePlacement,
} from '@client/src/data/gamification';
import { useProgress, type GoalId } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

interface GoalOption {
  id: GoalId;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface DailyOption {
  xp: number;
  label: string;
  description: string;
}

const STEPS: Array<{ id: number; label: string }> = [
  { id: 1, label: 'Mục tiêu của bạn' },
  { id: 2, label: 'Kiểm tra xếp lớp HSK' },
  { id: 3, label: 'Mục tiêu mỗi ngày & hoàn tất' },
];

const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'casual',
    title: 'Mỗi ngày 10 phút',
    description: 'Nhẹ nhàng như tách trà chiều — một bài học ngắn mỗi ngày.',
    icon: Sprout,
  },
  {
    id: 'regular',
    title: 'Mỗi ngày 20 phút',
    description: 'Nhịp học đều đặn: bài học, thẻ từ và một đoạn hội thoại.',
    icon: BookOpen,
  },
  {
    id: 'intense',
    title: 'Mỗi ngày 30–45 phút',
    description: 'Cho mục tiêu tham vọng: đủ bốn kỹ năng và trò chơi mỗi ngày.',
    icon: Rocket,
  },
];

const DAILY_OPTIONS: DailyOption[] = [
  {
    xp: 40,
    label: '10 phút',
    description: 'Một bài học ngắn, nhẹ nhàng bắt nhịp.',
  },
  {
    xp: 80,
    label: '20 phút',
    description: 'Bài học và vài thẻ từ, vừa đủ mỗi ngày.',
  },
  {
    xp: 120,
    label: '30 phút',
    description: 'Thêm hội thoại hoặc một ván trò chơi nhỏ.',
  },
  {
    xp: 160,
    label: '45 phút',
    description: 'Chinh phục đủ nghe, nói, đọc, viết.',
  },
];

const HSK_LEVELS: number[] = [1, 2, 3, 4, 5];

const HANZI_PINYIN: Record<string, string> = {
  'placement-1': 'xièxie',
  'placement-3': 'Jīntiān tiānqì hěn hǎo',
  'placement-4': 'Qǐngwèn, shūdiàn ____ nǎlǐ?',
  'placement-5': 'shú néng shēng qiǎo',
};

const OPTION_PINYIN: Record<string, string> = {
  '我是越南人。': 'Wǒ shì Yuènán rén.',
  '我叫越南。': 'Wǒ jiào Yuènán.',
  '我在越南人。': 'Wǒ zài Yuènán rén.',
  '我有越南人。': 'Wǒ yǒu Yuènán rén.',
};

const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { progress, finishOnboarding } = useProgress();

  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>(
    progress.onboardingDone ? progress.name : '',
  );
  const [goal, setGoal] = useState<GoalId | null>(
    progress.onboardingDone ? progress.goal : null,
  );
  const [dailyGoalXp, setDailyGoalXp] = useState<number>(
    DAILY_OPTIONS.some((item) => item.xp === progress.dailyGoalXp)
      ? progress.dailyGoalXp
      : 80,
  );
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    PLACEMENT_QUESTIONS.map(() => null),
  );
  const [showResult, setShowResult] = useState<boolean>(false);
  const [placementSkipped, setPlacementSkipped] = useState<boolean>(false);
  const [hskChoice, setHskChoice] = useState<number | null>(null);

  const nextButtonRef = useRef<HTMLButtonElement | null>(null);

  const currentQuestion = PLACEMENT_QUESTIONS[questionIndex];
  const selectedOption: number | null = answers[questionIndex] ?? null;
  const answered: boolean = selectedOption !== null;

  const correctCount = useMemo<number>(
    () =>
      answers.reduce<number>((acc, value, index) => {
        if (value === null) return acc;
        return value === PLACEMENT_QUESTIONS[index].correctIndex
          ? acc + 1
          : acc;
      }, 0),
    [answers],
  );

  const recommendation = useMemo(
    () => scorePlacement(correctCount),
    [correctCount],
  );

  const effectiveHsk: number =
    hskChoice ?? (placementSkipped ? 1 : recommendation.hsk);

  useEffect(() => {
    if (step === 2 && !showResult && answered) {
      nextButtonRef.current?.focus();
    }
  }, [answered, questionIndex, showResult, step]);

  const handleSelectOption = (index: number): void => {
    if (answered) return;
    setAnswers((prev) =>
      prev.map((value, idx) => (idx === questionIndex ? index : value)),
    );
  };

  const handleNextQuestion = (): void => {
    if (!answered) return;
    if (questionIndex < PLACEMENT_QUESTIONS.length - 1) {
      setQuestionIndex(questionIndex + 1);
      return;
    }
    setShowResult(true);
    setHskChoice(recommendation.hsk);
  };

  const handleSkipPlacement = (): void => {
    setPlacementSkipped(true);
    setHskChoice(1);
    setShowResult(true);
  };

  const handleRetakePlacement = (): void => {
    setAnswers(PLACEMENT_QUESTIONS.map(() => null));
    setQuestionIndex(0);
    setShowResult(false);
    setPlacementSkipped(false);
    setHskChoice(null);
  };

  const handleNextStep = (): void => {
    if (step === 1) {
      if (!goal) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!showResult) return;
      setStep(3);
    }
  };

  const handleBackStep = (): void => {
    if (step > 1) setStep(step - 1);
  };

  const handleFinish = (): void => {
    const trimmedName = name.trim();
    finishOnboarding({
      name: trimmedName.length > 0 ? trimmedName : undefined,
      goal: goal ?? 'regular',
      hsk: effectiveHsk,
      dailyGoalXp,
    });
    navigate('/dashboard');
  };

  const goalTitle: string =
    GOAL_OPTIONS.find((item) => item.id === goal)?.title ??
    'Mỗi ngày 20 phút';
  const dailyLabel: string =
    DAILY_OPTIONS.find((item) => item.xp === dailyGoalXp)?.label ?? '20 phút';
  const displayName: string = name.trim() || 'Bạn học nhỏ';

  const resultTitle: string = placementSkipped
    ? effectiveHsk === 1
      ? 'Bắt đầu thật nhẹ nhàng với HSK 1'
      : `Bạn chọn bắt đầu ở HSK ${effectiveHsk}`
    : `Đề xuất cho bạn: ${recommendation.label}`;
  const resultMessage: string = placementSkipped
    ? 'Không sao cả — bạn có thể chọn cấp độ phù hợp với mình ở bên dưới.'
    : recommendation.message;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-el-bg text-el-ink">
      <header className="border-b-2 border-el-border bg-el-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="focus-ring shrink-0 rounded-2xl"
            aria-label="Về trang chủ Yêu Tiếng Trung"
          >
            <BrandMark compact className="sm:hidden" />
            <BrandMark className="hidden sm:flex" />
          </Link>
          <Link
            to="/"
            className="focus-ring inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-el-ink-soft transition-colors hover:text-el-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại trang chủ
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 top-10 h-56 w-56 rounded-full bg-[color-mix(in_srgb,var(--el-accent)_14%,transparent)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-40 h-64 w-64 rounded-full bg-[color-mix(in_srgb,var(--el-accent-2)_12%,transparent)] blur-3xl"
        />

        <PageHeader
          className="relative"
          eyebrow="Bước khởi hành"
          title="Bắt đầu hành trình của bạn"
          description="Chọn mục tiêu, làm bài kiểm tra xếp lớp HSK thật nhẹ nhàng và đặt nhịp học mỗi ngày — Mầm Mây sẽ đi cùng bạn."
          backTo="/"
          backLabel="Quay lại trang chủ"
        />

        <div className="relative grid min-w-0 gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6">
          <aside className="order-2 min-w-0 space-y-4 lg:order-1">
            <PaperCard
              variant="soft"
              tape="violet"
              className="paper-wash-violet p-4"
            >
              <KitImage
                src={getBloomImage('mascot-reading')}
                alt="Mầm Mây đang đọc sách đồng hành cùng bạn"
                sizes="(min-width: 1024px) 260px, 90vw"
                className="mb-3 aspect-square w-full rounded-[18px] border-2 border-el-border-strong"
              />
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                Mầm Mây nhắn nhủ
              </p>
              <p className="mt-1.5 text-sm font-bold leading-relaxed text-el-ink">
                “Bạn không cần giỏi ngay hôm nay, chỉ cần bắt đầu nhẹ nhàng —
                mình sẽ chờ bạn mỗi ngày.”
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-el-ink-soft">
                <span className="font-cn text-base leading-none text-el-ink">
                  加油
                </span>
                <span>jiāyóu</span>
                <span>· Cố lên!</span>
              </p>
            </PaperCard>

            <PaperCard variant="soft" className="hidden p-4 lg:block">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                Trong hành trình khởi hành
              </p>
              <ul className="mt-3 space-y-2.5 text-sm font-semibold leading-snug text-el-ink-soft">
                {STEPS.map((item) => (
                  <li key={item.id} className="flex gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-extrabold',
                        item.id < step
                          ? 'border-status-success bg-status-success-soft text-status-success'
                          : item.id === step
                            ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                            : 'border-el-border-strong bg-el-surface-inset text-el-muted',
                      )}
                    >
                      {item.id < step ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        item.id
                      )}
                    </span>
                    <span className="min-w-0">{item.label}</span>
                  </li>
                ))}
              </ul>
            </PaperCard>
          </aside>

          <section className="order-1 min-w-0 lg:order-2">
            <PaperCard
              tape={step === 1 ? 'gold' : step === 2 ? 'coral' : 'violet'}
              className="p-4 sm:p-6"
            >
              <nav aria-label="Các bước khởi hành">
                <ol className="grid grid-cols-3 gap-2 sm:gap-3">
                  {STEPS.map((item) => {
                    const isActive = item.id === step;
                    const isDone = item.id < step;
                    return (
                      <li
                        key={item.id}
                        aria-current={isActive ? 'step' : undefined}
                        className="min-w-0"
                      >
                        <div
                          className={cn(
                            'flex h-full flex-col gap-1.5 rounded-[16px] border-2 px-2.5 py-2.5 sm:flex-row sm:items-center sm:gap-2.5 sm:px-3',
                            isActive
                              ? 'border-el-accent bg-el-accent-soft'
                              : isDone
                                ? 'border-el-border-strong bg-el-surface-inset'
                                : 'border-el-border bg-el-surface-solid',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold',
                              isActive
                                ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                                : isDone
                                  ? 'border-status-success bg-status-success-soft text-status-success'
                                  : 'border-el-border bg-el-surface-solid text-el-muted',
                            )}
                          >
                            {isDone ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              item.id
                            )}
                          </span>
                          <span
                            className={cn(
                              'min-w-0 text-[11px] font-extrabold leading-tight sm:text-xs',
                              isActive ? 'text-el-ink' : 'text-el-muted',
                            )}
                          >
                            <span className="sr-only">Bước {item.id}: </span>
                            {item.label}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <ProgressBar
                  className="mt-3"
                  value={step}
                  max={STEPS.length}
                  label={`Tiến độ khởi hành: bước ${step}/${STEPS.length}`}
                />
              </nav>

              <div key={step} className="rise mt-5">
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-extrabold leading-tight text-el-ink sm:text-2xl">
                        Mục tiêu của bạn
                      </h2>
                      <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                        Mình nên gọi bạn là gì, và mỗi ngày bạn muốn dành bao
                        lâu cho tiếng Trung?
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="onboarding-name"
                        className="block text-sm font-extrabold text-el-ink"
                      >
                        Tên gọi của bạn{' '}
                        <span className="font-semibold text-el-muted">
                          (không bắt buộc)
                        </span>
                      </label>
                      <Input
                        id="onboarding-name"
                        type="text"
                        value={name}
                        maxLength={40}
                        autoComplete="nickname"
                        placeholder="Minh Anh"
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                          setName(event.target.value)
                        }
                        className="bloom-input h-11 px-3.5 text-base"
                      />
                      <p className="text-xs font-semibold text-el-muted">
                        Mầm Mây sẽ dùng tên này để chào bạn mỗi ngày.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3
                        id="goal-heading"
                        className="text-sm font-extrabold text-el-ink"
                      >
                        Chọn nhịp học mỗi ngày
                      </h3>
                      <div
                        role="radiogroup"
                        aria-labelledby="goal-heading"
                        className="grid gap-3 sm:grid-cols-3"
                      >
                        {GOAL_OPTIONS.map((option) => {
                          const Icon = option.icon;
                          const selected = goal === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setGoal(option.id)}
                              className={cn(
                                'focus-ring flex h-full min-h-[96px] w-full flex-col gap-2 rounded-[18px] border-2 p-4 text-left transition-colors',
                                selected
                                  ? 'border-el-accent-strong bg-el-accent-soft'
                                  : 'border-el-border-strong bg-el-surface-solid hover:bg-el-surface-hover',
                              )}
                            >
                              <span className="flex w-full items-start gap-3">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'grid h-10 w-10 shrink-0 place-items-center rounded-[14px] border-2',
                                    selected
                                      ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                                      : 'border-el-border-strong bg-el-surface-inset text-el-ink',
                                  )}
                                >
                                  <Icon className="h-5 w-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="font-display block text-[15px] font-extrabold leading-snug text-el-ink">
                                    {option.title}
                                  </span>
                                </span>
                                {selected && (
                                  <CheckCircle2
                                    aria-hidden="true"
                                    className="h-5 w-5 shrink-0 text-el-accent-strong"
                                  />
                                )}
                              </span>
                              <span className="block text-xs font-semibold leading-snug text-el-ink-soft">
                                {option.description}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && !showResult && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-extrabold leading-tight text-el-ink sm:text-2xl">
                          Kiểm tra xếp lớp HSK
                        </h2>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                          Chọn đáp án bạn nghĩ là đúng. Đây chỉ là để tìm điểm
                          bắt đầu vừa sức với bạn.
                        </p>
                      </div>
                      <span className="chip chip-violet shrink-0">
                        Câu {questionIndex + 1}/{PLACEMENT_QUESTIONS.length}
                      </span>
                    </div>

                    <ProgressBar
                      value={questionIndex + (answered ? 1 : 0)}
                      max={PLACEMENT_QUESTIONS.length}
                      tone="violet"
                      label={`Tiến độ bài kiểm tra: câu ${questionIndex + 1}/${PLACEMENT_QUESTIONS.length}`}
                    />

                    <div
                      key={currentQuestion.id}
                      className="paper-inset rise space-y-4 p-4"
                    >
                      <div>
                        <p className="text-sm font-extrabold leading-relaxed text-el-ink sm:text-base">
                          {currentQuestion.prompt}
                        </p>
                        {currentQuestion.hanzi && (
                          <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <span className="font-cn text-[26px] font-bold leading-none text-el-ink sm:text-[30px]">
                              {currentQuestion.hanzi}
                            </span>
                            <span className="text-sm font-bold text-el-ink-soft">
                              {HANZI_PINYIN[currentQuestion.id] ?? ''}
                            </span>
                            <SpeakButton text={currentQuestion.hanzi} />
                          </div>
                        )}
                      </div>

                      <div
                        role="radiogroup"
                        aria-label={`Đáp án câu ${questionIndex + 1}`}
                        className="grid gap-2.5"
                      >
                        {currentQuestion.options.map((option, index) => {
                          const isSelected = selectedOption === index;
                          const isCorrect = index === currentQuestion.correctIndex;
                          const showCorrect = answered && isCorrect;
                          const showWrong = answered && isSelected && !isCorrect;
                          const optionPinyin = OPTION_PINYIN[option];
                          return (
                            <button
                              key={option}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={answered}
                              onClick={() => handleSelectOption(index)}
                              className={cn(
                                'focus-ring flex min-h-12 w-full items-center gap-3 rounded-[16px] border-2 px-3.5 py-3 text-left transition-colors disabled:cursor-default',
                                showCorrect
                                  ? 'border-status-success bg-status-success-soft'
                                  : showWrong
                                    ? 'border-status-error bg-status-error-soft'
                                    : 'border-el-border-strong bg-el-surface-solid hover:bg-el-surface-hover',
                                answered &&
                                  !showCorrect &&
                                  !showWrong &&
                                  'opacity-60',
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold',
                                  showCorrect
                                    ? 'border-status-success bg-status-success text-el-accent-ink'
                                    : showWrong
                                      ? 'border-status-error bg-status-error text-el-accent-ink'
                                      : isSelected
                                        ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                                        : 'border-el-border-strong bg-el-surface-inset text-el-ink',
                                )}
                              >
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span
                                  className={cn(
                                    'block text-[15px] font-bold leading-snug text-el-ink',
                                    optionPinyin && 'font-cn',
                                  )}
                                >
                                  {option}
                                </span>
                                {optionPinyin && (
                                  <span className="mt-0.5 block text-xs font-bold text-el-ink-soft">
                                    {optionPinyin}
                                  </span>
                                )}
                              </span>
                              {showCorrect && (
                                <CheckCircle2
                                  aria-hidden="true"
                                  className="h-5 w-5 shrink-0 text-status-success"
                                />
                              )}
                              {showWrong && (
                                <XCircle
                                  aria-hidden="true"
                                  className="h-5 w-5 shrink-0 text-status-error"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div aria-live="polite">
                        {answered && (
                          <div
                            className={cn(
                              'rise rounded-[16px] border-2 p-3.5',
                              selectedOption === currentQuestion.correctIndex
                                ? 'border-status-success bg-status-success-soft'
                                : 'border-status-error bg-status-error-soft',
                            )}
                          >
                            <p
                              className={cn(
                                'flex items-center gap-1.5 font-display text-sm font-extrabold',
                                selectedOption === currentQuestion.correctIndex
                                  ? 'text-status-success'
                                  : 'text-status-error',
                              )}
                            >
                              {selectedOption ===
                              currentQuestion.correctIndex ? (
                                <>
                                  <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                  />
                                  Chính xác!
                                </>
                              ) : (
                                <>
                                  <Info aria-hidden="true" className="h-4 w-4" />
                                  Chưa đúng rồi!
                                </>
                              )}
                            </p>
                            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-el-ink">
                              {currentQuestion.explanation}
                            </p>
                          </div>
                        )}
                      </div>

                      {answered && (
                        <div className="flex justify-end">
                          <Button
                            ref={nextButtonRef}
                            type="button"
                            className="btn-paper min-h-12 w-full px-5 text-sm sm:w-auto"
                            onClick={handleNextQuestion}
                          >
                            {questionIndex < PLACEMENT_QUESTIONS.length - 1
                              ? 'Câu tiếp theo'
                              : 'Xem kết quả xếp lớp'}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {step === 2 && showResult && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-extrabold leading-tight text-el-ink sm:text-2xl">
                          Kết quả xếp lớp của bạn
                        </h2>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                          {placementSkipped
                            ? 'Bạn đã bỏ qua bài kiểm tra — mình bắt đầu thật nhẹ nhàng với HSK 1 nhé.'
                            : `Bạn trả lời đúng ${correctCount}/${PLACEMENT_QUESTIONS.length} câu.`}
                        </p>
                      </div>
                      <span className="stamp shrink-0">
                        HSK {effectiveHsk}
                      </span>
                    </div>

                    <div className="paper-wash-green rise rounded-[20px] border-2 border-el-border-strong p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="font-display grid h-14 w-14 shrink-0 place-items-center rounded-[18px] border-2 border-el-border-strong bg-el-surface-solid text-xl font-extrabold text-el-accent-strong"
                        >
                          {effectiveHsk}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-lg font-extrabold leading-tight text-el-ink sm:text-xl">
                            {resultTitle}
                          </p>
                          <p className="mt-1 text-sm font-semibold leading-relaxed text-el-ink-soft">
                            {resultMessage}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <p
                        id="hsk-heading"
                        className="mb-2 text-sm font-extrabold text-el-ink"
                      >
                        Bạn muốn bắt đầu ở cấp nào?
                      </p>
                      <div
                        role="radiogroup"
                        aria-labelledby="hsk-heading"
                        className="grid grid-cols-5 gap-2"
                      >
                        {HSK_LEVELS.map((level) => {
                          const selected = effectiveHsk === level;
                          return (
                            <button
                              key={level}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setHskChoice(level)}
                              className={cn(
                                'focus-ring font-display min-h-11 rounded-[14px] border-2 px-1 text-center text-xs font-extrabold transition-colors sm:text-sm',
                                selected
                                  ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                                  : 'border-el-border-strong bg-el-surface-solid text-el-ink hover:bg-el-surface-hover',
                              )}
                            >
                              HSK {level}
                            </button>
                          );
                        })}
                      </div>
                      {!placementSkipped &&
                        hskChoice !== null &&
                        hskChoice !== recommendation.hsk && (
                          <button
                            type="button"
                            onClick={() => setHskChoice(recommendation.hsk)}
                            className="focus-ring mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full text-sm font-extrabold text-el-accent-strong hover:underline"
                          >
                            <RotateCcw
                              aria-hidden="true"
                              className="h-4 w-4"
                            />
                            Dùng lại HSK {recommendation.hsk} đề xuất
                          </button>
                        )}
                    </div>

                    <button
                      type="button"
                      onClick={handleRetakePlacement}
                      className="focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-full text-sm font-extrabold text-el-accent-strong hover:underline"
                    >
                      <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      Làm lại bài kiểm tra
                    </button>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-extrabold leading-tight text-el-ink sm:text-2xl">
                        Mục tiêu mỗi ngày &amp; hoàn tất
                      </h2>
                      <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                        Chọn số XP mỗi ngày để Mầm Mây nhắc bạn vừa đủ — không
                        quá sức mà vẫn đều đặn.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3
                        id="daily-heading"
                        className="text-sm font-extrabold text-el-ink"
                      >
                        Mục tiêu XP mỗi ngày
                      </h3>
                      <div
                        role="radiogroup"
                        aria-labelledby="daily-heading"
                        className="grid gap-2.5 sm:grid-cols-2"
                      >
                        {DAILY_OPTIONS.map((option) => {
                          const selected = dailyGoalXp === option.xp;
                          return (
                            <button
                              key={option.xp}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setDailyGoalXp(option.xp)}
                              className={cn(
                                'focus-ring flex min-h-[76px] w-full items-center gap-3 rounded-[18px] border-2 p-3.5 text-left transition-colors',
                                selected
                                  ? 'border-el-accent-strong bg-el-accent-soft'
                                  : 'border-el-border-strong bg-el-surface-solid hover:bg-el-surface-hover',
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border-2 text-[11px] font-extrabold leading-none',
                                  selected
                                    ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                                    : 'border-el-border-strong bg-el-surface-inset text-el-ink',
                                )}
                              >
                                {option.xp} XP
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="font-display block text-[15px] font-extrabold leading-snug text-el-ink">
                                  {option.label} mỗi ngày
                                </span>
                                <span className="mt-0.5 block text-xs font-semibold leading-snug text-el-ink-soft">
                                  {option.description}
                                </span>
                              </span>
                              {selected && (
                                <CheckCircle2
                                  aria-hidden="true"
                                  className="h-5 w-5 shrink-0 text-el-accent-strong"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="paper-inset p-4">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-el-muted">
                        Tóm tắt hành trình của bạn
                      </p>
                      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="min-w-0">
                          <dt className="text-xs font-bold text-el-muted">
                            Tên gọi
                          </dt>
                          <dd className="mt-0.5 break-words text-sm font-extrabold text-el-ink">
                            {displayName}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs font-bold text-el-muted">
                            Mục tiêu
                          </dt>
                          <dd className="mt-0.5 text-sm font-extrabold text-el-ink">
                            {goalTitle}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs font-bold text-el-muted">
                            Cấp độ bắt đầu
                          </dt>
                          <dd className="mt-0.5 text-sm font-extrabold text-el-ink">
                            HSK {effectiveHsk}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs font-bold text-el-muted">
                            XP mỗi ngày
                          </dt>
                          <dd className="mt-0.5 text-sm font-extrabold text-el-ink">
                            {dailyGoalXp} XP · {dailyLabel}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-col gap-2 border-t-2 border-dashed border-el-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {step === 1 && (
                    <Button
                      asChild
                      variant="ghost"
                      className="btn-soft-paper min-h-11 text-sm"
                    >
                      <Link to="/">
                        <ArrowLeft className="h-4 w-4" />
                        Quay lại trang chủ
                      </Link>
                    </Button>
                  )}
                  {step > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="btn-soft-paper min-h-11 text-sm"
                      onClick={handleBackStep}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Quay lại
                    </Button>
                  )}
                  {step === 2 && !showResult && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="btn-soft-paper min-h-11 text-sm"
                      onClick={handleSkipPlacement}
                    >
                      <SkipForward className="h-4 w-4" />
                      Bỏ qua kiểm tra
                    </Button>
                  )}
                  {step === 3 && (
                    <Button
                      asChild
                      variant="ghost"
                      className="btn-soft-paper min-h-11 text-sm"
                    >
                      <Link to="/">
                        <Home className="h-4 w-4" />
                        Quay lại trang chủ
                      </Link>
                    </Button>
                  )}
                </div>

                <div className="flex w-full items-center justify-end sm:w-auto">
                  {step === 1 && (
                    <Button
                      type="button"
                      className="btn-paper min-h-11 w-full px-5 text-sm sm:w-auto"
                      disabled={!goal}
                      onClick={handleNextStep}
                    >
                      Tiếp theo
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                  {step === 2 && (
                    <Button
                      type="button"
                      className="btn-paper min-h-11 w-full px-5 text-sm sm:w-auto"
                      disabled={!showResult || hskChoice === null}
                      onClick={handleNextStep}
                    >
                      Tiếp theo
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                  {step === 3 && (
                    <Button
                      type="button"
                      className="btn-paper min-h-11 w-full px-5 text-sm sm:w-auto"
                      onClick={handleFinish}
                    >
                      Vào lớp học ngay
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </PaperCard>
          </section>
        </div>
      </main>
    </div>
  );
};

export default OnboardingPage;
