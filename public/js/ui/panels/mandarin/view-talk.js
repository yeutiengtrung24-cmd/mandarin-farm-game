// Talk tab: the ported Yêu Tiếng Trung conversation material — topic phrase banks and read-along
// scripts (restaurant, market, hospital...). Scripts pay XP once when finished.
import { h } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES } from './data.js';
import { progress } from './store.js';
import { bloomImg, decoImg, speakBtn, xpNote, backBtn, chip, bar } from './bits.js';
import { loadYtt, farmStudy } from './ytt.js';

// a script line's side: the learner's own lines vs. the partner's (speaker names vary by source)
const ME_SPEAKER = /bạn|tôi|我|顾客|khách|người học/i;

export function mountTalk(body, ctx) {
  const pid = ctx.store.pid;
  let view = { kind: 'list' };
  let ytt = { status: 'loading' };

  Promise.all([loadYtt('talk'), loadYtt('core')]).then(([tk, core]) => {
    ytt = { status: 'ready', tk, core };
    if (view.kind === 'list' && body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });

  const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;

  function listView() {
    body.replaceChildren(
      h('div.mn-hero', bloomImg('dialogue-1', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-tea-set.svg'),
        h('div.mn-hero-text', h('h3.mn-h', t('mandarin.talk.heroTitle')), h('p.mn-sub', t('mandarin.talk.heroSub')))));
    if (ytt.status === 'ready') {
      body.append(topicsSection(), scriptsSection());
    } else if (ytt.status === 'loading') {
      body.append(h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading')));
    }
  }

  // ---- conversation topics (phrase banks by theme) -------------------------------------------------

  function topicCard(topic) {
    return h('button.mn-game', {
      type: 'button',
      on: { click: () => { view = { kind: 'topic', id: topic.id }; render(); } },
    },
      h('span.mn-game-body',
        h('span.mn-lesson-title', topic.name ?? topic.nameZh ?? `#${topic.id}`),
        h('span.mn-lesson-sub', `${topic.category ?? ''} · ${topic.nameZh ?? ''}`),
        h('span.mn-lesson-meta',
          chip(t('mandarin.ytt.sentences', { n: topic.sentences?.length ?? 0 })))));
  }

  function topicsSection() {
    const topics = ytt.tk.CONVERSATION_TOPICS ?? [];
    if (!topics.length) return null;
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.topics')),
      h('p.mn-sub', t('mandarin.ytt.topicsSub')),
      h('div.mn-games', topics.map(topicCard)));
  }

  function topicView() {
    const topic = (ytt.tk.CONVERSATION_TOPICS ?? []).find((x) => x.id === view.id);
    if (!topic) { view = { kind: 'list' }; return; }
    body.replaceChildren(
      backBtn(() => { view = { kind: 'list' }; render(); }),
      h('h3.mn-h', topic.name ?? topic.nameZh),
      h('p.mn-sub', `${topic.category ?? ''} · ${topic.nameZh ?? ''}`),
      h('div.mn-script', (topic.sentences ?? []).map((s) => h('div.mn-bubble.npc',
        h('div.mn-bubble-text', s.hanzi), speakBtn(s.hanzi),
        h('div.mn-pinyin', s.pinyin),
        h('div.mn-meaning', s.vietnamese ?? s.english ?? '')))));
  }

  // ---- read-along scripts (spoken scenarios + the curriculum dialogues) ----------------------------

  /** Normalize every script source to { id, title, sub, xp, lines: [{side,name,hanzi,pinyin,meaning}] }. */
  function scriptList() {
    const out = [];
    for (const s of ytt.tk.SPOKEN_SCENARIOS ?? []) {
      out.push({
        id: `spoken:${s.id}`, title: s.title, sub: `${s.aiRole ?? ''} · ${s.userRole ?? ''}`,
        xp: 30, level: s.level,
        lines: (s.lines ?? []).map((l) => ({
          side: l.speaker === 'ai' ? 'npc' : 'me', name: l.speakerName ?? '',
          hanzi: l.hanzi, pinyin: l.pinyin, meaning: l.vietnamese ?? l.english ?? '',
        })),
      });
    }
    const dlgSrc = [...(ytt.core.DIALOGUES_DATA ?? []), ...(ytt.tk.DIALOGUES_EXTENDED ?? [])];
    for (const d of dlgSrc) {
      out.push({
        id: `dlg:${d.id}`, title: d.title ?? d.vietnameseTopic ?? d.id,
        sub: `${d.category ?? ''} · ${d.lines?.length ?? 0}`,
        xp: 35, level: d.level,
        lines: (d.lines ?? []).map((l) => ({
          side: ME_SPEAKER.test(l.speaker ?? '') ? 'me' : 'npc', name: l.speaker ?? '',
          hanzi: l.hanzi, pinyin: l.pinyin, meaning: l.vietnamese ?? l.english ?? '',
        })),
      });
    }
    return out.filter((s) => s.lines.length > 0);
  }

  function scriptCard(s) {
    const done = progress.load(pid).completedDialogues.includes(s.id);
    return h(`button.mn-game${done ? '.done' : ''}`, {
      type: 'button',
      on: { click: () => { view = { kind: 'script', id: s.id }; render(); } },
    },
      bloomImg('dialogue-2', 'mn-game-img'),
      h('span.mn-game-body',
        h('span.mn-lesson-title', s.title),
        h('span.mn-lesson-sub', s.sub),
        h('span.mn-lesson-meta',
          s.level ? chip(`HSK${s.level}`, 'mn-chip-hsk') : null,
          chip(t('mandarin.ytt.lines', { n: s.lines.length })),
          chip(t('mandarin.xpGain', { n: s.xp }), 'mn-chip-gold'),
          done ? chip(t('mandarin.talk.done'), 'mn-chip-ok') : null)));
  }

  function scriptsSection() {
    const scripts = scriptList();
    if (!scripts.length) return null;
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.scripts')),
      h('p.mn-sub', t('mandarin.ytt.scriptsSub')),
      h('div.mn-games', scripts.map(scriptCard)));
  }

  function scriptView() {
    const s = scriptList().find((x) => x.id === view.id);
    if (!s) { view = { kind: 'list' }; return; }
    const done = progress.load(pid).completedDialogues.includes(s.id);
    const finish = h('button.btn.btn--primary', {
      type: 'button', disabled: done,
      on: { click: () => {
        const res = progress.completeGeneric(pid, 'completedDialogues', s.id, s.xp);
        farmStudy(ctx, 'talk', s.xp);
        const names = res.newBadges.map(badgeName);
        xpNote(ctx, { p: res.p, xp: res.first ? s.xp : 0, first: res.first, newBadges: names });
        render();
      } },
    }, done ? t('mandarin.talk.done') : t('mandarin.ytt.finishScript', { xp: s.xp }));
    body.replaceChildren(
      backBtn(() => { view = { kind: 'list' }; render(); }),
      h('div.mn-dlg-head', bloomImg('dialogue-3', 'mn-avatar'),
        h('div', h('strong', s.title), h('span.mn-muted', s.sub))),
      h('div.mn-progress-mini', bar(done ? 1 : 0.5)),
      h('div.mn-script', s.lines.map((l) => bubble(l.side === 'npc' ? 'npc' : 'me', l, '', l.name || null))),
      h('div.mn-actions', finish));
  }

  function bubble(who, r, cls = '', whoLabel = null) {
    return h(`div.mn-bubble.${who}${cls ? `.${cls}` : ''}`,
      h('div.mn-bubble-who', who === 'npc' ? (whoLabel ?? '') : t('mandarin.talk.you')),
      h('div.mn-bubble-text', r.hanzi), speakBtn(r.hanzi),
      h('div.mn-pinyin', r.pinyin),
      h('div.mn-meaning', r.meaning));
  }

  function render() {
    body.replaceChildren();
    if (view.kind === 'topic') topicView();
    else if (view.kind === 'script') scriptView();
    else listView();
  }
  render();
  return { destroy() {} };
}
