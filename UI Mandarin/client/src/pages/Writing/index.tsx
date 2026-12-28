import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  Lightbulb,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import {
  WRITING_CHARACTERS,
  type WritingCharacter,
} from '@client/src/data/writing';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

interface CanvasPoint {
  x: number;
  y: number;
}

const CANVAS_SIZE = 600;
const STROKE_WIDTH = 14;

const WritingPage: React.FC = () => {
  const { progress, completeWriting } = useProgress();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [guideDrawn, setGuideDrawn] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorProbeRef = useRef<HTMLSpanElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<CanvasPoint | null>(null);

  const selected: WritingCharacter | undefined =
    WRITING_CHARACTERS[selectedIndex] ?? WRITING_CHARACTERS[0];

  const completedCount = WRITING_CHARACTERS.filter(
    (item: WritingCharacter) => progress.completedWriting.includes(item.hanzi),
  ).length;

  const resolveStrokeColor = useCallback((): string => {
    const probe = colorProbeRef.current;
    if (probe) {
      const probed = window.getComputedStyle(probe).color;
      if (probed) return probed;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const fallback = window.getComputedStyle(canvas).color;
      if (fallback) return fallback;
    }
    return 'currentColor';
  }, []);

  const prepareContext = useCallback(
    (ctx: CanvasRenderingContext2D): void => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = STROKE_WIDTH;
      ctx.strokeStyle = resolveStrokeColor();
    },
    [resolveStrokeColor],
  );

  const getPoint = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): CanvasPoint | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        x: ((event.clientX - rect.left) / rect.width) * CANVAS_SIZE,
        y: ((event.clientY - rect.top) / rect.height) * CANVAS_SIZE,
      };
    },
    [],
  );

  const clearCanvas = useCallback((): void => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawingRef.current = false;
    lastPointRef.current = null;
  }, []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): void => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      if (typeof canvas.setPointerCapture === 'function') {
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch {
          // Một số trình duyệt không cho bắt con trỏ, vẫn vẽ bình thường.
        }
      }
      const point = getPoint(event);
      if (!point) return;
      prepareContext(ctx);
      drawingRef.current = true;
      lastPointRef.current = point;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x + 0.1, point.y + 0.1);
      ctx.stroke();
    },
    [getPoint, prepareContext],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): void => {
      if (!drawingRef.current) return;
      event.preventDefault();
      const ctx = canvasRef.current?.getContext('2d');
      const point = getPoint(event);
      if (!ctx || !point) return;
      const last = lastPointRef.current;
      prepareContext(ctx);
      if (last) {
        const mid: CanvasPoint = {
          x: (last.x + point.x) / 2,
          y: (last.y + point.y) / 2,
        };
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(mid.x, mid.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(point.x + 0.1, point.y + 0.1);
        ctx.stroke();
      }
      lastPointRef.current = point;
    },
    [getPoint, prepareContext],
  );

  const handlePointerEnd = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): void => {
      if (!drawingRef.current) return;
      drawingRef.current = false;
      lastPointRef.current = null;
      const canvas = canvasRef.current;
      if (canvas && typeof canvas.releasePointerCapture === 'function') {
        try {
          if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Bỏ qua nếu trình duyệt không hỗ trợ nhả con trỏ.
        }
      }
    },
    [],
  );

  useEffect(() => {
    clearCanvas();
  }, [selectedIndex, clearCanvas]);

  useEffect(() => {
    setGuideDrawn(false);
    if (!showGuide) return undefined;
    const timer = window.setTimeout(() => {
      setGuideDrawn(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [selectedIndex, showGuide]);

  if (!selected) return null;

  const isSelectedCompleted = progress.completedWriting.includes(
    selected.hanzi,
  );

  const handleComplete = () => {
    const firstTime = completeWriting(selected.hanzi);
    if (firstTime) {
      toast.success(
        `Tuyệt vời! Bạn đã luyện xong chữ ${selected.hanzi} (+15 XP).`,
      );
    } else {
      toast.info('Bạn đã luyện chữ này rồi. Luyện thêm lần nữa cho tay nhớ nét nhé.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Luyện viết nét"
        title="Viết chữ Hán như vẽ một bông hoa"
        description="Chọn một chữ, xem thứ tự nét rồi dùng ngón tay hoặc chuột viết lại trên bảng ô vuông. Mỗi chữ hoàn thành bạn nhận thêm 15 XP."
        actions={
          <Button
            asChild
            size="lg"
            variant="ghost"
            className="btn-soft-paper"
          >
            <Link to="/lesson/greetings">
              <PenLine aria-hidden="true" />
              Mở bài Chào hỏi
            </Link>
          </Button>
        }
      />

      <section aria-label="Chọn chữ để luyện viết" className="mb-5">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
          {WRITING_CHARACTERS.map(
            (item: WritingCharacter, index: number) => {
              const active = selectedIndex === index;
              const done = progress.completedWriting.includes(item.hanzi);
              return (
                <button
                  key={item.hanzi}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-pressed={active}
                  aria-label={`Chọn chữ ${item.hanzi}`}
                  className={cn(
                    'focus-ring relative flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-[18px] border-2 px-2 py-3 transition-colors',
                    active
                      ? 'border-el-accent bg-el-accent-soft text-el-ink'
                      : 'border-el-border-strong bg-el-surface-solid text-el-ink hover:border-el-accent hover:bg-el-surface-hover',
                  )}
                >
                  {done && (
                    <CheckCircle2
                      className="absolute right-2 top-2 h-4 w-4 text-status-success"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-cn text-3xl font-bold leading-none">
                    {item.hanzi}
                  </span>
                  <span className="text-xs font-bold text-el-ink-soft">
                    {item.pinyin}
                  </span>
                  {done && <span className="sr-only">Đã luyện xong</span>}
                </button>
              );
            },
          )}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PaperCard className="min-w-0 p-4 sm:p-5">
          <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-[20px]">
            <div className="writing-grid absolute inset-0 rounded-[20px]" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-cn font-bold leading-none text-el-ink opacity-[0.14]"
              style={{ fontSize: 'clamp(110px, 56vw, 260px)' }}
            >
              {selected.hanzi}
            </span>
            {showGuide && (
              <svg
                key={`${selected.hanzi}-${showGuide ? 'on' : 'off'}`}
                viewBox="0 0 200 200"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {selected.strokes.map(
                  (stroke, index: number) => (
                    <path
                      key={`${selected.hanzi}-${stroke.label}-${index}`}
                      d={stroke.d}
                      fill="none"
                      stroke="var(--el-accent)"
                      strokeWidth={10}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={guideDrawn ? 0 : 1}
                      style={{
                        transition: `stroke-dashoffset 700ms ease-out ${
                          index * 520
                        }ms`,
                      }}
                    />
                  ),
                )}
              </svg>
            )}
            <span
              ref={colorProbeRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 h-0 w-0 overflow-hidden text-el-accent-strong"
            />
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              role="img"
              aria-label="Bảng viết chữ Hán"
              className="absolute inset-0 h-full w-full cursor-crosshair touch-none select-none rounded-[20px]"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerLeave={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
            >
              Trình duyệt của bạn không hỗ trợ vẽ trên bảng.
            </canvas>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              size="lg"
              variant="ghost"
              className="btn-soft-paper"
              onClick={clearCanvas}
              aria-label="Xóa nét đã viết"
            >
              <Eraser aria-hidden="true" />
              Xóa bảng
            </Button>
            <Button
              type="button"
              size="lg"
              variant="ghost"
              className="btn-soft-paper"
              onClick={() => setShowGuide((value) => !value)}
              aria-pressed={showGuide}
            >
              {showGuide ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
              {showGuide ? 'Ẩn nét mẫu' : 'Hiện nét mẫu'}
            </Button>
            <Button
              type="button"
              size="lg"
              className="btn-paper"
              onClick={handleComplete}
            >
              <CheckCircle2 aria-hidden="true" />
              Hoàn thành chữ này
            </Button>
          </div>

          {isSelectedCompleted && (
            <p className="mt-3 flex justify-center">
              <span className="chip chip-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Bạn đã luyện xong chữ {selected.hanzi}
              </span>
            </p>
          )}
        </PaperCard>

        <div className="flex min-w-0 flex-col gap-4">
          <PaperCard variant="soft" className="p-4 sm:p-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-accent-strong">
              Chữ đang luyện
            </p>
            <div className="mt-3 flex items-center gap-4">
              <div className="writing-grid flex h-20 w-20 shrink-0 items-center justify-center rounded-[16px]">
                <span className="font-cn text-4xl font-bold leading-none text-el-ink">
                  {selected.hanzi}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-display text-2xl font-extrabold text-el-ink">
                  {selected.pinyin}
                </p>
                <p className="mt-0.5 break-words text-sm font-semibold text-el-ink-soft">
                  {selected.meaning}
                </p>
                <span className="chip mt-2">
                  {selected.strokes.length} nét
                </span>
              </div>
            </div>

            <h2 className="mt-4 font-display text-base font-extrabold text-el-ink">
              Thứ tự nét
            </h2>
            <ol className="mt-2 space-y-2">
              {selected.strokes.map((stroke, index: number) => (
                <li
                  key={`${selected.hanzi}-${stroke.label}-${index}`}
                  className="flex items-center gap-2"
                >
                  <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-el-border-strong bg-el-surface-inset text-xs font-extrabold text-el-ink">
                    {index + 1}
                  </span>
                  <span className="text-sm font-semibold text-el-ink-soft">
                    {stroke.label}
                  </span>
                </li>
              ))}
            </ol>
          </PaperCard>

          <PaperCard variant="soft" className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-el-ink">
                <Sparkles
                  className="h-4 w-4 text-el-accent"
                  aria-hidden="true"
                />
                Tiến độ luyện viết
              </h2>
              <span className="tnum text-sm font-extrabold text-el-accent-strong">
                {completedCount}/{WRITING_CHARACTERS.length}
              </span>
            </div>
            <ProgressBar
              className="mt-3"
              value={completedCount}
              max={WRITING_CHARACTERS.length}
              tone="success"
              label="Tiến độ luyện viết"
            />
            <p className="mt-2 text-xs font-semibold leading-relaxed text-el-ink-soft">
              Mỗi chữ hoàn thành bạn nhận thêm 15 XP.
            </p>
          </PaperCard>

          <PaperCard variant="soft" className="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Lightbulb
                className="h-4 w-4 text-el-accent"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-extrabold text-el-ink">
                Mẹo viết
              </h2>
            </div>
            <ul className="mt-2 space-y-2 text-sm font-medium leading-relaxed text-el-ink-soft">
              <li>Viết nét ngang trước, nét sổ sau.</li>
              <li>Giữ tay thoải mái, mỗi nét đi một nhịp đều.</li>
              <li>Dùng chuột hoặc ngón tay trên màn hình cảm ứng.</li>
            </ul>
          </PaperCard>
        </div>
      </div>
    </div>
  );
};

export default WritingPage;
