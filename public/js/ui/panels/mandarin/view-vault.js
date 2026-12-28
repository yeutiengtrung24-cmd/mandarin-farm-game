// Vault tab — sổ tay từ vựng toàn kho ~11k từ của yeutiengtrung: duyệt theo cấp HSK,
// tìm theo chữ Hán/pinyin/nghĩa, lọc trạng thái SRS (mới/đang học/đã thuộc/đến hạn/đã lưu),
// nghe phát âm, lưu từ, xem câu ví dụ. Dữ liệu lazy qua loadPool() (vocab-pool.js).
import { h } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { progress } from './store.js';
import { bloomImg, decoImg, chip, speakBtn } from './bits.js';
import { loadPool, HSK_LEVELS, levelLabel, masteryOf, isDue, M_NEW, M_LEARN, M_KNOWN, levelStats } from './vocab-pool.js';

const PAGE = 120;
const STATE_FILTERS = ['all', 'due', 'learn', 'known', 'new', 'saved'];

export function mountVault(body, ctx) {
  const pid = ctx.store.pid;
  let pool = null;
  let q = '';
  let lvl = 'all';
  let state = 'all';
  let shown = PAGE;
  let openId = null;
  const destroyed = { v: false };

  loadPool().then((pl) => {
    pool = pl;
    if (!destroyed.v && body.isConnected) render();
  }).catch(() => {});

  function filtered(p = progress.load(pid)) {
    if (!pool) return [];
    const needle = q.trim().toLowerCase();
    const saved = new Set(p.savedWords);
    const now = Date.now();
    const out = [];
    for (const w of pool.all) {
      if (lvl !== 'all' && w.level !== Number(lvl)) continue;
      const m = masteryOf(p, w.id);
      if (state === 'due' && !isDue(p, w.id, now)) continue;
      else if (state === 'learn' && m !== M_LEARN) continue;
      else if (state === 'known' && m !== M_KNOWN) continue;
      else if (state === 'new' && m !== M_NEW) continue;
      else if (state === 'saved' && !saved.has(w.id)) continue;
      if (needle && !w.hanzi.toLowerCase().includes(needle)
        && !w.pinyin.toLowerCase().includes(needle)
        && !(w.meaning ?? '').toLowerCase().includes(needle)) continue;
      out.push(w);
    }
    return out;
  }

  function stateChip(w, p) {
    const now = Date.now();
    if (isDue(p, w.id, now)) return chip(t('mandarin.ytt.dueReview'), 'mn-chip-fire');
    const m = masteryOf(p, w.id);
    if (m === M_KNOWN) return chip(t('mandarin.ytt.mKnown'), 'mn-chip-ok');
    if (m === M_LEARN) return chip(t('mandarin.ytt.mLearn'), 'mn-chip-accent');
    return chip(t('mandarin.ytt.mNew'), '');
  }

  function wordRow(w, p) {
    const open = openId === w.id;
    const saved = p.savedWords.includes(w.id);
    const due = isDue(p, w.id);
    const s = p.wordStates?.[w.id];
    return h(`div.mn-vrow${open ? '.open' : ''}${due ? '.due' : ''}`,
      h('div.mn-vrow-main', { on: { click: () => { openId = open ? null : w.id; render(); } } },
        h('span.mn-vrow-hanzi', w.hanzi),
        h('span.mn-vrow-mid',
          h('span.mn-vrow-py', w.pinyin || '—'),
          w.meaning ? h('span.mn-vrow-mean', w.meaning) : null),
        chip(levelLabel(w.level), 'mn-chip-hsk'),
        stateChip(w, p),
        h('button.mn-vrow-star', {
          type: 'button',
          title: saved ? t('mandarin.learn.unsave') : t('mandarin.learn.save'),
          'aria-label': t('mandarin.learn.save'),
          class: saved ? 'on' : '',
          on: { click: (e) => { e.stopPropagation?.(); progress.toggleSaveWord(pid, w.id); render(); } },
        }, saved ? '★' : '☆')),
      speakBtn(w.hanzi, 'mn-vrow-speak'),
      open ? h('div.mn-vrow-detail',
        w.sentence ? h('div.mn-vrow-line',
          speakBtn(w.sentence),
          h('span', w.sentence),
          w.sentencePinyin ? h('small', w.sentencePinyin) : null) : null,
        w.cloze && w.cloze !== w.sentence ? h('div.mn-vrow-line', h('em', w.cloze)) : null,
        (() => {
          const st = levelStats(p, pool.byLevel.get(w.level) ?? []);
          return h('div.mn-vrow-meta', chip(t('mandarin.ytt.levelStat',
            { k: st.known, n: st.total, l: st.learning, d: st.due }), 'mn-chip-hsk'));
        })()) : null);
  }

  function render() {
    const p = progress.load(pid);
    const words = filtered();
    const slice = words.slice(0, shown);
    const stateChips = STATE_FILTERS.map((f) => h('button.mn-chip-btn', {
      type: 'button', class: state === f ? 'on' : '',
      on: { click: () => { state = f; shown = PAGE; render(); } },
    }, f === 'all' ? t('mandarin.ytt.mAll')
      : f === 'due' ? `🔥 ${t('mandarin.ytt.dueReview')}`
      : f === 'learn' ? t('mandarin.ytt.mLearn')
      : f === 'known' ? t('mandarin.ytt.mKnown')
      : f === 'new' ? t('mandarin.ytt.mNew')
      : `★ ${t('mandarin.vault.saved')}`));

    body.replaceChildren(
      h('div.mn-vault-head', bloomImg('hero-girl', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-jade-knot.svg'),
        h('div.mn-hero-text',
          h('h3.mn-h', t('mandarin.vault.title')),
          h('p.mn-muted', pool
            ? t('mandarin.vault.sub', { n: pool.all.length })
            : t('mandarin.ytt.loading')))),
      pool ? h('div.mn-lib-tools',
        h('input.mn-search', {
          type: 'search', placeholder: t('mandarin.ytt.search'), value: q,
          on: { input: (e) => { q = e.target.value; shown = PAGE; renderList(); } },
        }),
        stateChips,
        h('div.mn-lib-tools', HSK_LEVELS.map((n) => h('button.mn-chip-btn', {
          type: 'button', class: lvl === String(n) ? 'on' : '',
          on: { click: () => { lvl = lvl === String(n) ? 'all' : String(n); shown = PAGE; render(); } },
        }, levelLabel(n))))) : null,
      h('div.mn-vault-list'),
      pool ? h('div.mn-lib-tools',
        h('span.mn-muted', t('mandarin.vault.count', { a: Math.min(shown, words.length), b: words.length })),
        words.length > shown ? h('button.btn.btn--ghost', {
          type: 'button',
          on: { click: () => { shown += PAGE; renderList(); } },
        }, t('mandarin.ytt.showMore')) : null) : null);
    renderList();
  }

  // list renders separately so search typing doesn't rebuild the toolbar (keeps focus)
  function renderList() {
    const list = body.querySelector('.mn-vault-list');
    if (!list) return;
    const p = progress.load(pid);
    const words = filtered(p);
    list.replaceChildren(...words.slice(0, shown).map((w) => wordRow(w, p)));
    if (!words.length) {
      list.append(h('p.mn-muted.mn-vault-empty', t('mandarin.vault.empty')));
    }
  }

  render();
  return { destroy() { destroyed.v = true; } };
}
