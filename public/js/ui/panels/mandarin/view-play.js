// Practice tab: the ported Yêu Tiếng Trung drills (data/ytt-*.js, lazy) — hsk quiz, millionaire,
// minimal pairs, listening, the sentence builder, and a memory match game over the ~11k-word pool.
// Each finished run awards its XP once per run (replays still award the flat XP).
import { h } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES } from './data.js';
import { progress } from './store.js';
import { bloomImg, decoImg, xpNote, backBtn, chip, bar } from './bits.js';
import { QuizRunner } from './view-quiz.js';
import {
  loadYtt, farmStudy, quizBankToQuiz, millionaireToQuiz, minimalPairQuestions, listeningToQuiz,
} from './ytt.js';
import { loadPool } from './vocab-pool.js';
import { bumpQuest } from './daily-quests.js';

const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;

// The ported drills: bigger question banks than the old course games. xp is the flat award for a
// finished run; the farm-side bonus goes through farmStudy.
const YTT_GAMES = [
  { id: 'hskquiz', xp: 40, cover: 'mascot-7', build: (g, tk) => quizBankToQuiz(tk.QUIZ_QUESTIONS_EXTENDED, { count: 10, seed: 'hskquiz' }) },
  { id: 'millionaire', xp: 50, cover: 'mascot-11', build: (g, tk) => millionaireToQuiz(g.MILLIONAIRE_QUESTION_BANK, { count: 15, seed: 'millionaire' }) },
  { id: 'minimal', xp: 40, cover: 'mascot-9', build: (g) => minimalPairQuestions([...g.MINIMAL_PAIRS, ...g.MINIMAL_PAIRS_GENERATED], { count: 12, seed: 'minimal' }) },
  { id: 'listen2', xp: 40, cover: 'mascot-13', build: (g) => listeningToQuiz(g.LISTENING_CHALLENGES, { count: 10, seed: 'listen2' }) },
];

const EXTRA_GAMES = [
  { id: 'builder', xp: 45, cover: 'mascot-15' },
  { id: 'memory', xp: 30, cover: 'mascot-5' },
];

