// The Mandarin Corner study rewards (shared/rules/actions/mandarin.js): farm coins + XP per finished
// activity, a seed packet on answer streaks (combo 3/5/…), and the raised 200-a-day cap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERR } from '../shared/net/protocol.js';
import { makeFarm, run, must, T0 } from './helpers.js';

const study = (s, args, o) => must(s, 'mandarinStudy', args, o);
const done = (r) => r.tx.events.find((e) => e.e === 'studyDone');

test('mandarinStudy: coins and XP land in the wallet and the farm, studyDone carries the payout', () => {
  const s = makeFarm();
  const coins0 = s.farm.wallet.coins;
  const xp0 = s.farm.xp;
  const r = study(s, { kind: 'mini', xp: 8, combo: 1 });
  assert.equal(s.farm.wallet.coins, coins0 + 15);          // mini base 7 + xp 8
  assert.equal(s.farm.xp, xp0 + 8);
  const ev = done(r);
  assert.equal(ev.kind, 'mini');
  assert.equal(ev.xp, 8);
  assert.equal(ev.coins, 15);
  assert.equal(ev.combo, 1);
  assert.equal(ev.seeds, null);
});

test('mandarinStudy: a big finish pays up to the coin cap', () => {
  const s = makeFarm();
  const coins0 = s.farm.wallet.coins;
  const r = study(s, { kind: 'lesson', xp: 60 });
  // the study payout itself is capped at 100 (a level-up may add its own granted coins on top)
  assert.equal(done(r).coins, 100);
  assert.ok(s.farm.wallet.coins - coins0 >= 100);
});

test('mandarinStudy: combo streaks pay a seed packet of an unlocked crop', () => {
  const s = makeFarm();
  const seeds0 = JSON.stringify(s.farm.seeds ?? {});
  const r = study(s, { kind: 'mini', xp: 8, combo: 3 });
  const ev = done(r);
  assert.ok(ev.seeds, 'combo 3 pays seeds');
  assert.ok(ev.seeds.crop && ev.seeds.n > 0);
  assert.notEqual(JSON.stringify(s.farm.seeds ?? {}), seeds0);
  assert.ok((s.farm.seeds[ev.seeds.crop] ?? 0) >= ev.seeds.n);
});

test('mandarinStudy: off-milestone combos pay coins but no packet', () => {
  for (const combo of [1, 2, 4, 6, 7, 8, 9]) {
    const s = makeFarm();
    const r = study(s, { kind: 'mini', xp: 8, combo });
    assert.equal(done(r).seeds, null, `combo ${combo}`);
  }
});

test('mandarinStudy: the daily cap is 200 study deeds, then COOLDOWN', () => {
  const s = makeFarm();
  for (let i = 0; i < 200; i++) study(s, { kind: 'vocab', xp: 5 });
  const r = run(s, 'mandarinStudy', { kind: 'vocab', xp: 5 });
  assert.equal(r.ok, false);
  assert.equal(r.code, ERR.COOLDOWN);
});

test('mandarinStudy: bad args are refused before any payout', () => {
  const s = makeFarm();
  const coins0 = s.farm.wallet.coins;
  for (const args of [
    { kind: 'nope', xp: 5 },
    { kind: 'mini', xp: 0 },
    { kind: 'mini', xp: 61 },
    { kind: 'mini', xp: 5, combo: 100 },
    { kind: 'mini', xp: 5, combo: -1 },
  ]) {
    const r = run(s, 'mandarinStudy', args);
    assert.equal(r.ok, false, JSON.stringify(args));
  }
  assert.equal(s.farm.wallet.coins, coins0);
});

// ---- the lesson gate: farm level N needs lesson N-1 chốt-bài'd by EVERY joined player -------------------------

const gate = (s, lesson, o) => must(s, 'lessonGate', { lesson }, o);

test('lessonGate: XP past the certified lessons parks in xpHeld, both players must chốt-bài', () => {
  const s = makeFarm();
  s.farm.lessonGate = { p1: 0, p2: 0 };                 // nobody certified: counted XP caps at 24 (level 1)
  study(s, { kind: 'mini', xp: 8 });
  assert.equal(s.farm.xp, 8);
  study(s, { kind: 'mini', xp: 30 });                   // room 16 counts, 14 parks
  assert.equal(s.farm.xp, 24);
  assert.equal(s.farm.xpHeld, 14);
  gate(s, 1, { pid: 'p1' });                            // p2 still at 0: the cap does not move
  assert.equal(s.farm.xpHeld, 14);
  assert.equal(s.farm.xp, 24);
  gate(s, 1, { pid: 'p2' });                            // both at lesson 1: cap = xpForLevel(3)-1 = 79
  assert.equal(s.farm.xpHeld, 0);
  assert.equal(s.farm.xp, 38);                          // level 2 reached only now
});

test('lessonGate: the minimum of both players rules; a repeat certification changes nothing', () => {
  const s = makeFarm();
  s.farm.lessonGate = { p1: 5, p2: 2 };                 // effective gate 2 -> cap xpForLevel(4)-1 = 219
  s.farm.xp = 200;                                      // test write: 19 XP of room left under the cap
  study(s, { kind: 'mini', xp: 60 });                   // 19 counts, 41 parks
  assert.equal(s.farm.xp, 219);
  assert.equal(s.farm.xpHeld, 41);
  gate(s, 6, { pid: 'p1' });                            // p2 still 2: nothing releases
  assert.equal(s.farm.xpHeld, 41);
  const r = gate(s, 3, { pid: 'p2' });                  // gate 3 -> cap 679: all 41 release
  assert.equal(s.farm.xpHeld, 0);
  assert.equal(s.farm.xp, 260);
  assert.equal(r.tx.events.at(-1).e, 'lessonGate');
  const again = gate(s, 3, { pid: 'p2' });              // already certified: accepted, no writes
  assert.equal(s.farm.xp, 260);
  assert.ok(again.ok);
});

test('lessonGate: bad lessons are refused; personal XP is never held', () => {
  const s = makeFarm();
  s.farm.lessonGate = { p1: 0, p2: 0 };
  for (const lesson of [0, 1096, -1, 1.5, 'x']) {
    const r = run(s, 'lessonGate', { lesson });
    assert.equal(r.ok, false, JSON.stringify(lesson));
  }
  const p1xp = s.players.p1.xp;
  study(s, { kind: 'mini', xp: 50 });                   // farm XP held past 24, personal XP still lands
  assert.equal(s.farm.xpHeld, 26);
  assert.equal(s.players.p1.xp, p1xp + 50);
});
