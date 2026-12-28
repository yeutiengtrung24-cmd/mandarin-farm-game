// Me tab: the learner's notebook — XP/level, streak, this week's XP, badges, saved words,
// the 16 paper themes for this corner, and a reset.
import { h, svgIcon, fmt } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES, BADGE_TIER_META, THEMES } from './data.js';
import { WORD_MAP } from './logic.js';
import { progress } from './store.js';
import { bloomImg, decoImg, chip, bar } from './bits.js';
import { loadYtt, vocabMap } from './ytt.js';
import { loadPool } from './vocab-pool.js';
import { roadLevel, roadReview, ROADMAP_TOTAL } from './roadmap.js';

const WEEK_KEYS = ['mandarin.me.mon', 'mandarin.me.tue', 'mandarin.me.wed', 'mandarin.me.thu', 'mandarin.me.fri', 'mandarin.me.sat', 'mandarin.me.sun'];

export function mountMe(body, ctx) {
  const pid = ctx.store.pid;
  let armed = 0;
  let yttWords = null;
  let poolWords = null;

  // saved `ytt:` words resolve against the ported vocab bank; `hsk` ids against the HSK pool (lazy, ~11k)
  loadYtt('core').then((core) => {
    yttWords = vocabMap(core);
    if (body.isConnected) render();
  }).catch(() => {});
  loadPool().then((pl) => {
    poolWords = pl.byId;
    if (body.isConnected) render();
  }).catch(() => {});

  function render() {
    const p = progress.load(pid);
    const todayIdx = (new Date().getDay() + 6) % 7;
    const todayXp = p.weeklyXp[todayIdx] ?? 0;
    const badges = progress.badgeStatuses(p);
    const earnedCount = badges.filter((b) => b.earned).length;
    const savedWords = p.savedWords.map((id) => WORD_MAP[id]
      ?? (id.startsWith('ytt:') && yttWords ? yttWords.get(id.slice(4)) : null)
      ?? (id.startsWith('hsk') && poolWords ? poolWords.get(id) : null)).filter(Boolean);
    const theme = THEMES.find((th) => th.id === p.theme) || THEMES[0];
    const maxWeek = Math.max(1, ...p.weeklyXp);
    const roadLvl = roadLevel(p);
    const roadRev = roadReview(p);
    const roadLine = `Bài ${roadLvl}/${ROADMAP_TOTAL}${roadRev ? ` · đang ôn lại Bài ${roadRev}` : ''}`;

    // the corner's own palette follows the chosen theme (scoped to this panel body)
    body.style.setProperty('--mn-bg', theme.bg);
    body.style.setProperty('--mn-surface', theme.surface);
    body.style.setProperty('--mn-ink', theme.ink);
    body.style.setProperty('--mn-accent', theme.accent);
    body.style.setProperty('--mn-accent2', theme.accent2);
    body.style.setProperty('--mn-gold', theme.gold);
    body.style.setProperty('--mn-radius', `${theme.radius}px`);

    body.replaceChildren(
      h('div.mn-me-head', bloomImg('hero-girl', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-cloud-scroll.svg'),
        h('div.mn-hero-text',
          h('h3.mn-h', t('mandarin.me.title')),
          h('div.mn-hero-stats',
            chip(t('mandarin.me.xp', { n: fmt(p.xp) }), 'mn-chip-gold'),
            chip(t('mandarin.me.lesson', { n: roadLvl }), 'mn-chip-accent'),
            chip(`🔥 ${p.streak}`, 'mn-chip-fire')))),
      h('section.mn-section', h('h4.mn-h4', t('mandarin.me.progress')),
        bar(roadLvl / ROADMAP_TOTAL, t('mandarin.me.lessonBar', { n: roadLvl, total: ROADMAP_TOTAL })),
        h('div.mn-week', p.weeklyXp.map((v, i) => h('div.mn-week-day',
          h('span.mn-week-n', fmt(v)),
          h('span.mn-week-bar', { style: { height: `${Math.max(4, (v / maxWeek) * 100)}%` } }),
          h('span.mn-week-d', t(WEEK_KEYS[i])))))),
      h('section.mn-section', h('h4.mn-h4', t('mandarin.me.today', { xp: todayXp }))),
      h('section.mn-section',
        h('h4.mn-h4', t('mandarin.me.badges', { a: earnedCount, b: badges.length })),
        h('div.mn-badges', badges.map(({ badge, earned, percent }) => {
          const meta = BADGE_TIER_META[badge.tier];
          return h(`div.mn-badge${earned ? '.earned' : ''}`, { style: { '--tier': meta.color } },
            bloomImg(badge.icon, 'mn-badge-img'),
            h('span.mn-badge-name', badge.name),
            h('span.mn-badge-desc', badge.description),
            h('span.mn-badge-bar', bar(percent / 100)));
        }))),
      h('section.mn-section',
        h('h4.mn-h4', t('mandarin.me.words', { n: savedWords.length })),
        savedWords.length
          ? h('div.mn-saved', savedWords.map((w) => h('span.mn-vocab-chip', w.hanzi,
              h('small', `${w.pinyin} · ${w.meaning}`))))
          : h('p.mn-muted', t('mandarin.me.noWords'))),
      h('section.mn-section',
        h('h4.mn-h4', t('mandarin.me.theme')),
        h('p.mn-muted', theme.description),
        h('div.mn-themes', THEMES.map((th) => h('button.mn-theme', {
          type: 'button', class: th.id === p.theme ? 'on' : '',
          style: { '--th-bg': th.bg, '--th-accent': th.accent },
          title: th.name,
          on: { click: () => { progress.setTheme(pid, th.id); render(); } },
        }, h('span.mn-theme-dot'), h('span', th.name))))),
      h('section.mn-section',
        h('h4.mn-h4', t('mandarin.me.backup')),
        h('p.mn-muted', t('mandarin.me.backupSub')),
        h('div.mn-backup-row',
          h('button.btn.btn--primary', {
            type: 'button',
            on: {
              click: () => {
                // gom toàn bộ tiến độ học của pid này (sổ tay SRS + nhiệm vụ + album + tutor)
                const data = { app: 'mandarin-bloom', pid, at: Date.now(), store: {} };
                try {
                  for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && (k.includes(pid) || k.startsWith('hh-mandarin'))) data.store[k] = localStorage.getItem(k);
                  }
                } catch { /* */ }
                const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `mandarin-bloom-save-${pid}-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
              },
            },
          }, `⬇ ${t('mandarin.me.export')}`),
          h('label.btn.btn--ghost', {},
            `⬆ ${t('mandarin.me.import')}`,
            h('input', {
              type: 'file', accept: '.json,application/json', hidden: true,
              on: {
                change: (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  f.text().then((txt) => {
                    try {
                      const data = JSON.parse(txt);
                      if (!data?.store || typeof data.store !== 'object') throw new Error('bad');
                      for (const [k, v] of Object.entries(data.store)) {
                        if (typeof v === 'string') localStorage.setItem(k, v);
                      }
                      location.reload();
                    } catch { /* file không đúng định dạng */ }
                  }).catch(() => {});
                  e.target.value = '';
                },
              },
            })))),
      h('section.mn-section',
        h('h4.mn-h4', `📖 ${t('mandarin.me.title')} · Lộ trình ${ROADMAP_TOTAL} bài`),
        h('p.mn-muted', roadLine),
        h('div.mn-backup-row',
          h('button.btn.btn--primary', {
            type: 'button',
            on: {
              click: () => {
                // mở popup tiến độ bài của tutor (có nút ◀ Bài trước/sau để ôn bất kỳ bài 1..N)
                window.__hhMandarinTutor?.gatePop?.();
              },
            },
          }, `📖 Ôn lại cấp cũ (Bài ${roadLevel(p)})`))),
      h('section.mn-section.mn-danger',
        h('button.btn.btn--ghost', {
          type: 'button',
          on: { click: () => {
            const b = body.querySelector('.mn-danger .btn');
            if (!armed) {
              armed = setTimeout(() => { armed = 0; b.textContent = t('mandarin.me.reset'); }, 4000);
              b.textContent = t('mandarin.me.resetSure');
              return;
            }
            clearTimeout(armed); armed = 0;
            progress.reset(pid); render();
          } },
        }, svgIcon('undo', 18), t('mandarin.me.reset'))));
  }
  render();
  return { destroy() { if (armed) clearTimeout(armed); } };
}
