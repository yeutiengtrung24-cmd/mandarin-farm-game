// Sing tab: the ported Yêu Tiếng Trung songbook — 139 Chinese songs with per-line pinyin and
// Vietnamese, plus karaoke videos (YouTube embeds) for the songs that have them. Opening a song
// marks it in the notebook (+10 XP once); every line reads aloud on tap.
import { h } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { BADGES } from './data.js';
import { progress } from './store.js';
import { bloomImg, decoImg, speakBtn, xpNote, backBtn, chip, bar } from './bits.js';
import { loadYtt, farmStudy } from './ytt.js';

const SONG_XP = 10;

export function mountSing(body, ctx) {
  const pid = ctx.store.pid;
  let view = { kind: 'list' };
  let ytt = { status: 'loading' };
  let songGrid = null;
  const q = { text: '', diff: 'all' };

  Promise.all([loadYtt('songs')]).then(([s]) => {
    ytt = { status: 'ready', songs: s };
    if (view.kind === 'list' && body.isConnected) render();
  }).catch(() => { ytt = { status: 'error' }; });

  const badgeName = (id) => BADGES.find((b) => b.id === id)?.name ?? id;

  function filtered() {
    const songs = ytt.songs?.CHINESE_SONGS_DATABASE ?? [];
    const needle = q.text.trim().toLowerCase();
    return songs.filter((s) => {
      if (q.diff !== 'all' && s.difficulty !== q.diff) return false;
      if (!needle) return true;
      return (s.title ?? '').toLowerCase().includes(needle)
        || (s.vietTitle ?? '').toLowerCase().includes(needle)
        || (s.artist ?? '').toLowerCase().includes(needle);
    });
  }

  function songCard(s) {
    const done = progress.load(pid).completedSongs?.includes(s.id);
    return h('button.mn-game', {
      type: 'button',
      on: { click: () => { view = { kind: 'song', id: s.id }; render(); } },
    },
      h('span.mn-song-cover', { style: { background: `linear-gradient(135deg, var(--mn-accent,#FF7A1A), var(--mn-gold,#FFC93C))` } }, s.title?.slice(0, 1) ?? '歌'),
      h('span.mn-game-body',
        h('span.mn-lesson-title', s.vietTitle ?? s.title),
        h('span.mn-lesson-sub', `${s.title} · ${s.artist ?? ''}`),
        h('span.mn-lesson-meta',
          s.difficulty ? chip(s.difficulty, 'mn-chip-accent') : null,
          s.genre ? chip(s.genre) : null,
          done ? chip(t('mandarin.talk.done'), 'mn-chip-ok') : null)));
  }

  function listView() {
    songGrid = h('div.mn-games');
    body.replaceChildren(
      h('div.mn-hero', bloomImg('mascot-19', 'mn-hero-img'), decoImg('chinese-culture/mb-deco-hanging-lantern.svg'),
        h('div.mn-hero-text',
          h('h3.mn-h', t('mandarin.sing.heroTitle')),
          h('p.mn-sub', t('mandarin.sing.heroSub')))),
      h('input.mn-search', {
        type: 'search', placeholder: t('mandarin.ytt.search'), 'aria-label': t('mandarin.ytt.search'),
        value: q.text,
        on: { input: (e) => { q.text = e.target.value; paintSongs(e.target); } },
      }),
      songGrid);
    paintSongs();
  }

  function paintSongs() {
    const grid = songGrid;
    if (!grid) return;
    const rows = filtered();
    grid.replaceChildren(...rows.slice(0, 120).map(songCard));
    if (rows.length > 120) grid.append(h('p.mn-muted', t('mandarin.ytt.vocabCount', { a: 120, b: rows.length })));
  }

  function karaokeFor(s) {
    const catalog = ytt.songs?.KARAOKE_VIDEO_CATALOG ?? {};
    return catalog[s.id] ?? [];
  }

  function songView() {
    const s = (ytt.songs?.CHINESE_SONGS_DATABASE ?? []).find((x) => x.id === view.id);
    if (!s) { view = { kind: 'list' }; return; }
    const done = progress.load(pid).completedSongs?.includes(s.id);
    const karaoke = karaokeFor(s);
    body.replaceChildren(
      backBtn(() => { view = { kind: 'list' }; render(); }),
      h('div.mn-dlg-head', bloomImg('mascot-19', 'mn-avatar'),
        h('div', h('strong', s.vietTitle ?? s.title),
          h('span.mn-muted', `${s.title} · ${s.artist ?? ''}`))),
      h('div.mn-progress-mini', bar(done ? 1 : 0.3)),
      h('div.mn-song-meta',
        s.difficulty ? chip(s.difficulty, 'mn-chip-accent') : null,
        s.genre ? chip(s.genre) : null,
        chip(t('mandarin.ytt.lines', { n: s.lyrics?.length ?? 0 }))),
      karaoke.length ? h('div.mn-karaoke', karaoke.slice(0, 2).map((v) => h('div.mn-karaoke-item',
        h('iframe', {
          src: `https://www.youtube.com/embed/${v.videoId}`, title: v.title || s.title,
          loading: 'lazy', allowfullscreen: true,
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
        })))) : null,
      h('div.mn-paper.mn-reading', (s.lyrics ?? []).map((l, i) => h('div.mn-lyric',
        h('div.mn-lyric-top',
          h('span.mn-hanzi', l.hz), speakBtn(l.hz),
          h('span.mn-lyric-vi', l.vi ?? '')),
        h('div.mn-pinyin', l.py ?? ''),
        l.boi ? h('div.mn-lyric-boi', l.boi) : null,
        l.english ? h('div.mn-lyric-en', l.english) : null))),
      h('div.mn-actions',
        h('button.btn.btn--primary', {
          type: 'button', disabled: done,
          on: { click: () => {
            const res = progress.completeGeneric(pid, 'completedSongs', s.id, SONG_XP);
            farmStudy(ctx, 'song', SONG_XP);
            const names = res.newBadges.map(badgeName);
            xpNote(ctx, { p: res.p, xp: res.first ? SONG_XP : 0, first: res.first, newBadges: names });
            render();
          } },
        }, done ? t('mandarin.talk.done') : t('mandarin.ytt.finishSong', { xp: SONG_XP }))));
  }

  function render() {
    body.replaceChildren();
    if (view.kind === 'song') songView();
    else listView();
  }
  render();
  return { destroy() {} };
}
