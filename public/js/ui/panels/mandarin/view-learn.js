// Learn tab = Lộ trình 1.095 bài của yeutiengtrung (roadmap.js + days/day-NNNN.json):
// trình duyệt Năm/Tháng/Bài, trang bài học đầy đủ (mục tiêu, lý thuyết, từ, bài đọc,
// hội thoại, thẻ pinyin, nét/bộ thủ) + 2 chế độ quiz (luyện từ bài / bài tập exercises).
// Tiến độ & chốt bài vẫn do Mandarin Tutor quản (gatePop) — tab này gọi qua __hhMandarinTutor.
import { h, svgIcon, fmt } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES } from './data.js';
import { progress } from './store.js';
import { bloomImg, speakBtn, xpNote, backBtn, chip, bar } from './bits.js';
import { QuizRunner } from './view-quiz.js';
import { loadYtt, farmStudy } from './ytt.js';
import { loadPool, levelLabel, compoundRecipes, compoundQuestion, recordAnswer, recordSeen,
  poolQuestion, masteryOf, isDue, M_KNOWN, M_LEARN } from './vocab-pool.js';
import { THEMES, albumStats } from './themes.js';
import { assetUrl } from '../../../net/asset-base.js';
import { bumpQuest } from './daily-quests.js';
import { manifest, day as roadDay, dayFull, wordsOf, lessonWords, gateStatus,
  roadLevel, roadActiveDay, roadReview, bumpRoadGate, ROADMAP_TOTAL } from './roadmap.js';
import { lessonQuestions, lessonSections, lessonIntro, lessonFlashcards, lessonStrokes } from './day-exercises.js';

