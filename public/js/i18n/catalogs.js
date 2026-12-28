// Every catalog area of the game, one English module (the source, loaded with the page) and one module per other
// language (loaded only when that language is chosen) per area. One area = one lane's files, so two lanes never edit
// the same catalog (docs/agent-notes/i18n-core.md "Areas"). Lane A owns this list; every lane's areas are already in
// it: a lane fills its own <lang>/<area>.js and never needs to touch this file. Literal import() lines on purpose:
// the server versions every module it can find (server/static.js), and finds only literal specifiers.
import core from './en/core.js';
import shell from './en/shell.js';
import hud from './en/hud.js';
import toolbar from './en/toolbar.js';
import toasts from './en/toasts.js';
import moments from './en/moments.js';
import settings from './en/settings.js';
import social from './en/social.js';
import game from './en/game.js';
import multi from './en/multi.js';
import league from './en/league.js';
import weekly from './en/weekly.js';
import feed from './en/feed.js';
import goals from './en/goals.js';
import market from './en/market.js';
import farm from './en/farm.js';
import collect from './en/collect.js';
import home from './en/home.js';
import keep from './en/keep.js';
import privacy from './en/privacy.js';
import front from './en/front.js';
import dock from './en/dock.js';
import cheer from './en/cheer.js';
import feat from './en/feat.js';
import boot from './en/boot.js';
import mandarin from './en/mandarin.js';

/** [area, English catalog, { lang: loader }] in load order. */
export const AREAS = [
  // lane A: core and shell
  ['core', core, { bg: () => import('./bg/core.js'), vi: () => import('./vi/core.js'), zh: () => import('./zh/core.js') }],
  ['shell', shell, { bg: () => import('./bg/shell.js'), vi: () => import('./vi/shell.js'), zh: () => import('./zh/shell.js') }],
  ['hud', hud, { bg: () => import('./bg/hud.js'), vi: () => import('./vi/hud.js'), zh: () => import('./zh/hud.js') }],
  ['toolbar', toolbar, { bg: () => import('./bg/toolbar.js'), vi: () => import('./vi/toolbar.js'), zh: () => import('./zh/toolbar.js') }],
  ['toasts', toasts, { bg: () => import('./bg/toasts.js'), vi: () => import('./vi/toasts.js'), zh: () => import('./zh/toasts.js') }],
  ['moments', moments, { bg: () => import('./bg/moments.js'), vi: () => import('./vi/moments.js'), zh: () => import('./zh/moments.js') }],
  ['settings', settings, { bg: () => import('./bg/settings.js'), vi: () => import('./vi/settings.js'), zh: () => import('./zh/settings.js') }],
  ['social', social, { bg: () => import('./bg/social.js'), vi: () => import('./vi/social.js'), zh: () => import('./zh/social.js') }],
  ['game', game, { bg: () => import('./bg/game.js'), vi: () => import('./vi/game.js'), zh: () => import('./zh/game.js') }],
  ['multi', multi, { bg: () => import('./bg/multi.js'), vi: () => import('./vi/multi.js'), zh: () => import('./zh/multi.js') }],
  // lane B: league and weekly panels (the content names table is i18n/<lang>/names.js)
  ['league', league, { bg: () => import('./bg/league.js'), vi: () => import('./vi/league.js'), zh: () => import('./zh/league.js') }],
  ['weekly', weekly, { bg: () => import('./bg/weekly.js'), vi: () => import('./vi/weekly.js'), zh: () => import('./zh/weekly.js') }],
  // lane C: feed, Journal, goals and quests
  ['feed', feed, { bg: () => import('./bg/feed.js'), vi: () => import('./vi/feed.js'), zh: () => import('./zh/feed.js') }],
  ['goals', goals, { bg: () => import('./bg/goals.js'), vi: () => import('./vi/goals.js'), zh: () => import('./zh/goals.js') }],
  // lane D: economy, collect and home panels
  ['market', market, { bg: () => import('./bg/market.js'), vi: () => import('./vi/market.js'), zh: () => import('./zh/market.js') }],
  ['farm', farm, { bg: () => import('./bg/farm.js'), vi: () => import('./vi/farm.js'), zh: () => import('./zh/farm.js') }],
  ['collect', collect, { bg: () => import('./bg/collect.js'), vi: () => import('./vi/collect.js'), zh: () => import('./zh/collect.js') }],
  ['home', home, { bg: () => import('./bg/home.js'), vi: () => import('./vi/home.js'), zh: () => import('./zh/home.js') }],
  // multi-farm hosting: the keys (a lost device's way back), privacy, and the landing page's words (also the game's
  // ideas card and star card). 'keep' and 'front' are also registered on their own (i18n/keep.js, i18n/front.js) by
  // the modules the landing page shares: register() keeps the first.
  ['keep', keep, { bg: () => import('./bg/keep.js'), vi: () => import('./vi/keep.js'), zh: () => import('./zh/keep.js') }],
  ['privacy', privacy, { bg: () => import('./bg/privacy.js'), vi: () => import('./vi/privacy.js'), zh: () => import('./zh/privacy.js') }],
  ['front', front, { bg: () => import('./bg/front.js'), vi: () => import('./vi/front.js'), zh: () => import('./zh/front.js') }],
  // release 1.0 (docs/agent-briefs/release-scope.md §3 step 0): one new area per lane, so no two lanes share a
  // catalog. dock: ui-shell; cheer: life-feel; feat: features; boot: infra (harvey keeps 'harness', infra 'front').
  ['dock', dock, { bg: () => import('./bg/dock.js'), vi: () => import('./vi/dock.js'), zh: () => import('./zh/dock.js') }],
  ['cheer', cheer, { bg: () => import('./bg/cheer.js'), vi: () => import('./vi/cheer.js'), zh: () => import('./zh/cheer.js') }],
  ['feat', feat, { bg: () => import('./bg/feat.js'), vi: () => import('./vi/feat.js'), zh: () => import('./zh/feat.js') }],
  ['boot', boot, { bg: () => import('./bg/boot.js'), vi: () => import('./vi/boot.js'), zh: () => import('./zh/boot.js') }],
  // the Mandarin Bloom (ui/panels/mandarin): the dock label needs it before the first open
  ['mandarin', mandarin, { bg: () => import('./bg/mandarin.js'), vi: () => import('./vi/mandarin.js'), zh: () => import('./zh/mandarin.js') }],
];

/**
 * Areas registered on demand by their own entry, not with the page (the tests check them like the others):
 * [area, () => import(en), { lang: () => import(<lang>/<area>.js) }]. 'harness': the in-game helper
 * (i18n/harness.js, loaded by ui/harness/boot.js only when the farm's server offers the helper).
 */
export const LAZY_AREAS = [
  ['harness', () => import('./en/harness.js'), {
    bg: () => import('./bg/harness.js'),
    vi: () => import('./vi/harness.js'),
    zh: () => import('./zh/harness.js'),
  }],
];

/** Every area with its English catalog loaded: [area, en, bgLoader] (tests and tools; the Bulgarian loader, as before). */
export const allAreas = async () => [
  ...AREAS.map(([a, en, l]) => [a, en, l.bg]),
  ...await Promise.all(LAZY_AREAS.map(async ([a, en, l]) => [a, (await en()).default, l.bg])),
];
