// The Mandarin Corner's study deeds: finishing a lesson, quiz, game, dialogue, reading or writing
// activity in the panel pays farm + personal XP and coins into the wallet — the "play while you learn"
// loop. A correct-answer streak (combo) additionally pays a seed packet of an unlocked crop.
// Rate-limited per player per farm day so the bonus stays a treat, never a farm.
import { ERR } from '../../net/protocol.js';
import { V } from '../schema.js';
import { dayOf, capTake, capUsed } from '../coop.js';
import { creditXp, payPrize } from '../progress.js';
import { grant } from '../economy.js';

/** Study awards a player may earn per farm day, and the biggest single award. */
export const MANDARIN_STUDY = Object.freeze({ perDay: 200, maxXp: 60 });

/**
 * Farm coins a study deed pays, by kind: the bigger the finished activity, the bigger the purse.
 * The tutor popup's single-question quiz is 'mini' (the cheap one); a full panel quiz or exam is
 * 'quiz'/'lesson' and pays up to the cap.
 */
const STUDY_COINS = Object.freeze({
  mini: 7, vocab: 8, talk: 8, read: 8, write: 8, song: 8, game: 30, quiz: 40, lesson: 40,
});
const COINS_CAP = 100;

/** Streaks that pay a seed packet: the 3rd and 5th correct answer in a row, then every 5th after. */
const comboPays = (combo) => combo >= 3 && (combo === 3 || combo === 5 || combo % 5 === 0);

const studyCoins = (kind, xp) => Math.min(COINS_CAP, (STUDY_COINS[kind] ?? 10) + xp);

export const mandarinStudy = {
  schema: {
    kind: V.oneOf('lesson', 'quiz', 'game', 'talk', 'read', 'write', 'vocab', 'song', 'mini'),
    xp: V.int(1, MANDARIN_STUDY.maxXp),
    combo: V.opt(V.int(0, 99)),
  },
  check(state, a, ctx) {
    return capUsed(state, ctx.pid, 'study', dayOf(state, ctx.now)) >= MANDARIN_STUDY.perDay
      ? ERR.COOLDOWN : null;
  },
  apply(tx, a, ctx) {
    if (!capTake(tx, ctx.pid, 'study', MANDARIN_STUDY.perDay, dayOf(tx.state, ctx.now))) return;
    creditXp(tx, ctx, null, a.xp, { by: ctx.pid });
    const coins = studyCoins(a.kind, a.xp);
    grant(tx, ctx, coins, 'mandarin study');
    const combo = a.combo ?? 0;
    const paid = comboPays(combo) ? payPrize(tx, ctx, null, { seedPacket: 1 }, 'mandarin combo') : null;
    tx.emit({
      e: 'studyDone', kind: a.kind, xp: a.xp, coins, combo,
      seeds: paid?.seeds ?? null, by: ctx.pid,
    });
  },
};
