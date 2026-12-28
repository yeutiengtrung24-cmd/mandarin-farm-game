import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Gamepad2,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Star,
  Trophy,
} from 'lucide-react';
import { BloomDialogContent } from '@client/src/components/bloom/BloomDialog';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { PageHeader } from '@client/src/components/bloom/PageHeader';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { AssetGallery } from '@client/src/components/games/AssetGallery';
import { GamePlayer } from '@client/src/components/games/GamePlayer';
import { GAME_ICON_MAP } from '@client/src/components/games/gameIcons';
import { LeaderboardPreview } from '@client/src/components/games/LeaderboardPreview';
import { Button } from '@client/src/components/ui/button';
import { Dialog } from '@client/src/components/ui/dialog';
import { getBloomImage } from '@client/src/data/assets';
import { GAMES, type GameId, type GameMeta } from '@client/src/data/gamification';
import { useProgress } from '@client/src/state/ProgressContext';

const GamesPage: React.FC = () => {
  const { progress } = useProgress();
  const [activeGame, setActiveGame] = useState<GameMeta | null>(null);
  const [completedGames, setCompletedGames] = useState<GameId[]>([]);
  const hubRef = useRef<HTMLElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const leaderboardRef = useRef<HTMLElement>(null);

  const scrollToSection = (target: React.RefObject<HTMLElement | null>) => {
    const node = target.current;
    if (!node) return;
    node.scrollIntoView({
      behavior: progress.reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) setActiveGame(null);
  };

  const handleClose = useCallback(() => {
    setActiveGame(null);
  }, []);

  const handleFinished = useCallback((gameId: GameId) => {
    setCompletedGames((prev) =>
      prev.includes(gameId) ? prev : [...prev, gameId],
    );
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Trò chơi & Kho báu"
        title="Học mà chơi, nhớ lâu hơn"
        description="Sáu trò chơi nhỏ rèn trí nhớ, luyện nghe và phản xạ pinyin; kèm kho hình ảnh Mầm Mây và bảng xếp hạng tuần để bạn thêm động lực mỗi ngày."
        actions={
          <>
            <span className="chip chip-accent">
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              {GAMES.length} trò chơi nhỏ
            </span>
            {completedGames.length > 0 && (
              <span className="chip chip-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Đã chơi {completedGames.length}/{GAMES.length}
              </span>
            )}
            <Link
              to="/dashboard"
              className="focus-ring btn-soft-paper inline-flex min-h-10 items-center gap-1.5 px-3.5 text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Về tổng quan
            </Link>
          </>
        }
      />

      <nav
        aria-label="Đi nhanh trong trang"
        className="mb-6 flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => scrollToSection(hubRef)}
          className="focus-ring btn-soft-paper inline-flex min-h-11 items-center gap-1.5 px-4 text-sm"
        >
          <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          Trò chơi
        </button>
        <button
          type="button"
          onClick={() => scrollToSection(galleryRef)}
          className="focus-ring btn-soft-paper inline-flex min-h-11 items-center gap-1.5 px-4 text-sm"
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          Kho báu hình ảnh
        </button>
        <button
          type="button"
          onClick={() => scrollToSection(leaderboardRef)}
          className="focus-ring btn-soft-paper inline-flex min-h-11 items-center gap-1.5 px-4 text-sm"
        >
          <Trophy className="h-4 w-4" aria-hidden="true" />
          Bảng xếp hạng
        </button>
      </nav>

      <div className="space-y-10 sm:space-y-12">
        <section id="tro-choi" ref={hubRef} className="scroll-mt-24">
          <div className="mb-4 min-w-0">
            <h2 className="font-display flex flex-wrap items-center gap-2 text-[22px] font-extrabold tracking-tight text-el-ink sm:text-[26px]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-el-border-strong bg-el-accent-soft">
                <Gamepad2 className="h-4 w-4 text-el-accent-strong" aria-hidden="true" />
              </span>
              Sáu trò chơi nhỏ
            </h2>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-el-ink-soft">
              Mỗi lượt chơi chỉ vài phút, kết thúc là có XP — chọn một trò để bắt
              đầu nhé.
            </p>
          </div>

          <div
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
            data-ai-section-type="card-list"
          >
            {GAMES.map((game: GameMeta, index: number) => {
              const GameIcon = GAME_ICON_MAP[game.id];
              const played = completedGames.includes(game.id);
              return (
                <PaperCard
                  key={game.id}
                  tape={index % 3 === 0 ? 'coral' : false}
                  className="hover-lift flex min-w-0 flex-col gap-3 p-3.5 sm:p-4"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] border border-el-border bg-el-surface-inset">
                    <KitImage
                      src={getBloomImage(game.cover)}
                      alt={`Minh họa trò chơi ${game.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="chip chip-accent absolute left-2.5 top-2.5">
                      <GameIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {game.tag}
                    </span>
                    <span className="stamp absolute right-2.5 top-2.5">
                      <Star
                        className="h-3.5 w-3.5 text-[var(--yt-gold)]"
                        aria-hidden="true"
                      />
                      <span className="tnum">+{game.xp} XP</span>
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="font-display text-lg font-extrabold leading-tight text-el-ink">
                      {game.title}
                    </h3>
                    <p className="text-sm font-bold text-el-accent-strong">
                      {game.subtitle}
                    </p>
                    <p className="text-[13px] font-medium leading-relaxed text-el-ink-soft">
                      {game.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {game.minutes} phút
                    </span>
                    {played && (
                      <span className="chip chip-success">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã chơi
                      </span>
                    )}
                  </div>

                  <Button
                    type="button"
                    className="btn-paper min-h-11 w-full px-4"
                    onClick={() => setActiveGame(game)}
                    data-ai-section-type="button"
                  >
                    {played ? (
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    )}
                    {played ? 'Chơi lại' : 'Chơi ngay'}
                  </Button>
                </PaperCard>
              );
            })}
          </div>
        </section>

        <section id="kho-bau-hinh-anh" ref={galleryRef} className="scroll-mt-24">
          <AssetGallery />
        </section>

        <section id="bang-xep-hang" ref={leaderboardRef} className="scroll-mt-24">
          <LeaderboardPreview />
        </section>
      </div>

      <Dialog open={activeGame !== null} onOpenChange={handleDialogOpenChange}>
        {activeGame && (
          <BloomDialogContent className="max-w-2xl">
            <GamePlayer
              key={activeGame.id}
              game={activeGame}
              onClose={handleClose}
              onFinished={handleFinished}
            />
          </BloomDialogContent>
        )}
      </Dialog>
    </div>
  );
};

export default GamesPage;
