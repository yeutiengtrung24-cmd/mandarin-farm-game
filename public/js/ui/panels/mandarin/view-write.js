// Write tab: stroke-order practice for the eight starter characters, plus the ported Yêu Tiếng
// Trung writing material — 17 HSK characters with mnemonics, the 214 Kangxi radicals and the
// eight basic strokes with their ordering rules.
import { h, svgIcon } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { WRITING_CHARACTERS, BADGES } from './data.js';
import { progress } from './store.js';
import { speakBtn, xpNote, chip, sv, bloomImg, decoImg } from './bits.js';
import { loadYtt, farmStudy } from './ytt.js';
import { bumpQuest } from './daily-quests.js';

const VB = '0 0 200 200';

export function mountWrite(body, ctx) {
  const pid = ctx.store.pid;
  let sel = 0;
  let shown = 1;   // strokes revealed
  let view = { kind: 'list' };
  let ytt = { status: 'loading' };
  let mnemMap = null;
  let kangxiQ = '';
  let kangxiGrid = null;

  Promise.all([loadYtt('ref'), loadYtt('core')]).then(([r, core]) => {
    ytt = { status: 'ready', ref: r, core };
    mnemMap = new Map((r.HANZI_MNEMONICS ?? []).map((m) => [m.hanzi, m]));
    if (view.kind === 'list' && body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });

  const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;
  const practiced = () => new Set(progress.load(pid).completedWriting);

  function markDone(hanzi, xp, kind = 'write') {
    const res = progress.completeGeneric(pid, 'completedWriting', hanzi, xp);
    farmStudy(ctx, kind, xp);
    bumpQuest(pid, 'write', hanzi);
    const names = res.newBadges.map(badgeName);
    xpNote(ctx, { p: res.p, xp: res.first ? xp : 0, first: res.first, newBadges: names });
    return res;
  }

  // ---- stroke-order practice (course characters) ---------------------------------------------------

  function practiceView() {
    const c = WRITING_CHARACTERS[sel];
    const done = practiced().has(c.hanzi);
    shown = Math.min(shown, c.strokes.length);

    body.replaceChildren(
      h('div.mn-hero', decoImg('chinese-culture/mb-deco-ink-brush.svg'), h('div.mn-hero-text',
        h('h3.mn-h', t('mandarin.write.heroTitle')),
        h('p.mn-sub', t('mandarin.write.heroSub')))),
      h('div.mn-write-tabs', WRITING_CHARACTERS.map((w, i) => h('button.mn-write-tab', {
        type: 'button', class: i === sel ? 'on' : '',
        on: { click: () => { sel = i; shown = 1; render(); } },
      }, w.hanzi, practiced().has(w.hanzi) ? h('i.mn-tick', '✓') : null))),
      h('div.mn-write-card',
        h('div.mn-write-left',
          h('div.mn-write-char', c.hanzi),
          h('div.mn-pinyin', c.pinyin),
          h('div.mn-meaning', c.meaning),
          speakBtn(c.hanzi),
          h('div.mn-write-meta',
            chip(t('mandarin.write.strokes', { n: c.strokes.length })),
            chip(t('mandarin.write.step', { i: Math.min(shown, c.strokes.length), n: c.strokes.length })),
            done ? chip(t('mandarin.write.practised'), 'mn-chip-ok') : null)),
        h('div.mn-write-right',
          sv('svg', { viewBox: VB, role: 'img', 'aria-label': c.hanzi, class: 'mn-grid' },
            sv('g', { stroke: 'currentColor', 'stroke-opacity': '0.12', fill: 'none' },
              sv('line', { x1: 0, y1: 100, x2: 200, y2: 100 }),
              sv('line', { x1: 100, y1: 0, x2: 100, y2: 200 }),
              sv('line', { x1: 0, y1: 0, x2: 200, y2: 200 }),
              sv('line', { x1: 200, y1: 0, x2: 0, y2: 200 })),
            sv('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
              c.strokes.slice(0, shown).map((s, i) => sv('path', {
                d: s.d,
                stroke: i === shown - 1 ? 'var(--mn-accent, #FF7A1A)' : 'var(--mn-ink, #43302B)',
                'stroke-width': i === shown - 1 ? 7 : 5,
                'stroke-dasharray': i === shown - 1 ? '10 6' : null,
              })))),
          h('div.mn-stroke-label', c.strokes[Math.min(shown, c.strokes.length) - 1]?.label ?? ''),
          h('div.mn-actions',
            shown < c.strokes.length
              ? h('button.btn', { type: 'button', on: { click: () => { shown += 1; render(); } } }, svgIcon('plus', 18), t('mandarin.write.nextStroke'))
              : h('button.btn.btn--primary', {
                type: 'button', disabled: done,
                on: { click: () => { markDone(c.hanzi, 15); render(); } },
              }, svgIcon('check', 18), done ? t('mandarin.write.practised') : t('mandarin.write.markDone'))))));
  }

  // ---- list: practice picker + the ported sections ---------------------------------------------------

  function listView() {
    body.replaceChildren(
      h('div.mn-hero', decoImg('chinese-culture/mb-deco-ink-brush.svg'), h('div.mn-hero-text',
        h('h3.mn-h', t('mandarin.write.heroTitle')),
        h('p.mn-sub', t('mandarin.write.heroSub')))),
      h('button.mn-game', {
        type: 'button',
        on: { click: () => { view = { kind: 'practice' }; render(); } },
      },
        bloomImg('mascot-reading', 'mn-game-img'),
        h('span.mn-game-body',
          h('span.mn-lesson-title', t('mandarin.write.practiceTitle')),
          h('span.mn-lesson-sub', t('mandarin.write.practiceSub')),
          h('span.mn-lesson-meta', chip(`${WRITING_CHARACTERS.length}`, 'mn-chip')))),
      h('div.mn-write-links',
        h('button.mn-chip-btn', { type: 'button', on: { click: () => { view = { kind: 'chars' }; render(); } } }, t('mandarin.ytt.chars')),
        h('button.mn-chip-btn', { type: 'button', on: { click: () => { view = { kind: 'strokes' }; render(); } } }, t('mandarin.ytt.strokesRef')),
        h('button.mn-chip-btn', { type: 'button', on: { click: () => { view = { kind: 'kangxi' }; render(); } } }, t('mandarin.ytt.kangxi'))));
    if (ytt.status === 'ready') {
      const chars = ytt.ref.WRITING_CHARACTERS ?? [];
      body.append(h('section.mn-section.mn-ytt',
        h('h4.mn-h4', t('mandarin.ytt.chars')),
        h('div.mn-write-tabs', chars.map((c) => h('button.mn-write-tab', {
          type: 'button',
          on: { click: () => { view = { kind: 'char', id: c.id }; render(); } },
        }, c.hanzi, practiced().has(c.hanzi) ? h('i.mn-tick', '✓') : null)))));
    } else if (ytt.status === 'loading') {
      body.append(h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading')));
    }
  }

  // ---- one HSK character: info + its mnemonic + mark practised ----------------------------------------

  function charView() {
    const c = (ytt.ref.WRITING_CHARACTERS ?? []).find((x) => x.id === view.id);
    if (!c) { view = { kind: 'list' }; return; }
    const done = practiced().has(c.hanzi);
    const m = mnemMap?.get(c.hanzi) ?? null;
    body.replaceChildren(
      h('button.btn.btn--ghost.mn-back', { type: 'button', on: { click: () => { view = { kind: 'list' }; render(); } } }, '‹', t('mandarin.back')),
      h('div.mn-write-card',
        h('div.mn-write-left',
          h('div.mn-write-char', c.hanzi),
          h('div.mn-pinyin', c.pinyin),
          h('div.mn-meaning', c.meaning),
          speakBtn(c.hanzi),
          h('div.mn-write-meta',
            chip(t('mandarin.write.strokes', { n: c.strokeCount ?? '?' })),
            c.radical ? chip(c.radical) : null,
            c.level ? chip(`HSK${c.level}`, 'mn-chip-hsk') : null,
            done ? chip(t('mandarin.write.practised'), 'mn-chip-ok') : null),
          c.exampleWord ? h('p.mn-muted', `${c.exampleWord} — ${c.exampleMeaning ?? ''}`) : null),
        m ? h('div.mn-write-right',
          h('div.mn-paper',
            h('p.mn-paper-label', t('mandarin.ytt.mnemonic')),
            h('p.mn-paper-text', m.mnemonic ?? ''),
            m.strokeHint ? h('p.mn-pinyin', m.strokeHint) : null,
            h('p.mn-meaning', `${m.sinoViet ?? ''} · ${m.meaningVi ?? ''}`))) : null),
      h('div.mn-actions',
        h('button.btn.btn--primary', {
          type: 'button', disabled: done,
          on: { click: () => { markDone(c.hanzi, 15); render(); } },
        }, svgIcon('check', 18), done ? t('mandarin.write.practised') : t('mandarin.write.markDone'))));
  }

  // ---- the 8 basic strokes + ordering rules ------------------------------------------------------------

  function strokesView() {
    const r = ytt.ref;
    if (!r) { view = { kind: 'list' }; return; }
    body.replaceChildren(
      h('button.btn.btn--ghost.mn-back', { type: 'button', on: { click: () => { view = { kind: 'list' }; render(); } } }, '‹', t('mandarin.back')),
      h('h3.mn-h', t('mandarin.ytt.strokesRef')),
      h('p.mn-sub', t('mandarin.ytt.strokesSub')),
      h('div.mn-games', (r.EIGHT_BASIC_STROKES ?? []).map((s) => h('div.mn-game',
        h('span.mn-game-body',
          h('span.mn-lesson-title', `${s.symbol ?? ''} ${s.name ?? ''}`),
          h('span.mn-lesson-sub', `${s.chineseName ?? ''} (${s.pinyin ?? ''}) · ${s.vietnameseName ?? ''}`),
          h('span.mn-lesson-meta', s.direction ? chip(s.direction) : null))))),
      h('h4.mn-h4', t('mandarin.ytt.strokeRules')),
      h('div.mn-paper', (r.STROKE_RULES ?? []).map((rule) => h('p.mn-paper-text',
        `${rule.rule ?? ''} — ${rule.chinese ?? ''} (${rule.pinyin ?? ''}) · ${rule.example ?? ''}`))));
  }

  // ---- the 214 Kangxi radicals -------------------------------------------------------------------------

  function kangxiView() {
    const list = ytt.ref?.KANGXI_214 ?? [];
    if (!list.length) { view = { kind: 'list' }; return; }
    kangxiGrid = null;
    body.replaceChildren(
      h('button.btn.btn--ghost.mn-back', { type: 'button', on: { click: () => { view = { kind: 'list' }; render(); } } }, '‹', t('mandarin.back')),
      h('h3.mn-h', t('mandarin.ytt.kangxi')),
      h('p.mn-sub', t('mandarin.ytt.kangxiSub', { n: list.length })),
      h('input.mn-search', {
        type: 'search', placeholder: t('mandarin.ytt.search'), 'aria-label': t('mandarin.ytt.search'),
        value: kangxiQ,
        on: { input: (e) => { kangxiQ = e.target.value; paintKangxi(); } },
      }),
      kangxiGrid = h('div.mn-kangxi'));
    paintKangxi();
    function paintKangxi() {
      const grid = kangxiGrid;
      const qq = kangxiQ.trim().toLowerCase();
      const rr = qq ? list.filter((k) => k.char.includes(kangxiQ) || (k.pinyin ?? '').toLowerCase().includes(qq) || (k.vi ?? '').toLowerCase().includes(qq)) : list;
      if (grid) grid.replaceChildren(...rr.slice(0, 240).map((k) => h('span.mn-vocab-chip', k.char,
        h('small', `${k.pinyin ?? ''} · ${k.vi ?? ''}`))));
    }
  }

  function render() {
    body.replaceChildren();
    if (view.kind === 'practice') practiceView();
    else if (view.kind === 'char') charView();
    else if (view.kind === 'strokes') strokesView();
    else if (view.kind === 'kangxi') kangxiView();
    else listView();
  }
  render();
  return { destroy() {} };
}
