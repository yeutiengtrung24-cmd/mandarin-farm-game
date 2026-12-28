import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  ListChecks,
  MessageCircle,
  PenLine,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { XpBurst } from '@client/src/components/bloom/XpBurst';
import { Button } from '@client/src/components/ui/button';
import { getBloomImage } from '@client/src/data/assets';
import { getLesson, type Word } from '@client/src/data/lessons';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

interface PracticeLink {
  to: string;
  label: string;
  note: string;
  icon: LucideIcon;
}

const NAVIGATE_DELAY_MS = 900;

const LessonPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId?: string }>();
  const navigate = useNavigate();
  const { progress, completeLesson, toggleSaveWord } = useProgress();

  const lesson = useMemo(() => getLesson(lessonId), [lessonId]);
  const totalWords = lesson.words.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [pendingQuiz, setPendingQuiz] = useState(false);
  const navigateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCurrentIndex(0);
    setBurstTrigger(0);
    setPendingQuiz(false);
    if (navigateTimerRef.current !== null) {
      window.clearTimeout(navigateTimerRef.current);
      navigateTimerRef.current = null;
    }
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      if (navigateTimerRef.current !== null) {
        window.clearTimeout(navigateTimerRef.current);
      }
    };
  }, []);

  const safeIndex = Math.min(
    Math.max(currentIndex, 0),
    Math.max(totalWords - 1, 0),
  );
  const word: Word | undefined = lesson.words[safeIndex];
  const isCompleted = progress.completedLessons.includes(lesson.id);
  const isSaved = word ? progress.savedWords.includes(word.id) : false;

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const maxIndex = Math.max(totalWords - 1, 0);
      setCurrentIndex(Math.min(Math.max(nextIndex, 0), maxIndex));
    },
    [totalWords],
  );

  const handleToggleSave = useCallback(
    (target: Word) => {
      const wasSaved = progress.savedWords.includes(target.id);
      toggleSaveWord(target.id);
      if (wasSaved) {
        toast.info(`Đã bỏ lưu “${target.hanzi}” khỏi sổ tay`);
      } else {
        toast.success(`Đã lưu “${target.hanzi}” vào sổ tay`);
      }
    },
    [progress.savedWords, toggleSaveWord],
  );

  const handleCompleteAndQuiz = () => {
    if (pendingQuiz) return;
    const firstTime = completeLesson(lesson.id);
    if (!firstTime) {
      toast.info('Bài học này đã hoàn thành. Cùng làm quiz nhé!');
      navigate(`/quiz/${lesson.id}`);
      return;
    }
    setPendingQuiz(true);
    setBurstTrigger((value) => value + 1);
    toast.success(
      `Tuyệt vời! Bạn nhận được +${lesson.xp} XP cho bài học này.`,
    );
    navigateTimerRef.current = window.setTimeout(() => {
      navigateTimerRef.current = null;
      setPendingQuiz(false);
      navigate(`/quiz/${lesson.id}`);
    }, NAVIGATE_DELAY_MS);
  };

  const practiceLinks = useMemo<PracticeLink[]>(() => {
    const links: PracticeLink[] = [
      {
        to: `/quiz/${lesson.id}`,
        label: 'Làm quiz 4 đáp án',
        note: 'Kiểm tra trí nhớ ngay sau khi học',
        icon: ListChecks,
      },
    ];
    if (lesson.dialogueId) {
      links.push({
        to: `/dialogue/${lesson.dialogueId}`,
        label: 'Luyện hội thoại',
        note: 'Nghe và nhại theo nhân vật',
        icon: MessageCircle,
      });
    }
    links.push(
      {
        to: '/writing',
        label: 'Luyện viết nét',
        note: 'Viết chữ Hán theo từng nét',
        icon: PenLine,
      },
      {
        to: '/listening',
        label: 'Luyện nghe',
        note: 'Nghe âm và chọn nghĩa đúng',
        icon: Headphones,
      },
    );
    return links;
  }, [lesson.id, lesson.dialogueId]);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow={`${lesson.hsk} · Ngày ${lesson.day}`}
        title={lesson.title}
        description={lesson.subtitle}
        backTo="/roadmap"
        backLabel="Về lộ trình"
        actions={
          <Button
            asChild
            variant="outline"
            className="btn-soft-paper min-h-10"
          >
            <Link to={`/quiz/${lesson.id}`}>
              <Sparkles className="h-4 w-4" />
              Làm quiz
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="chip chip-accent">{lesson.hsk}</span>
        <span className="chip">
          <Clock className="h-3.5 w-3.5" />
          {lesson.minutes} phút
        </span>
        <span className="stamp">
          <Sparkles className="h-3.5 w-3.5" />
          +{lesson.xp} XP
        </span>
        {lesson.tags.map((tag: string) => (
          <span key={tag} className="chip chip-violet">
            {tag}
          </span>
        ))}
        {isCompleted && (
          <span className="chip chip-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Đã hoàn thành
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <PaperCard
            tape="coral"
            className="rise overflow-visible p-5 sm:p-7 lg:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tnum text-sm font-extrabold text-el-ink-soft">
                Thẻ {safeIndex + 1} / {totalWords}
              </span>
              {isSaved && (
                <span className="chip chip-success">
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  Trong sổ tay
                </span>
              )}
            </div>
            <ProgressBar
              value={safeIndex + 1}
              max={totalWords}
              tone="accent"
              className="mt-3"
              label={`Tiến độ thẻ từ ${safeIndex + 1} trên ${totalWords}`}
            />

            {word ? (
              <>
                <div
                  className="mt-6 flex flex-col items-center gap-3 text-center"
                  aria-live="polite"
                >
                  <span className="font-cn break-words text-[64px] font-bold leading-none text-el-ink sm:text-[84px] lg:text-[92px]">
                    {word.hanzi}
                  </span>
                  <p className="font-display break-words text-xl font-extrabold text-el-accent-strong sm:text-2xl">
                    {word.pinyin}
                  </p>
                  <p className="break-words text-lg font-extrabold text-el-ink sm:text-xl">
                    {word.meaning}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <SpeakButton
                      text={word.hanzi}
                      label={`Nghe phát âm từ ${word.hanzi}`}
                      className="h-11 w-11"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      aria-label={
                        isSaved
                          ? `Bỏ lưu từ ${word.hanzi}`
                          : `Lưu từ ${word.hanzi}`
                      }
                      aria-pressed={isSaved}
                      onClick={() => handleToggleSave(word)}
                      className={cn(
                        'btn-soft-paper min-h-11',
                        isSaved &&
                          'border-el-accent bg-el-accent-soft text-el-accent-strong',
                      )}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                      {isSaved ? 'Đã lưu từ' : 'Lưu từ'}
                    </Button>
                  </div>
                </div>

                <div className="paper-inset mt-6 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-accent-strong">
                        Ví dụ
                      </p>
                      <p className="font-cn break-words text-xl font-bold leading-relaxed text-el-ink sm:text-2xl">
                        {word.exampleHanzi}
                      </p>
                      <p className="font-display mt-1 break-words text-sm font-extrabold text-el-accent-strong sm:text-base">
                        {word.examplePinyin}
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-el-ink-soft">
                        {word.exampleMeaning}
                      </p>
                    </div>
                    <SpeakButton
                      text={word.exampleHanzi}
                      label={`Nghe câu ví dụ ${word.exampleHanzi}`}
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-6 text-center text-sm font-semibold text-el-ink-soft">
                Bài học này đang được bổ sung từ vựng.
              </p>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => goToIndex(safeIndex - 1)}
                disabled={safeIndex <= 0}
                aria-label="Xem từ trước"
                className="btn-soft-paper min-h-11"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Từ trước</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => goToIndex(safeIndex + 1)}
                disabled={safeIndex >= totalWords - 1}
                aria-label="Xem từ tiếp theo"
                className="btn-soft-paper min-h-11"
              >
                <span className="hidden sm:inline">Từ tiếp</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {lesson.words.map((item: Word, index: number) => {
                const active = index === safeIndex;
                const itemSaved = progress.savedWords.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToIndex(index)}
                    aria-label={`Xem từ ${item.hanzi} (${item.pinyin}) — ${item.meaning}`}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'focus-ring tnum relative flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-extrabold transition-colors',
                      active
                        ? 'border-el-accent-strong bg-el-accent-strong text-el-accent-ink'
                        : 'border-el-border bg-el-surface-solid text-el-ink-soft hover:border-el-accent hover:text-el-ink',
                    )}
                  >
                    {index + 1}
                    {itemSaved && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-el-surface-solid bg-el-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </PaperCard>

          <PaperCard
            variant="soft"
            className="relative overflow-visible p-5 sm:p-6"
          >
            <XpBurst amount={lesson.xp} trigger={burstTrigger} />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold text-el-ink">
                  {isCompleted
                    ? 'Bạn đã học xong bài này'
                    : 'Học xong các thẻ từ rồi?'}
                </p>
                <p className="mt-1 text-sm font-semibold text-el-ink-soft">
                  {isCompleted
                    ? 'Làm lại quiz để giữ điểm cao và nhận thêm XP nhé.'
                    : `Đánh dấu hoàn thành để nhận +${lesson.xp} XP rồi làm quiz 4 đáp án ngay.`}
                </p>
              </div>
              <Button
                type="button"
                onClick={handleCompleteAndQuiz}
                disabled={pendingQuiz}
                aria-label="Hoàn thành bài học và làm quiz"
                className="btn-paper min-h-12 w-full shrink-0 whitespace-normal px-6 sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCompleted
                  ? 'Đã hoàn thành · học tiếp quiz'
                  : 'Hoàn thành & làm quiz'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </PaperCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <PaperCard variant="soft" className="p-5">
            <KitImage
              src={getBloomImage(lesson.cover)}
              alt={`Minh họa bài ${lesson.title}`}
              width={320}
              height={180}
              sizes="(min-width: 1024px) 340px, 100vw"
              className="mb-4 h-32 w-full rounded-[14px] object-cover"
            />
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-el-accent-strong" />
              <h2 className="font-display text-base font-extrabold text-el-ink">
                Mục tiêu bài học
              </h2>
            </div>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-el-ink-soft">
              {lesson.objective}
            </p>
          </PaperCard>

          <PaperCard variant="soft" className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-extrabold text-el-ink">
                Danh sách từ
              </h2>
              <span className="chip chip-violet tnum">{totalWords} từ</span>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {lesson.words.map((item: Word, index: number) => {
                const active = index === safeIndex;
                const itemSaved = progress.savedWords.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goToIndex(index)}
                      aria-label={`Xem từ ${item.hanzi}, ${item.pinyin}, nghĩa ${item.meaning}`}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'focus-ring flex min-h-[52px] w-full items-center gap-3 rounded-[14px] border-2 px-3 py-2 text-left transition-colors',
                        active
                          ? 'border-el-accent bg-el-accent-soft'
                          : 'border-el-border bg-el-surface-solid hover:border-el-accent hover:bg-el-surface-hover',
                      )}
                    >
                      <span className="font-cn shrink-0 text-xl font-bold text-el-ink">
                        {item.hanzi}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="font-display block truncate text-sm font-extrabold text-el-accent-strong">
                          {item.pinyin}
                        </span>
                        <span className="block truncate text-xs font-semibold text-el-ink-soft">
                          {item.meaning}
                        </span>
                      </span>
                      {itemSaved && (
                        <BookmarkCheck
                          className="h-4 w-4 shrink-0 text-el-accent-strong"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </PaperCard>

          <PaperCard variant="soft" className="p-5">
            <h2 className="font-display text-base font-extrabold text-el-ink">
              Luyện tập tiếp
            </h2>
            <div className="mt-3 flex flex-col gap-2">
              {practiceLinks.map((item: PracticeLink) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="focus-ring flex min-h-[52px] items-center gap-3 rounded-[14px] border-2 border-el-border bg-el-surface-solid px-3 py-2 transition-colors hover:border-el-accent hover:bg-el-surface-hover"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-el-border bg-el-accent-soft text-el-accent-strong">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-display block truncate text-sm font-extrabold text-el-ink">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs font-semibold text-el-ink-soft">
                        {item.note}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-el-muted"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </PaperCard>
        </aside>
      </div>
    </div>
  );
};

export default LessonPage;