export function mountPlay(body, ctx) {
  const pid = ctx.store.pid;
  let view = { kind: 'list' };
  let runner = null;
  let ytt = { status: 'loading' };

  // the ported question banks + word pool land lazily; when they do, refresh an open game list
  Promise.all([loadYtt('games'), loadYtt('talk'), loadPool()]).then(([g, tk, pool]) => {
    ytt = { status: 'ready', g, tk, pool };
    if (view.kind === 'list' && body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });

  function award(resultXp, farmKind = 'game') {
    const r = progress.awardXp(pid, resultXp);
    if (resultXp > 0) farmStudy(ctx, farmKind, resultXp);
    return xpNote(ctx, { p: r.p, xp: resultXp, leveledUp: r.leveledUp, newBadges: r.newBadges.map(badgeName) });
  }

  function yttCard(g) {
    return h('button.mn-game', {
      type: 'button', dataset: { yttgame: g.id },
      on: { click: () => { view = { kind: 'ytt', id: g.id }; render(); } },
    },
      bloomImg(g.cover, 'mn-game-img'),
      h('span.mn-game-body',
        h('span.mn-lesson-title', t(`mandarin.ytt.game.${g.id}`)),
        h('span.mn-lesson-sub', t(`mandarin.ytt.game.${g.id}Sub`)),
        h('span.mn-lesson-meta', chip(t('mandarin.ytt.bank')), chip(t('mandarin.xpGain', { n: g.xp }), 'mn-chip-gold'))));
  }

  function listView() {
    body.replaceChildren(
      h('div.mn-hero', bloomImg('mascot-5', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-pagoda-silhouette.svg'),
        h('div.mn-hero-text',
          h('h3.mn-h', t('mandarin.play.heroTitle')),
          h('p.mn-sub', t('mandarin.play.heroSub')))));
    if (ytt.status === 'ready') {
      body.append(h('div.mn-games', [...YTT_GAMES, ...EXTRA_GAMES].map(yttCard)));
    } else if (ytt.status === 'loading') {
      body.append(h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading')));
    }
  }

  function head(title, extra = []) {
    return h('div', backBtn(() => { view = { kind: 'list' }; render(); }),
      h('h3.mn-h', title), ...extra);
  }

  // ---- memory match: flip cards pairing hanzi ↔ meaning from the word pool -------------------------
  function memoryView() {
    body.replaceChildren(
      head(t('mandarin.ytt.game.memory'), [chip(t('mandarin.xpGain', { n: 30 }), 'mn-chip-gold')]),
      h('p.mn-sub', t('mandarin.ytt.game.memorySub')));
    const words = (ytt.pool?.all ?? []).filter((w) => w.meaning && w.hanzi.length <= 4);
    if (words.length < 6) { body.append(h('p.mn-muted', '…')); return; }
    const picked = [];
    const bag = [...words];
    for (let i = bag.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    for (const w of bag) { if (picked.length >= 6) break; if (!picked.some((x) => x.id === w.id)) picked.push(w); }
    const cards = picked.flatMap((w) => [
      { key: `${w.id}-h`, face: w.hanzi, match: w.id, kind: 'hanzi' },
      { key: `${w.id}-m`, face: w.meaning, match: w.id, kind: 'mean' },
    ]).sort(() => Math.random() - 0.5);

    let open = [], matched = 0, lock = false;
    const grid = h('div.mn-memory');
    const status = h('p.mn-sub');
    const finish = () => {
      if (matched >= picked.length) {
        const note = award(30);
        status.append(h('div', note));
        bumpQuest(pid, 'craft', 'memory');
      }
    };
    for (const c of cards) {
      const btn = h('button.mn-mem', { type: 'button', dataset: { key: c.key } }, '?');
      btn.addEventListener('click', () => {
        if (lock || btn.disabled || btn.dataset.open === '1') return;
        btn.dataset.open = '1'; btn.textContent = c.face; btn.classList.add('on');
        open.push({ btn, c });
        if (open.length < 2) return;
        lock = true;
        const [a, b] = open; open = [];
        if (a.c.match === b.c.match && a.c.kind !== b.c.kind) {
          matched += 1;
          a.btn.disabled = b.btn.disabled = true;
          a.btn.classList.add('ok'); b.btn.classList.add('ok');
          status.textContent = `✓ ${matched}/${picked.length}`;
          lock = false; finish();
        } else {
          setTimeout(() => {
            a.btn.dataset.open = '0'; a.btn.textContent = '?'; a.btn.classList.remove('on');
            b.btn.dataset.open = '0'; b.btn.textContent = '?'; b.btn.classList.remove('on');
            lock = false;
          }, 800);
        }
      });
      grid.append(btn);
    }
    body.append(status, grid);
  }

  // ---- the ported drills (ytt-* data) ----------------------------------------------------------------

  function yttGameView(id) {
    if (id === 'builder') { hskBuilderView(); return; }
    if (id === 'memory') { memoryView(); return; }
    const def = YTT_GAMES.find((x) => x.id === id);
    if (!def || ytt.status !== 'ready') { listView(); return; }
    const questions = def.build(ytt.g, ytt.tk);
    if (!questions.length) { listView(); return; }
    runner = QuizRunner(body, questions, {
      back: { onClick: () => { view = { kind: 'list' }; render(); } },
      onDone: ({ correct, total }) => {
        const xp = Math.round((correct / total) * def.xp);
        award(xp);
        setTimeout(() => { view = { kind: 'list' }; render(); }, 1200);
      },
    });
  }

  // HSK sentence builder: Vietnamese prompt -> tap word tiles into the Chinese sentence.
  function hskBuilderView() {
    const items = ytt.status === 'ready'
      ? ytt.g.SENTENCE_BUILDER_EXTENDED.slice(0, 8)
      : [];
    if (!items.length) { listView(); return; }
    const challenges = items.map((it) => ({
      promptVi: it.vietnamesePrompt ?? it.englishMeaning ?? '',
      answer: (it.correctWords ?? []).join(''),
      tokens: it.correctWords ?? [],
      pinyin: it.pinyin ?? '',
      note: it.grammarNote ?? it.englishMeaning ?? '',
    }));
    let index = 0, chosen = [], checked = false, isCorrect = false, correctCount = 0, done = false;

    function draw() {
      const ch = challenges[index];
      if (!ch) return;
      const shuffled = ch.tokens.map((tok, ti) => ({ tok, ti }));
      // stable-ish shuffle per round
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = (index * 7 + i * 13) % (i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const used = new Set(chosen);
      const selTokens = chosen.map((ti) => shuffled[ti].tok);
      const allUsed = chosen.length === shuffled.length;
      body.replaceChildren(
        backBtn(() => { view = { kind: 'list' }; render(); }),
        h('h3.mn-h', t('mandarin.ytt.game.builder')),
        h('div.mn-quiz-head',
          h('span.mn-chip.mn-chip-accent', t('mandarin.q.progress', { i: index + 1, n: challenges.length })),
          h('span.mn-chip.mn-chip-ok', `✓ ${correctCount}`)),
        bar((checked ? index + 1 : index) / challenges.length),
        h('div.mn-paper', h('p.mn-paper-label', t('mandarin.play.meaningVi')), h('p.mn-paper-text', ch.promptVi)),
        h('div', h('div.mn-row-head', h('p.mn-label', t('mandarin.play.yourAnswer')), checked ? null : h('button.btn.btn--ghost', {
          type: 'button', disabled: !chosen.length,
          on: { click: () => { chosen = []; draw(); } },
        }, t('mandarin.play.clear')))),
          h(`div.mn-answer${checked ? (isCorrect ? '.ok' : '.bad') : ''}`,
            selTokens.length === 0
              ? h('span.mn-muted', t('mandarin.play.tapTiles'))
              : selTokens.map((tok, pos) => h('button.mn-token', {
                type: 'button', disabled: checked,
                on: { click: () => { if (!checked) { chosen = chosen.filter((_, i) => i !== pos); draw(); } } },
              }, tok))),
        checked ? null : h('div.mn-tiles', shuffled.map((s, si) => used.has(si) ? null : h('button.mn-token.pick', {
          type: 'button', on: { click: () => { if (!checked && !used.has(si)) { chosen = [...chosen, si]; draw(); } } },
        }, s.tok))),
        checked ? h('div.mn-verdict.ok',
          h('p.mn-paper-text', ch.answer),
          h('p.mn-pinyin', ch.pinyin),
          ch.note ? h('p.mn-muted', ch.note) : null,
          h('button.btn', {
            type: 'button',
            on: { click: () => {
              if (index + 1 >= challenges.length) {
                if (!done) { done = true; award(45); setTimeout(() => { view = { kind: 'list' }; render(); }, 900); }
                return;
              }
              index += 1; chosen = []; checked = false; isCorrect = false; draw();
            } },
          }, t('mandarin.q.next'))) : h('div.mn-actions',
          h('button.btn.btn--primary', {
            type: 'button', disabled: !allUsed,
            on: { click: () => {
              isCorrect = selTokens.join('') === ch.answer;
              checked = true;
              if (isCorrect) correctCount += 1;
              draw();
            } },
          }, t('mandarin.play.check'))));
    }
    draw();
  }

  function render() {
    runner?.destroy?.(); runner = null;
    body.replaceChildren();
    if (view.kind === 'ytt') {
      const def = YTT_GAMES.find((x) => x.id === view.id) ?? EXTRA_GAMES.find((x) => x.id === view.id);
      body.append(head(def ? t(`mandarin.ytt.game.${def.id}`) : t('mandarin.play.title'),
        [chip(t('mandarin.xpGain', { n: def?.xp ?? 0 }), 'mn-chip-gold')]));
      yttGameView(view.id);
    } else listView();
  }
  render();
  return { destroy() { runner?.destroy?.(); } };
}
