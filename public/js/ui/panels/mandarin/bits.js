// Shared bits of the Mandarin Bloom views: cover art, the speaker button, XP toasts, small widgets.
import { h, svgIcon, fmt } from '../kit.js';
import { assetUrl } from '../../../net/asset-base.js';
import { t } from '../../../i18n/index.js';
import { speak, speechSupported } from './speech.js';

export const BLOOM = (name) => assetUrl(`/assets/bloom/${name}.png`);

/** A bloom cover/portrait <img> (scene-*, hero-girl, mascot-*, dialogue-*, illust-*, season-*, reward-*). */
export function bloomImg(name, cls = '') {
  return h(`img.mn-img${cls ? `.${cls.split(' ').join('.')}` : ''}`, {
    src: BLOOM(name), alt: '', loading: 'lazy', draggable: 'false', decoding: 'async',
  });
}

/** Decorative SVG from the yeutiengtrung mandarin-bloom kit (/assets/mb/decorations/...). */
export function decoImg(path, cls = 'mn-deco mn-deco-drift') {
  return h(`img.${cls.split(' ').join('.')}`, {
    src: assetUrl(`/assets/mb/decorations/${path}`), alt: '', 'aria-hidden': 'true', loading: 'lazy',
  });
}

/** Small speaker button: reads the hanzi aloud (zh-CN). Hidden where speech is unsupported. */
export function speakBtn(text, cls = '') {
  if (!speechSupported()) return null;
  return h(`button.mn-speak${cls ? `.${cls.split(' ').join('.')}` : ''}`, {
    type: 'button', title: t('mandarin.speak'), 'aria-label': t('mandarin.speak'),
    on: { click: (e) => { e.stopPropagation(); speak(text); } },
  }, svgIcon('sound', 18));
}

/** A hanzi + pinyin + meaning line with a speaker. */
export function phrase(hanzi, pinyin, meaning, { size = '' } = {}) {
  return h(`div.mn-phrase${size ? `.${size}` : ''}`,
    h('div.mn-phrase-top', h('span.mn-hanzi', hanzi), speakBtn(hanzi)),
    pinyin ? h('div.mn-pinyin', pinyin) : null,
    meaning ? h('div.mn-meaning', meaning) : null);
}

/** Tell the player what an award did: "+40 XP", a level-up line, newly earned badges. */
export function xpNote(ctx, result, xpKey = 'mandarin.xpGain') {
  if (!result) return;
  const bits = [];
  if (result.xp) bits.push(t(xpKey, { n: result.xp }));
  else if (result.showTotal && result.p?.xp) bits.push(t('mandarin.xpNow', { n: fmt(result.p.xp) }));
  // "Cấp" giờ là số bài trong lộ trình 1095 — mốc XP nội bộ không còn báo lên cấp nữa
  if (result.newBadges?.length) bits.push(t('mandarin.badgeEarned', { names: result.newBadges.join(', ') }));
  if (bits.length) ctx.ui.toast(bits.join(' · '), { kind: 'ok' });
}

/** A "‹ Back" row button used by the in-panel drill-downs. */
export function backBtn(onClick) {
  return h('button.btn.btn--ghost.mn-back', { type: 'button', on: { click: onClick } }, '‹', t('mandarin.back'));
}

export function chip(text, cls = '') {
  return h(`span.mn-chip${cls ? `.${cls.split(' ').join('.')}` : ''}`, text);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** An SVG-namespaced element (h() makes HTML elements, which do not render inside <svg>). */
export function sv(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function bar(pct, label = null) {
  const fill = h('span.mn-bar-fill');
  const el = h('span.mn-bar', { role: label ? 'progressbar' : null, 'aria-valuemin': label ? '0' : null, 'aria-valuemax': label ? '100' : null, 'aria-valuenow': label ? String(Math.round(pct * 100)) : null, style: { '--p': String(Math.max(0, Math.min(1, pct))) } }, fill, label !== null ? h('span.mn-bar-label', label) : null);
  return el;
}
