// Read tab: the ported Yêu Tiếng Trung libraries — short stories, fables, news, the classics
// (Tam Tự Kinh, Tứ Thư, Ngũ Kinh, novels) and proverbs/wenyan. Every item reads as hanzi + pinyin +
// Vietnamese; finishing one pays its XP once.
import { h } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES } from './data.js';
import { progress } from './store.js';
import { bloomImg, decoImg, speakBtn, xpNote, backBtn, chip, bar } from './bits.js';
import { loadYtt, farmStudy } from './ytt.js';
import { bumpQuest } from './daily-quests.js';

const COLLS = [
  { key: 'story', xp: 25 },
  { key: 'fable', xp: 20 },
  { key: 'news', xp: 15 },
  { key: 'classic', xp: 25 },
  { key: 'proverb', xp: 10 },
  { key: 'grammar', xp: 20 },
];

export function mountRead(body, ctx) {
  const pid = ctx.store.pid;
  let view = { kind: 'list' };
  let ytt = { status: 'loading' };
  let colls = null;
  let collKey = 'story';

  Promise.all([loadYtt('stories'), loadYtt('classics'), loadYtt('grammar'), loadYtt('core')]).then(([st, cl, gr, core]) => {
    ytt = { status: 'ready' };
    colls = buildCollections(st, cl, gr, core);
    if (view.kind === 'list' && body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });

  const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;

  // ---- normalize every source into { id, title, sub, level?, blocks, glossary?, example? } ---------

  function buildCollections(st, cl, gr, core) {
    const out = {};
    const push = (key, item) => { (out[key] ??= []).push(item); };

    // short stories (+ generated), EN overlay for titles where present
    const storyEn = st.STORY_EN ?? {};
    for (const s of [...(st.SHORT_STORIES ?? []), ...(st.GENERATED_STORIES ?? [])]) {
      const en = storyEn[s.id] ?? {};
      push('story', {
        id: `story:${s.id}`, title: en.title ?? s.titleVi ?? s.titleHanzi ?? s.id,
        sub: `${s.hsk ? `HSK${s.hsk}` : ''} · ${s.minutes ? `${s.minutes}′` : ''}`,
        level: s.hsk, xp: 25,
        blocks: (s.lines ?? []).map((l) => ({ hanzi: l.hanzi, pinyin: l.pinyin, vi: l.vietnamese ?? l.english ?? '' })),
      });
    }
    // fables
    for (const f of st.ALL_CHINESE_FABLES ?? st.CHINESE_FABLES_DATABASE ?? []) {
      const en = (st.FABLE_EN ?? {})[f.id] ?? {};
      push('fable', {
        id: `fable:${f.id}`, title: en.title ?? f.title ?? f.id,
        sub: `${f.category ?? ''} · ${f.difficulty ?? ''}`,
        xp: 20,
        blocks: (f.content ?? f.lines ?? []).map((l) => ({ hanzi: l.hanzi, pinyin: l.pinyin, vi: l.vietnamese ?? l.english ?? '' })),
      });
    }
    // news (+ the extra batch)
    for (const n of [...(st.CHINESE_NEWS_DATABASE ?? []), ...(st.NEWS_EXTRA ?? [])]) {
      const en = (st.NEWS_EN ?? {})[n.id] ?? {};
      push('news', {
        id: `news:${n.id}`, title: en.title ?? n.title ?? n.id,
        sub: `${n.category ?? ''} · ${n.date ?? ''}`,
        xp: 15,
        blocks: (n.content ?? n.paragraphs ?? []).map((l) => ({ hanzi: l.hanzi, pinyin: l.pinyin, vi: l.vietnamese ?? l.english ?? '' })),
      });
    }
    // the classics
    for (const c of [...(cl.SANZI_JING_ITEMS ?? []), ...(cl.SI_SHU_ITEMS ?? []),
      ...(cl.WU_JING_ITEMS ?? []), ...(cl.NOVEL_ITEMS ?? [])]) {
      push('classic', {
        id: `classic:${c.id}`, title: c.title ?? c.id,
        sub: `${c.section ?? ''} · ${c.source ?? ''} · ${c.era ?? ''}`,
        xp: 25,
        blocks: c.hanzi ? [{ hanzi: c.hanzi, pinyin: c.pinyin, vi: c.vietnamese ?? '' }] : [],
        modern: c.modernChinese ?? '', pinyinAll: c.pinyin ?? '',
        glossary: c.glossary ?? [],
      });
    }
    // proverbs + wenyan passages + classical passages
    for (const p of [...(gr.PROVERBS_AND_XIEHOUYU ?? []), ...(gr.PROVERBS_EXTRA ?? [])]) {
      const en = (gr.PROVERBS_EN ?? {})[p.id] ?? {};
      push('proverb', {
        id: `proverb:${p.id}`, title: p.hanzi ?? p.id,
        sub: `${p.pinyin ?? ''} · ${p.meaning ?? en.meaning ?? ''}`,
        xp: 10,
        blocks: [],
        fields: [
          ['literal', p.literal ?? en.literal ?? ''],
          ['meaning', p.meaning ?? en.meaning ?? ''],
          ['example', p.example ?? ''], ['exampleVi', p.exampleVi ?? ''],
        ].filter(([, v]) => v),
      });
    }
    for (const w of [...(gr.WENYAN_EXTRA ?? []), ...(gr.CLASSICAL_WENYAN_PASSAGES ?? [])]) {
      const en = (gr.WENYAN_PASSAGES_EN ?? {})[w.id] ?? {};
      push('proverb', {
        id: `wenyan:${w.id}`, title: w.title ?? w.id,
        sub: `${w.source ?? ''} · ${w.era ?? ''}`,
        xp: 15,
        blocks: w.hanzi ? [{ hanzi: w.hanzi, pinyin: w.pinyin, vi: w.vietnamese ?? '' }] : [],
        modern: w.modernChinese ?? '',
        fields: [['vietnamese-full', w.vietnamese ?? en.translation ?? '']].filter(([, v]) => v),
      });
    }
    // grammar: the 70-point bank + curated examples + the course patterns (deduped by id)
    const gramSeen = new Set();
    const gramSrc = [
      ...(gr.GRAMMAR_POINTS_RAW ?? []),
      ...(gr.GRAMMAR_PATTERNS_EXTENDED ?? []),
      ...(core.GRAMMAR_PATTERNS ?? []),
    ];
    const curated = gr.GRAMMAR_CURATED_EXAMPLES ?? {};
    for (const g of gramSrc) {
      if (!g?.id || gramSeen.has(g.id)) continue;
      gramSeen.add(g.id);
      const ex = [...(g.examples ?? []), ...(curated[g.id] ?? [])];
      push('grammar', {
        id: `gram:${g.id}`, title: g.title ?? g.id,
        sub: `${g.level ? `HSK${g.level}` : ''} · ${g.formula ?? ''}`,
        level: g.level, xp: 20,
        blocks: ex.map((e) => ({ hanzi: e.hanzi ?? '', pinyin: e.pinyin ?? '', vi: e.vietnamese ?? e.english ?? e.meaning ?? '' })),
        fields: [
          ['explanation', g.explanation ?? ''], ['usage', g.usage ?? ''],
          ['caution', g.caution ?? ''], ['keyword', g.keyword ?? ''],
        ].filter(([, v]) => v),
      });
    }
    return out;
  }

  function collCard(item, xp) {
    const done = progress.load(pid).completedReadings.includes(item.id);
    return h(`button.mn-game${done ? '.done' : ''}`, {
      type: 'button',
      on: { click: () => { view = { kind: 'item', coll: collKey, id: item.id }; render(); } },
    },
      bloomImg('mascot-reading', 'mn-game-img'),
      h('span.mn-game-body',
        h('span.mn-lesson-title', item.title),
        h('span.mn-lesson-sub', item.sub),
        h('span.mn-lesson-meta',
          item.level ? chip(`HSK${item.level}`, 'mn-chip-hsk') : null,
          chip(t('mandarin.ytt.lines', { n: item.blocks?.length ?? 0 })),
          chip(t('mandarin.xpGain', { n: xp }), 'mn-chip-gold'),
          done ? chip(t('mandarin.talk.done'), 'mn-chip-ok') : null)));
  }

  function listView() {
    body.replaceChildren(
      h('div.mn-hero', bloomImg('mascot-reading', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-moon-gate.svg'),
        h('div.mn-hero-text', h('h3.mn-h', t('mandarin.read.heroTitle')), h('p.mn-sub', t('mandarin.read.heroSub')))));
    if (ytt.status === 'ready' && colls) {
      body.append(h('div.mn-level-row.mn-coll-row', COLLS.map((c) => {
        const items = colls[c.key] ?? [];
        const on = collKey === c.key;
        return h('button.mn-chip-btn', {
          type: 'button', class: on ? 'on' : '',
          on: { click: () => { collKey = c.key; render(); } },
        }, t(`mandarin.ytt.coll.${c.key}`), h('small', ` ${items.length}`));
      })));
      const items = colls[collKey] ?? [];
      const xp = COLLS.find((c) => c.key === collKey)?.xp ?? 15;
      body.append(h('div.mn-games', items.map((it) => collCard(it, xp))));
    } else if (ytt.status === 'loading') {
      body.append(h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading')));
    }
  }


  // ---- a ported item (story / fable / news / classic / proverb) --------------------------------------

  function itemView() {
    const items = colls?.[view.coll] ?? [];
    const it = items.find((x) => x.id === view.id);
    if (!it) { view = { kind: 'list' }; return; }
    const xp = COLLS.find((c) => c.key === view.coll)?.xp ?? 15;
    const done = progress.load(pid).completedReadings.includes(it.id);

    body.replaceChildren(
      backBtn(() => { view = { kind: 'list' }; render(); }),
      h('div.mn-dlg-head', bloomImg('mascot-reading', 'mn-avatar'),
        h('div', h('strong', it.title), h('span.mn-muted', it.sub))),
      h('div.mn-progress-mini', bar(done ? 1 : 0.4)),
      it.blocks?.length ? h('div.mn-paper.mn-reading', it.blocks.map((b, i) =>
        h('details.mn-para', { open: i === 0 },
          h('summary', h('span.mn-hanzi', b.hanzi), speakBtn(b.hanzi)),
          h('div.mn-pinyin', b.pinyin),
          h('div.mn-meaning', b.vi)))) : null,
      it.modern ? h('div.mn-paper', h('p.mn-paper-label', t('mandarin.ytt.modern')), h('p.mn-paper-text', it.modern)) : null,
      it.glossary?.length ? h('div.mn-vocab',
        h('p.mn-label', t('mandarin.ytt.glossary')),
        it.glossary.map((g) => h('span.mn-vocab-chip', g.word ?? '', h('small', `${g.pinyin ?? ''} · ${g.meaning ?? ''}`)))) : null,
      it.fields?.length ? h('div.mn-paper', it.fields.map(([label, val]) =>
        h('p', h('strong', `${label}: `), val))) : null,
      h('div.mn-actions',
        h('button.btn.btn--primary', {
          type: 'button', disabled: done,
          on: { click: () => {
            const res = progress.completeGeneric(pid, 'completedReadings', it.id, xp);
            farmStudy(ctx, 'read', xp);
            bumpQuest(pid, 'story', it.id);
            const names = res.newBadges.map(badgeName);
            xpNote(ctx, { p: res.p, xp: res.first ? xp : 0, first: res.first, newBadges: names });
            render();
          } },
        }, done ? t('mandarin.talk.done') : t('mandarin.ytt.finishRead', { xp }))));
  }

  function render() {
    body.replaceChildren();
    if (view.kind === 'item') itemView();
    else listView();
  }
  render();
  return { destroy() {} };
}
