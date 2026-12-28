import {
  Headphones,
  LayoutGrid,
  ListOrdered,
  PenLine,
  Timer,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import type { GameId } from '@client/src/data/gamification';

export const GAME_ICON_MAP: Record<GameId, LucideIcon> = {
  matching: LayoutGrid,
  listening: Headphones,
  speed: Timer,
  pinyin: Volume2,
  sentence: ListOrdered,
  fill: PenLine,
};