export function mountLearn(body, ctx) {
  const pid = ctx.store.pid;
  const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;
  let view = { kind: 'list' };
  let quiz = null;
  let ytt = { status: 'loading' };
  let pool = null;
  let man = null;          // manifest 1095 bài (meta nhẹ)
  let roadInfo = null;     // { d, words, st } của bài đang học (cho hero card)
  let dayData = null;      // { slim, full, qs } của bài đang xem

  Promise.all([loadYtt('core'), loadYtt('ref')]).then(([g, r]) => {
    ytt = { status: 'ready', core: g, ref: r };
    if (body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });
  loadPool().then((pl) => { pool = pl; if (body.isConnected) render(); }).catch(() => {});
  manifest().then((m) => { man = m; if (body.isConnected) render(); }).catch(() => {});

  const p = () => progress.load(pid);

  // ---- hero: bài đang học + tiến độ gate ---------------------------------------------------------
  function loadRoadInfo() {
    const pr = p();
    const dayId = roadActiveDay(pr);
    const key = `${pid}:${dayId}`;
    if (roadInfo?.key === key) return;
    roadInfo = { key, loading: true };
    roadDay(dayId).then(async (d) => {
        const words = d ? await lessonWords(d).catch(() => wordsOf(d)) : [];
        roadInfo = { key, d, words, st: d ? gateStatus(p(), d, words) : null, loading: false };
        if (body.isConnected && view.kind === 'list') render();
      }).catch(() => { roadInfo = { key, loading: false }; });
  }

  function header() {
    const pr = p();
    const roadLvl = roadLevel(pr);
    return h('div.mn-hero', bloomImg('mascot-reading', 'mn-hero-img'),
      h('img.mn-deco.mn-deco-drift', { src: assetUrl('/assets/mb/decorations/floral/mb-deco-falling-petals.svg'), alt: '', 'aria-hidden': 'true' }),
      h('div.mn-hero-text',
        h('img.mn-brand', { src: assetUrl('/assets/brand/logo-mark-320.webp'), alt: 'Mandarin Bloom', loading: 'lazy' }),
        h('h3.mn-h', t('mandarin.learn.heroTitle')),
        h('p.mn-sub', t('mandarin.learn.heroSub')),
        h('div.mn-hero-stats',
          chip(t('mandarin.me.xp', { n: fmt(pr.xp) }), 'mn-chip-gold'),
          chip(t('mandarin.me.lesson', { n: roadLvl }), 'mn-chip-accent'),
          chip(`🔥 ${pr.streak}`, 'mn-chip-fire')),
        bar(roadLvl / ROADMAP_TOTAL, t('mandarin.me.lessonBar', { n: roadLvl, total: ROADMAP_TOTAL }))));
  }

  /** Thẻ "Bài hôm nay": meta + tiến độ gate + nút mở bài. */
  function todayCard() {
    const pr = p();
    const dayId = roadActiveDay(pr);
    const review = roadReview(pr);
    const info = roadInfo?.d ? roadInfo : null;
    const st = info?.st;
    const meta = man?.[dayId - 1];
    return h('section.mn-section.mn-today',
      h('h4.mn-h4', `${review ? '↺ ' : '📖 '}${t('mandarin.learn.today', { n: dayId })} — ${meta?.t ?? ''}`),
      st ? h('div.mn-today-gate',
        h('span.mn-chip', `${t('mandarin.learn.gateWords')}: ${st.seen}/${st.total}`),
        h('span.mn-chip', `${t('mandarin.learn.gateQuiz')}: ${st.quizOk}/${st.quizTot}`),
        st.needDlg ? h('span.mn-chip', `${t('mandarin.learn.gateDlg')}: ${st.dlgDone ? '✓' : '▫️'}`) : null,
        st.ready ? chip(t('mandarin.learn.ready'), 'mn-chip-ok') : null) : null,
      h('div.mn-actions',
        h('button.btn.btn--primary', {
          type: 'button',
          on: { click: () => { view = { kind: 'day', id: dayId }; dayData = null; render(); } },
        }, `📖 ${t('mandarin.learn.openLesson')}`),
        h('button.btn.btn--ghost', {
          type: 'button',
          on: { click: () => window.__hhMandarinTutor?.gatePop?.() },
        }, t('mandarin.learn.gateBtn'))));
  }

  // ---- trình duyệt lộ trình: Năm -> Tháng -> chip bài --------------------------------------------
  function roadmapBrowser() {
    if (!man?.length) return h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading'));
    const pr = p();
    const active = roadActiveDay(pr);
    const lvl = roadLevel(pr);
    const years = [0, 1, 2].map((yi) => {
      const start = yi * 365 + 1;
      const end = Math.min(ROADMAP_TOTAL, start + 364);
      const days = man.slice(start - 1, end);
      const months = [];
      for (const d of days) {
        const mi = (d.mo ?? 1) - 1;
        (months[mi] ??= { mo: d.mo ?? 1, wk: d.wk ?? 1, items: [] }).items.push(d);
      }
      const curYear = Math.ceil(active / 365);
      return h(`details.mn-road-year${yi + 1 === curYear ? '.open' : ''}`, { open: yi + 1 === curYear },
        h('summary.mn-road-year-head',
          h('span', t('mandarin.learn.year', { n: yi + 1 })),
          h('span.mn-muted', `Bài ${start}–${end}`)),
        months.filter(Boolean).map((mo, mi) => h('div.mn-road-month',
          h('div.mn-road-month-head',
            h('span.mn-muted', t('mandarin.learn.month', { n: mo.mo - yi * 12 })),
            h('span.mn-muted', `${mo.items.length} ${t('mandarin.learn.daysShort')}`)),
          h('div.mn-road-days', mo.items.map((d, di) => {
            const done = d.d < lvl;
            const isActive = d.d === active;
            const reviewing = roadReview(pr) === d.d;
            return h(`button.mn-road-day${done ? '.done' : ''}${isActive ? '.active' : ''}`, {
              type: 'button',
              title: `Bài ${d.d} — ${d.t ?? ''}${d.nv ? ` · ${d.nv} từ` : ''}`,
              on: { click: () => { view = { kind: 'day', id: d.d }; dayData = null; render(); } },
            }, reviewing ? '↺' : String(di + 1),
              h('i', done ? '✓' : (isActive ? '●' : '')));
          })))));
    });
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.roadmap')),
      h('p.mn-sub', t('mandarin.ytt.roadmapSub', { n: ROADMAP_TOTAL })),
      years);
  }

  // ---- Nhập môn: 4 thanh điệu + bảng Pinyin --------------------------------------------------------
  function basicsSection() {
    const { TONES_DATA = [] } = ytt.ref ?? {};
    const { PINYIN_INITIALS = [], PINYIN_FINALS = [] } = ytt.core ?? {};
    const toneCard = (tone) => h('div.mn-game',
      h('span.mn-game-body',
        h('span.mn-lesson-title', `${tone.chineseName ?? ''} — ${tone.name ?? ''}`),
        h('span.mn-lesson-sub', tone.vietnameseEquivalent ?? tone.description ?? ''),
        h('span.mn-lesson-meta',
          tone.symbolSample ? h('span.mn-pinyin', tone.symbolSample) : null,
          tone.contourShape ? chip(tone.contourShape) : null)),
      h('span.mn-word-top', (tone.samples ?? []).map((s) =>
        h('span.mn-vocab-chip', s.syllable, h('small', s.hanzi), speakBtn(s.hanzi)))));
    const table = (title, rows) => h('details.mn-stage.mn-ytt-table',
      h('summary', h('span.mn-stage-code', String(rows.length)), h('span.mn-stage-title', title)),
      h('div.mn-write-tabs', rows.map((r) => h('span.mn-vocab-chip',
        `${r.symbol} `, h('small', `${r.ipa ?? ''} · ${r.exampleHanzi ?? ''} ${r.examplePinyin ?? ''}`),
        r.exampleHanzi ? speakBtn(r.exampleHanzi) : null))));
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.basics')),
      h('p.mn-sub', t('mandarin.ytt.basicsSub')),
      h('h5.mn-h4', t('mandarin.ytt.tones')),
      h('div.mn-games', TONES_DATA.map(toneCard)),
      table(t('mandarin.ytt.initials'), PINYIN_INITIALS),
      table(t('mandarin.ytt.finals'), PINYIN_FINALS));
  }

  function listView() {
    loadRoadInfo();
    body.replaceChildren(header(), todayCard());
    if (ytt.status === 'ready') body.append(basicsSection());
    body.append(roadmapBrowser());
    if (ytt.status === 'ready') {
      const extra = [roadmapPhases(), craftSection(), albumSection()].filter(Boolean);
      if (extra.length) body.append(...extra);
    } else if (ytt.status === 'loading') body.append(h('p.mn-muted.mn-ytt-loading', t('mandarin.ytt.loading')));
  }

  // ---- giai đoạn 3 năm (tham khảo) ----------------------------------------------------------------
  function roadmapPhases() {
    const { LEARNING_STAGES = [], THREE_YEAR_PHASES = [], TEN_MILESTONES = [] } = ytt.ref ?? {};
    if (!LEARNING_STAGES.length && !THREE_YEAR_PHASES.length) return null;
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.roadmap')),
      h('p.mn-sub', t('mandarin.ytt.roadmapSub', { n: TEN_MILESTONES.length || ROADMAP_TOTAL })),
      h('div.mn-stages', LEARNING_STAGES.map((s) => h('details.mn-stage',
        h('summary',
          h('span.mn-stage-code', s.code ?? ''),
          h('span.mn-stage-title', s.title ?? ''),
          h('span.mn-stage-hsk', s.hskLabel ?? '')),
        s.subtitle ? h('p.mn-stage-sub', s.subtitle) : null,
        s.outcome ? h('p.mn-muted', s.outcome) : null))),
      h('div.mn-phases', THREE_YEAR_PHASES.map((ph) => h('div.mn-phase',
        h('span.mn-phase-title', ph.title ?? ''),
        h('span.mn-phase-meta', t('mandarin.ytt.phaseMeta', {
          a: ph.monthStart, b: ph.monthEnd, h: ph.hoursTotal, v: ph.vocabTarget ?? '',
        }))))));
  }

  // ---- Lò Ghép Chữ 合成 ---------------------------------------------------------------------------
  const craft = { state: new Map(), sold: new Set() };

  function craftCard(r, recipes) {
    const w = r.word;
    const st = craft.state.get(w.id);
    const card = h('article.mn-word.mn-craft', { dataset: { craft: w.id } },
      h('div.mn-word-top',
        h('span.mn-hanzi.lg', `${r.a.hanzi} + ${r.b.hanzi}`),
        speakBtn(r.a.hanzi), speakBtn(r.b.hanzi)),
      h('div.mn-pinyin', `${r.a.pinyin} + ${r.b.pinyin}`),
      h('div.mn-lesson-meta', chip(levelLabel(w.level), 'mn-chip-hsk'),
        w.meaning ? chip(w.meaning) : null));
    if (st === 'done') {
      const sellXp = Math.min(60, 15 + w.level * 5);
      card.append(h('div.mn-craft-ok', `✓ ${t('mandarin.ytt.craftDone')}`),
        craft.sold.has(w.id)
          ? h('div.mn-craft-sold', `🪙 ${t('mandarin.ytt.craftSold')}`)
          : h('button.btn.btn--primary.mn-craft-btn', {
            type: 'button',
            on: {
              click: () => {
                craft.sold.add(w.id);
                farmStudy(ctx, 'lesson', sellXp);
                render();
              },
            },
          }, `🪙 ${t('mandarin.ytt.craftSell', { xp: sellXp })}`));
      return card;
    }
    if (st !== 'ask') {
      card.append(h('button.btn.btn--primary.mn-craft-btn', {
        type: 'button',
        on: { click: () => { craft.state.set(w.id, 'ask'); render(); } },
      }, t('mandarin.ytt.craftBtn')));
      return card;
    }
    const q = compoundQuestion(recipes, r);
    card.append(h('div.mn-craft-q', q.prompt),
      h('div.mn-opts', q.options.map((o) => h('button.mn-chip-btn.mn-craft-opt', {
        type: 'button', dataset: { v: o },
        on: {
          click: (e) => {
            const ok = o === q.answer;
            e.currentTarget.parentElement.querySelectorAll('.mn-craft-opt').forEach((b) => {
              b.disabled = true;
              if (b.dataset.v === q.answer) b.classList.add('on');
              else if (b.dataset.v === o) b.classList.add('mn-craft-bad');
            });
            card.append(h('div.mn-craft-res', ok ? `✓ ${q.explain}` : `✗ ${q.explain}`));
            recordAnswer(pid, w, ok).catch(() => {});
            if (ok) {
              craft.state.set(w.id, 'done');
              farmStudy(ctx, 'game', 10);
              bumpQuest(pid, 'craft', w.id);
            }
            setTimeout(render, 1600);
          },
        },
      }, o))));
    return card;
  }

  function craftSection() {
    if (!pool?.all?.length) return null;
    const recipes = compoundRecipes(pool, p());
    if (!recipes.length) return null;
    const pinned = recipes.filter((r) => craft.state.has(r.word.id));
    const rest = recipes.filter((r) => !craft.state.has(r.word.id));
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    const shown = [...pinned, ...rest].slice(0, 24);
    const done = [...craft.state.values()].filter((s) => s === 'done').length;
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', t('mandarin.ytt.craft')),
      h('img.mn-deco', { src: assetUrl('/assets/vfx/mb-vfx-blossom-corner.svg'), alt: '', 'aria-hidden': 'true' }),
      h('p.mn-sub', t('mandarin.ytt.craftSub')),
      h('div.mn-words.mn-lib-words', shown.map((r) => craftCard(r, recipes))),
      done ? h('p.mn-muted', t('mandarin.ytt.craftProgress', { n: done })) : null);
  }

  // ---- Vườn Bách Thảo Album ----------------------------------------------------------------------------
  const albumClaimed = (() => {
    try { return new Set(JSON.parse(localStorage.getItem(`hh-mandarin-album-v1:${pid}`) ?? '[]')); }
    catch { return new Set(); }
  })();
  const saveAlbumClaimed = () => {
    try { localStorage.setItem(`hh-mandarin-album-v1:${pid}`, JSON.stringify([...albumClaimed])); } catch { /* */ }
  };

  function albumSection() {
    if (!pool?.all?.length) return null;
    const stats = albumStats(pool, p(), { masteryOf, isDue, M_KNOWN, M_LEARN });
    // tự mở khóa huy hiệu chủ đề đủ điều kiện (thưởng farm 1 lần/chủ đề)
    let newClaims = 0;
    for (const th of THEMES) {
      const st = stats.get(th.id);
      if (st?.done && !albumClaimed.has(th.id)) {
        albumClaimed.add(th.id); newClaims++;
        farmStudy(ctx, 'lesson', 25);
        progress.awardXp(pid, 10);
      }
    }
    if (newClaims) saveAlbumClaimed();
    const cards = THEMES.map((th) => {
      const st = stats.get(th.id) ?? { total: 0, known: 0, learning: 0, due: 0, goal: 0, pct: 0, done: false };
      const unlocked = albumClaimed.has(th.id);
      return h('div.mn-album-card', { dataset: { theme: th.id } },
        h('span.mn-album-icon', th.icon),
        h('span.mn-album-name', `${th.name}${st.due ? ` ·${st.due}` : ''}`),
        bar(Math.min(1, st.known / Math.max(1, st.goal)), `${st.known}/${st.goal}`),
        h('span.mn-album-state', st.done ? (unlocked ? '🏅' : '🎁') : `${st.pct}%`));
    });
    const doneCount = THEMES.filter((th) => albumClaimed.has(th.id)).length;
    return h('section.mn-section.mn-ytt',
      h('h4.mn-h4', `${t('mandarin.album.title')} ${doneCount}/${THEMES.length}`),
      h('img.mn-deco', { src: assetUrl('/assets/vfx/mb-vfx-blossom-corner.svg'), alt: '', 'aria-hidden': 'true' }),
      h('p.mn-sub', t('mandarin.album.sub')),
      h('div.mn-album-grid', cards));
  }

  // ---- trang bài học (day) --------------------------------------------------------------------------

  function dayWordCard(w, saved) {
    return h('article.mn-word', {},
      h('div.mn-word-top',
        h('span.mn-hanzi.lg', w.hanzi), speakBtn(w.hanzi),
        h('button.mn-save', {
          type: 'button', class: saved ? 'on' : '',
          title: saved ? t('mandarin.learn.unsave') : t('mandarin.learn.save'),
          'aria-label': t('mandarin.learn.save'),
          on: { click: (e) => { e.stopPropagation?.(); progress.toggleSaveWord(pid, w.id); render(); } },
        }, svgIcon('star', 18))),
      h('div.mn-pinyin', w.pinyin),
      w.meaning ? h('div.mn-meaning', w.meaning) : null,
      w.strokes ? h('div.mn-lesson-meta', chip(t('mandarin.write.strokes', { n: w.strokes }), 'mn-chip')) : null);
  }

  /** Các section deep_sections -> node (style mn-*). */
  function sectionNodes(full) {
    const intro = lessonIntro(full);
    const secs = lessonSections(full);
    const out = [];
    if (intro?.objectives?.length) out.push(h('section.mn-section',
      h('h4.mn-h4', `🎯 ${t('mandarin.learn.objectives')}`),
      intro.objectives.map((o) => h('p.mn-muted', `• ${o}`))));
    if (intro?.grammar?.length) out.push(h('section.mn-section',
      h('h4.mn-h4', `📐 ${t('mandarin.learn.grammar')}`),
      intro.grammar.map((g) => h('p.mn-muted', typeof g === 'string' ? g : (g.title ?? g.rule ?? '')))));
    if (intro?.summary) out.push(h('section.mn-section',
      h('h4.mn-h4', `📝 ${t('mandarin.learn.summary')}`), h('p.mn-muted', intro.summary)));
    for (const s of secs) {
      if (s.kind === 'theory') out.push(h('details.mn-stage.mn-day-sec', {},
        h('summary', h('span.mn-stage-title', s.title)),
        (s.body ?? '').split('\n').filter((l) => l.trim()).map((l) => h('p.mn-muted.mn-lp', l.trim()))));
      else if (s.kind === 'words') out.push(h('section.mn-section',
        h('h4.mn-h4', s.title),
        h('div.mn-words', (s.items ?? []).map((w) => h('article.mn-word', {},
          h('div.mn-word-top', h('span.mn-hanzi.lg', w.hanzi), speakBtn(w.hanzi)),
          h('div.mn-pinyin', w.pinyin ?? ''),
          w.vietnamese || w.meaning ? h('div.mn-meaning', w.vietnamese ?? w.meaning) : null,
          w.example?.hanzi ? h('div.mn-example',
            h('span.mn-ex-hanzi', w.example.hanzi), speakBtn(w.example.hanzi),
            h('span.mn-ex-pinyin', w.example.pinyin ?? ''),
            w.example.vietnamese ? h('span.mn-ex-meaning', w.example.vietnamese) : null) : null,
          w.note ? h('p.mn-muted.mn-lnote', w.note) : null)))));
      else if (s.kind === 'reading') out.push(h('section.mn-section',
        h('h4.mn-h4', s.title),
        (s.sentences ?? []).map((s2) => h('div.mn-phrase', {},
          h('div.mn-phrase-top', h('span.mn-hanzi', s2.hanzi), speakBtn(s2.hanzi)),
          s2.pinyin ? h('div.mn-pinyin', s2.pinyin) : null,
          s2.vietnamese ? h('div.mn-meaning', s2.vietnamese) : null))));
      else if (s.kind === 'dialogue') out.push(h('section.mn-section',
        h('h4.mn-h4', s.title),
        (s.lines ?? []).map((l) => h('div.mn-phrase.mn-dlg-line', { 'data-side': l.side ?? '' },
          h('div.mn-phrase-top', h('span.mn-hanzi', `${l.speaker ? `${l.speaker}: ` : ''}${l.hanzi}`), speakBtn(l.hanzi)),
          l.pinyin ? h('div.mn-pinyin', l.pinyin) : null,
          l.vietnamese ? h('div.mn-meaning', l.vietnamese) : null))));
      else if (s.kind === 'wordtree' && s.seed?.hanzi) out.push(h('section.mn-section',
        h('h4.mn-h4', s.title),
        h('div.mn-phrase', {},
          h('div.mn-phrase-top', h('span.mn-hanzi', s.seed.hanzi), speakBtn(s.seed.hanzi)),
          h('div.mn-pinyin', s.seed.pinyin ?? ''), h('div.mn-meaning', s.seed.meaning ?? '')),
        (s.branches ?? []).filter((b) => b?.hanzi).slice(0, 12).map((b) => h('div.mn-phrase', {},
          h('div.mn-phrase-top', h('span.mn-hanzi', b.hanzi), speakBtn(b.hanzi)),
          h('div.mn-pinyin', b.pinyin ?? ''), h('div.mn-meaning', b.meaning ?? b.vietnamese ?? '')))));
      else if (s.kind === 'practice') out.push(h('section.mn-section',
        h('h4.mn-h4', s.title), h('p.mn-muted', `${s.count ?? 0} ${t('mandarin.learn.practiceItems')}`)));
    }
    const cards = lessonFlashcards(full);
    if (cards.length) out.push(h('section.mn-section',
      h('h4.mn-h4', `🃏 ${t('mandarin.learn.flashcards')}`),
      h('div.mn-flips', cards.map((c) => h('button.mn-flipcard', {
        type: 'button',
        on: { click: (e) => e.currentTarget.classList.toggle('on') },
      }, h('span.mn-flipcard-front', c.front), h('span.mn-flipcard-back', c.back || '↺'))))));
    const chips = [...(intro?.strokes ?? []), ...lessonStrokes(full), ...(intro?.radicals ?? [])].slice(0, 20);
    if (chips.length) out.push(h('section.mn-section',
      h('h4.mn-h4', `✏️ ${t('mandarin.learn.strokes')}`),
      h('div.mn-vocab', chips.map((c) => h('span.mn-vocab-chip',
        `${c.stroke ?? c.radical ?? c.char ?? ''} ${c.name ?? c.meaning ?? c.vietnamese ?? ''}`.trim())))));
    return out;
  }

  function dayView(id) {
    const slim = dayData?.slim ?? null;
    const full = dayData?.full ?? null;
    const words = slim ? wordsOf(slim) : [];
    const pr = p();
    const saved = new Set(pr.savedWords);
    const st = slim ? gateStatus(pr, slim, words) : null;
    const meta = man?.[id - 1];
    const qs = full ? lessonQuestions(full) : [];

    const nodes = [
      backBtn(() => { view = { kind: 'list' }; dayData = null; render(); }),
      h('div.mn-lesson-head',
        h('div',
          h('div.mn-lesson-tags',
            chip(`Bài ${id}/${ROADMAP_TOTAL}`, 'mn-chip-hsk'),
            chip(t('mandarin.learn.year', { n: Math.ceil(id / 365) }), 'mn-chip'),
            slim?.ty && slim.ty !== 'new' ? chip(slim.ty) : null,
            slim?.lv ? chip(`Band ${slim.b}`, 'mn-chip-hsk') : null),
          h('h3.mn-h', meta?.t ?? `Bài ${id}`),
          slim?.t ? h('p.mn-sub', slim.t) : null,
          st ? h('div.mn-lesson-meta',
            chip(`${t('mandarin.learn.gateWords')}: ${st.seen}/${st.total} (${st.wordsPct}%)`, st.ready ? 'mn-chip-ok' : 'mn-chip'),
            chip(`${t('mandarin.learn.gateQuiz')}: ${st.quizOk}/${st.quizTot}`),
            slim.dlg?.length ? chip(`${t('mandarin.learn.gateDlg')}: ${st.dlgDone ? '✓' : '▫️'}`) : null) : null)),
    ];

    if (!dayData) {
      nodes.push(h('p.mn-muted.mn-ytt-loading', t('mandarin.learn.loadingDay')));
    } else {
      if (slim?.gp?.length) nodes.push(h('section.mn-section',
        h('h4.mn-h4', `📐 ${t('mandarin.learn.grammar')}`),
        slim.gp.map((g) => h('p.mn-muted', `• ${g}`))));
      if (words.length) nodes.push(h('section.mn-section',
        h('h4.mn-h4', t('mandarin.learn.words', { n: words.length })),
        h('div.mn-words', words.map((w) => dayWordCard(w, saved.has(w.id))))));
      if (slim?.dlg?.length) nodes.push(h('section.mn-section',
        h('h4.mn-h4', `💬 ${t('mandarin.tab.talk')}`),
        slim.dlg.map((l) => h('div.mn-phrase', {},
          h('div.mn-phrase-top', h('span.mn-hanzi', `${l[0] ? `${l[0]}: ` : ''}${l[1]}`), speakBtn(l[1])),
          l[2] ? h('div.mn-pinyin', l[2]) : null,
          l[3] ? h('div.mn-meaning', l[3]) : null))));
      if (full) nodes.push(...sectionNodes(full));
      else if (dayData.fullFailed) nodes.push(h('p.mn-muted', t('mandarin.ytt.loading')));

      const btns = [
        words.length ? h('button.btn', {
          type: 'button', dataset: { act: 'wordquiz' },
          on: { click: () => startWordQuiz(id, slim, words) },
        }, svgIcon('book', 18), t('mandarin.learn.wordQuiz')) : null,
        qs.length ? h('button.btn', {
          type: 'button', dataset: { act: 'exquiz' },
          on: { click: () => startExerciseQuiz(id, slim, full, qs) },
        }, svgIcon('check', 18), t('mandarin.learn.exercises', { n: qs.length })) : null,
        h('button.btn.btn--ghost', {
          type: 'button',
          on: { click: () => window.__hhMandarinTutor?.gatePop?.() },
        }, t('mandarin.learn.gateBtn')),
      ].filter(Boolean);
      nodes.push(h('div.mn-actions', ...btns));
    }
    body.replaceChildren(...nodes);
  }

  // ---- quiz trong panel: adapter shape tutor -> QuizRunner ---------------------------------------
  const toQuiz = (q) => ({
    prompt: q.prompt, helper: q._tag ?? null, audioText: q.speak ?? null,
    options: q.options, correctIndex: Math.max(0, q.options.indexOf(q.answer)),
    explanation: q.explain ?? null,
  });

  /** Luyện từ của bài: tối đa 8 từ -> poolQuestion (nghĩa/pinyin/chữ/thanh/nghe/cloze…). */
  function startWordQuiz(id, slim, words) {
    const picked = [...words].sort(() => Math.random() - 0.5).slice(0, Math.min(8, words.length));
    const radicals = ytt.ref?.KANGXI_214 ?? [];
    const list = picked.map((w) => {
      const peers = words.filter((x) => x.id !== w.id);
      const q = poolQuestion(w, peers, null, { radicals });
      return { word: w, q: { ...toQuiz(q), _word: w } };
    });
    runDayQuiz(id, list, 'words');
  }

  /** Bài tập exercises của bài (day-exercises). */
  function startExerciseQuiz(id, slim, full, qs) {
    const list = qs.map((q) => ({ q: { ...toQuiz(q), _tag: q._tag } }));
    runDayQuiz(id, list, 'ex');
  }

  function runDayQuiz(id, list, mode) {
    quiz?.destroy?.();
    let correct = 0;
    const seenWords = new Set();
    quiz = QuizRunner(body, list.map((x) => x.q), {
      back: { onClick: () => { view = { kind: 'day', id }; render(); } },
      onAnswer: (q, oi) => {
        const ok = oi === q.correctIndex;
        if (mode === 'words' && q._word) {
          const w = q._word;
          if (!seenWords.has(w.id)) { seenWords.add(w.id); recordSeen(pid, w.id).catch(() => {}); }
          const pr = progress.load(pid);
          progress.save(pid, bumpRoadGate(pr, id, 'w', w.id));
          recordAnswer(pid, w, ok).catch(() => {});
        }
        { const pr = progress.load(pid); progress.save(pid, bumpRoadGate(pr, id, 'q', ok)); }
        if (ok) correct++;
      },
      onDone: ({ total }) => {
        // 1 lần thưởng farm: recordQuiz trả xp (correct*10) -> farmStudy; không cộng thêm xp local nữa
        // (trước đây farmStudy 2 lần = XP farm bị nhân đôi).
        const r = progress.recordQuiz?.(pid, `roadmap-${id}`, correct, total);
        if (r?.xp > 0) farmStudy(ctx, 'quiz', r.xp);
        if (correct > 0) bumpQuest(pid, 'quiz');
        xpNote(ctx, { xp: r?.xp ?? 0, newBadges: (r?.newBadges ?? []).map(badgeName) });
        ui2toast(correct, total, id);
        view = { kind: 'day', id };
        render();
      },
    });
  }

  function ui2toast(correct, total, id) {
    ctx.ui?.toast?.(`📝 Bài ${id}: ${correct}/${total} đúng`, { kind: correct ? 'ok' : 'info', ms: 3500 });
  }

  // ---- render --------------------------------------------------------------------------------------
  function render() {
    if (view.kind === 'day') {
      if (!dayData || dayData.id !== view.id) {
        dayData = { id: view.id, slim: null, full: null, fullFailed: false };
        const id = view.id;
        roadDay(id).then((slim) => {
          if (view.kind === 'day' && view.id === id) { dayData.slim = slim; render(); }
        }).catch(() => {});
        dayFull(id).then((full) => {
          if (view.kind === 'day' && view.id === id) { dayData.full = full; render(); }
        }).catch(() => { if (view.kind === 'day' && view.id === id) { dayData.fullFailed = true; render(); } });
      }
      dayView(view.id);
    } else listView();
  }
  render();
  return { destroy() { quiz?.destroy?.(); } };
}
