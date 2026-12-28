import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { SpeakButton } from '@client/src/components/bloom/SpeakButton';
import { ProgressBar } from '@client/src/components/bloom/ProgressBar';
import { Button } from '@client/src/components/ui/button';
import {
  DIALOGUES,
  getDialogue,
  type DialogueQuality,
  type DialogueScenario,
} from '@client/src/data/dialogues';
import { getBloomImage } from '@client/src/data/assets';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

interface QualityMeta {
  label: string;
  chipClass: string;
}

const QUALITY_META: Record<DialogueQuality, QualityMeta> = {
  great: { label: 'Tự nhiên lắm!', chipClass: 'chip chip-success' },
  ok: { label: 'Khá ổn', chipClass: 'chip chip-violet' },
  try: { label: 'Có thể nói tự nhiên hơn', chipClass: 'chip chip-accent' },
};

interface ScenarioPickerProps {
  completedIds: string[];
}

const ScenarioPicker: React.FC<ScenarioPickerProps> = ({ completedIds }) => {
  return (
    <>
      <PageHeader
        eyebrow="Hội thoại nhập vai"
        title="Trò chuyện một chút cùng cô Mai và Mầm Mây"
        description="Chọn một tình huống đời thường, đọc câu của nhân vật rồi chọn cách trả lời tự nhiên nhất. Bạn luôn chủ động bấm “Tiếp tục” để đi tiếp từng lượt."
      />
      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
        {DIALOGUES.map((scenario: DialogueScenario, index: number) => {
          const done = completedIds.includes(scenario.id);
          return (
            <PaperCard
              key={scenario.id}
              tape={index % 2 === 0 ? 'coral' : 'gold'}
              className="rise hover-lift flex flex-col gap-4 p-4 sm:p-5"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[16px] border-2 border-el-border-strong">
                <KitImage
                  src={getBloomImage(scenario.cover)}
                  alt={scenario.title}
                  width={640}
                  height={360}
                  sizes="(min-width: 768px) 45vw, 92vw"
                  className="h-full w-full"
                />
                <span className="chip chip-accent absolute left-2.5 top-2.5">
                  {scenario.level}
                </span>
                {done && (
                  <span className="chip chip-success absolute right-2.5 top-2.5">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã xong
                  </span>
                )}
              </div>

              <div className="flex items-start gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-el-border-strong">
                  <KitImage
                    src={getBloomImage(scenario.npcAvatar)}
                    alt={scenario.npcName}
                    width={48}
                    height={48}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-el-accent-strong">
                    {scenario.npcName} · {scenario.npcRole}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-extrabold leading-tight text-el-ink">
                    {scenario.title}
                  </h2>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                    {scenario.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {scenario.minutes} phút
                </span>
                <span className="chip">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {scenario.turns.length} lượt
                </span>
                <span className="chip chip-accent">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  +{scenario.xp} XP
                </span>
              </div>

              <Button
                asChild
                size="lg"
                className="btn-paper mt-auto w-full sm:w-auto sm:self-start"
              >
                <Link to={`/dialogue/${scenario.id}`}>
                  <MessageCircle aria-hidden="true" />
                  {done ? 'Luyện lại' : 'Bắt đầu hội thoại'}
                  <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            </PaperCard>
          );
        })}
      </div>
    </>
  );
};

interface RolePlayViewProps {
  scenario: DialogueScenario;
}

const RolePlayView: React.FC<RolePlayViewProps> = ({ scenario }) => {
  const { progress, completeDialogue } = useProgress();
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(
    null,
  );
  const [showReply, setShowReply] = useState(false);
  const [finished, setFinished] = useState(false);
  const [rewardedFirstTime, setRewardedFirstTime] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    setTurnIndex(0);
    setSelectedOptionIndex(null);
    setShowReply(false);
    setFinished(false);
    setRewardedFirstTime(null);
  }, [scenario.id]);

  const turns = scenario.turns;
  const totalTurns = turns.length;
  const safeTurnIndex = totalTurns > 0 ? Math.min(turnIndex, totalTurns - 1) : 0;
  const turn = totalTurns > 0 ? turns[safeTurnIndex] : undefined;
  const selectedOption =
    turn && selectedOptionIndex !== null
      ? turn.options[selectedOptionIndex]
      : undefined;
  const completed = progress.completedDialogues.includes(scenario.id);
  const isLastTurn = safeTurnIndex >= totalTurns - 1;
  const progressTurn = finished
    ? totalTurns
    : Math.min(totalTurns, safeTurnIndex + (showReply ? 1 : 0));

  const handleSelectOption = (index: number) => {
    if (selectedOptionIndex !== null) return;
    setSelectedOptionIndex(index);
    setShowReply(true);
  };

  const handleAdvance = () => {
    if (selectedOptionIndex === null) return;
    if (isLastTurn) {
      const firstTime = completeDialogue(scenario.id, scenario.xp);
      setRewardedFirstTime(firstTime);
      setFinished(true);
      return;
    }
    setTurnIndex(safeTurnIndex + 1);
    setSelectedOptionIndex(null);
    setShowReply(false);
  };

  const handleRestart = () => {
    setTurnIndex(0);
    setSelectedOptionIndex(null);
    setShowReply(false);
    setFinished(false);
    setRewardedFirstTime(null);
  };

  if (!turn) return null;

  const qualityMeta = selectedOption
    ? QUALITY_META[selectedOption.quality]
    : null;

  return (
    <>
      <PageHeader
        backTo="/dialogue"
        backLabel="Chọn tình huống khác"
        eyebrow={`${scenario.level} · Hội thoại`}
        title={scenario.title}
        description={scenario.subtitle}
        actions={
          completed ? (
            <span className="chip chip-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Đã hoàn thành
            </span>
          ) : undefined
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PaperCard className="min-w-0 p-0">
          <div className="relative h-28 w-full overflow-hidden rounded-t-[calc(var(--el-radius)+4px)] sm:h-32">
            <KitImage
              src={getBloomImage(scenario.cover)}
              alt={scenario.title}
              width={960}
              height={320}
              sizes="(min-width: 1024px) 70vw, 100vw"
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--el-ink)_66%,transparent)] via-[color-mix(in_srgb,var(--el-ink)_18%,transparent)] to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-3 sm:p-4">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-el-surface-solid">
                <KitImage
                  src={getBloomImage(scenario.npcAvatar)}
                  alt={scenario.npcName}
                  width={48}
                  height={48}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 text-el-surface-solid">
                <p className="font-display text-lg font-extrabold leading-tight">
                  {scenario.npcName}
                </p>
                <p className="text-xs font-semibold opacity-90">
                  {scenario.npcRole}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <p className="paper-inset flex items-start gap-2 p-3 text-sm font-medium italic leading-relaxed text-el-ink-soft">
              <Sparkles
                className="mt-0.5 h-4 w-4 shrink-0 text-el-accent"
                aria-hidden="true"
              />
              <span>{scenario.intro}</span>
            </p>

            {finished && (
              <div className="rise flex flex-col items-center gap-4 px-2 py-4 text-center sm:py-8">
                <KitImage
                  src={getBloomImage('mascot-5', 'mascot-reading')}
                  alt="Mầm Mây chúc mừng bạn"
                  width={180}
                  height={180}
                  className="h-36 w-36 object-contain sm:h-44 sm:w-44"
                />
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-el-ink sm:text-3xl">
                    Hoàn thành hội thoại!
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-sm font-medium leading-relaxed text-el-ink-soft">
                    Bạn đã đi hết {totalTurns} lượt trò chuyện “{scenario.title}”
                    cùng {scenario.npcName}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {rewardedFirstTime ? (
                    <span className="chip chip-accent">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />+
                      {scenario.xp} XP
                    </span>
                  ) : (
                    <span className="chip">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Đã ôn lại
                    </span>
                  )}
                  <span className="chip chip-violet">{scenario.level}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="lg"
                    className="btn-paper"
                    onClick={handleRestart}
                  >
                    <RotateCcw aria-hidden="true" />
                    Luyện lại
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="ghost"
                    className="btn-soft-paper"
                  >
                    <Link to="/dialogue">
                      <Users aria-hidden="true" />
                      Tình huống khác
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {!finished && (
              <>
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-el-ink-soft">
                  <span>
                    Lượt {safeTurnIndex + 1}/{totalTurns}
                  </span>
                  <span className="tnum">
                    {scenario.npcName} đang chờ bạn
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-2xl border-2 border-el-border-strong sm:h-11 sm:w-11">
                    <KitImage
                      src={getBloomImage(scenario.npcAvatar)}
                      alt={scenario.npcName}
                      width={44}
                      height={44}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1 rounded-[20px] rounded-tl-md border-2 border-el-border-strong bg-el-surface-solid p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-cn text-lg font-bold leading-relaxed text-el-ink sm:text-xl">
                        {turn.npc.hanzi}
                      </p>
                      <SpeakButton
                        text={turn.npc.hanzi}
                        label={`Nghe ${scenario.npcName} nói`}
                      />
                    </div>
                    <p className="mt-1.5 break-words text-sm font-bold text-el-accent-strong">
                      {turn.npc.pinyin}
                    </p>
                    <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                      {turn.npc.meaning}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-el-ink-soft">
                    Bạn sẽ trả lời thế nào?
                  </p>
                  {turn.options.map((option, index: number) => {
                    const chosen = selectedOptionIndex === index;
                    const locked = selectedOptionIndex !== null;
                    return (
                      <button
                        key={`${turn.id}-${index}`}
                        type="button"
                        onClick={() => handleSelectOption(index)}
                        aria-pressed={chosen}
                        aria-disabled={locked}
                        className={cn(
                          'focus-ring w-full rounded-[18px] border-2 px-4 py-3 text-left transition-colors',
                          chosen
                            ? 'border-el-accent bg-el-accent-soft'
                            : 'border-el-border-strong bg-el-surface-solid hover:border-el-accent hover:bg-el-surface-hover',
                          locked && !chosen && 'cursor-default opacity-50',
                        )}
                      >
                        <span className="block break-words font-cn text-base font-bold leading-relaxed text-el-ink">
                          {option.text}
                        </span>
                        <span className="mt-1 block break-words text-xs font-bold text-el-accent-strong">
                          {option.pinyin}
                        </span>
                        <span className="mt-0.5 block break-words text-sm font-medium text-el-ink-soft">
                          {option.meaning}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {showReply && selectedOption && qualityMeta && (
                  <div className="rise flex flex-col gap-3">
                    <div className="flex justify-end">
                      <div className="max-w-[90%] rounded-[20px] rounded-br-md border-2 border-el-accent bg-el-accent-soft p-3 sm:p-4">
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-accent-strong">
                          Bạn
                        </p>
                        <p className="mt-1 break-words font-cn text-base font-bold leading-relaxed text-el-ink sm:text-lg">
                          {selectedOption.text}
                        </p>
                        <p className="mt-1 break-words text-xs font-bold text-el-accent-strong">
                          {selectedOption.pinyin}
                        </p>
                        <p className="mt-0.5 text-sm font-medium leading-relaxed text-el-ink-soft">
                          {selectedOption.meaning}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-2xl border-2 border-el-border-strong sm:h-11 sm:w-11">
                        <KitImage
                          src={getBloomImage(scenario.npcAvatar)}
                          alt={scenario.npcName}
                          width={44}
                          height={44}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1 rounded-[20px] rounded-tl-md border-2 border-el-border-strong bg-el-surface-solid p-3 sm:p-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 font-cn text-base font-bold leading-relaxed text-el-ink sm:text-lg">
                            {selectedOption.reply.hanzi}
                          </p>
                          <SpeakButton
                            text={selectedOption.reply.hanzi}
                            label={`Nghe ${scenario.npcName} trả lời`}
                          />
                        </div>
                        <p className="mt-1.5 break-words text-sm font-bold text-el-accent-strong">
                          {selectedOption.reply.pinyin}
                        </p>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                          {selectedOption.reply.meaning}
                        </p>
                        <span className={cn('mt-3', qualityMeta.chipClass)}>
                          {qualityMeta.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="lg"
                        className="btn-paper"
                        onClick={handleAdvance}
                      >
                        {isLastTurn ? 'Hoàn thành hội thoại' : 'Tiếp tục'}
                        <ChevronRight aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </PaperCard>

        <div className="flex min-w-0 flex-col gap-4">
          <PaperCard variant="soft" className="p-4 sm:p-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-el-accent-strong">
              Tình huống
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-el-border-strong">
                <KitImage
                  src={getBloomImage(scenario.npcAvatar)}
                  alt={scenario.npcName}
                  width={48}
                  height={48}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-extrabold text-el-ink">
                  {scenario.npcName}
                </p>
                <p className="text-xs font-semibold text-el-ink-soft">
                  {scenario.npcRole}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="chip chip-violet">{scenario.level}</span>
              <span className="chip">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {scenario.minutes} phút
              </span>
              <span className="chip chip-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />+
                {scenario.xp} XP
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-el-ink-soft">
                <span>Tiến độ lượt</span>
                <span className="tnum">
                  {progressTurn}/{totalTurns}
                </span>
              </div>
              <ProgressBar
                className="mt-2"
                value={progressTurn}
                max={totalTurns}
                tone={finished ? 'success' : 'accent'}
                label="Tiến độ hội thoại"
              />
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {turns.map((turnItem, index: number) => {
                  const done = finished || index < safeTurnIndex;
                  const current = !finished && index === safeTurnIndex;
                  return (
                    <span
                      key={turnItem.id}
                      aria-hidden="true"
                      className={cn(
                        'h-2.5 w-2.5 rounded-full border',
                        done
                          ? 'border-status-success bg-status-success'
                          : current
                            ? 'border-el-accent bg-el-accent'
                            : 'border-el-border-strong bg-el-surface-inset',
                      )}
                    />
                  );
                })}
              </div>
            </div>

            <div className="paper-inset mt-4 p-3">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-el-ink-soft">
                Mục tiêu
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-el-ink-soft">
                Trả lời tự nhiên qua {totalTurns} lượt và hoàn thành hội thoại
                để nhận {scenario.xp} XP.
              </p>
            </div>
          </PaperCard>

          <PaperCard variant="soft" className="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Lightbulb
                className="h-4 w-4 text-el-accent"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-extrabold text-el-ink">
                Mẹo nhỏ
              </h2>
            </div>
            <ul className="mt-2 space-y-2 text-sm font-medium leading-relaxed text-el-ink-soft">
              <li>Đọc to câu trả lời trước khi chọn.</li>
              <li>Nghe lại bằng nút loa nếu chưa rõ.</li>
            </ul>
          </PaperCard>
        </div>
      </div>
    </>
  );
};

const DialoguePage: React.FC = () => {
  const { dialogueId } = useParams<{ dialogueId?: string }>();
  const { progress } = useProgress();

  if (!dialogueId) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <ScenarioPicker completedIds={progress.completedDialogues} />
      </div>
    );
  }

  const scenario = getDialogue(dialogueId);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <RolePlayView key={scenario.id} scenario={scenario} />
    </div>
  );
};

export default DialoguePage;
