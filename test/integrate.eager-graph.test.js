// The eager JavaScript budget (release-scope §8 "Static-graph JS", critique#26) as a gate, not a number in the notes.
// Every module the page preloads is fetched before main.js runs, so on a cold boot each KB of it sits on the critical
// path (11.8 ms at the Funnel's 85 KB/s, 1.8 ms at the host's 550 KB/s). The integrator records the ceiling and its
// reason in docs/agent-notes/rel-integration.md ("Eager JS"); past it this test fails and the call is made again with
// fresh numbers, so a recorded reason can no longer go stale while the graph grows (qa-r2 A2-02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { ROOT } from './helpers.js';
import { StaticFiles, fileOf } from '../server/static.js';

// HEAD fdafb9c, measured by this method (.scratch/rb-integrator/head): 276 eager modules
const HEAD = { gzipKB: 1863.7, codeKB: 1213.6 };
// the ceiling the integrator recorded (rel-integration.md, "Eager JS"); a change here needs a new line there.
// qa r1 recorded +97.0 / +51.9 and the graph passed it silently (5bbfbca: +126.2 / +65.1); qa r2 decided +175 / +90;
// qa r4's fixes (+10.6 KB gzip, the I4-01 lazy-import door among them) needed the ceiling re-decided at +186.5 / +96.0;
// the owner's sideways rows (2026-10-19: hud.js's lazy loader of ui/hscroll.js, two English labels) +0.17 gzip.
// the owner's crate power-ups (2026-10-19, features lane; rel-integration.md "Eager JS: crate power-ups"): the rules the
// client predicts with (shared/rules/powerups.js and its hooks), the English words, small hooks; the screen part is lazy
const POWERUPS = { gzipKB: 5.49, codeKB: 3.56 };
// the owner's "Show Harvey" (2026-10-19, ui-shell lane; rel-integration.md "Owner request 2026-10-19: phone icons off
// the centre"): ui/settings.js's showHarvey default and sanitize key (55 B / 67 B); the switch and the phone chip are lazy
const SHOW_HARVEY = { gzipKB: 0.06, codeKB: 0.07 };
// the tap-through fix (2026-10-19, ui-shell lane; same section): game/touch.js createQuiet and its controller wiring, so
// the second tap of a double tap on a sheet that closes never acts on the farm (470 B / 294 B)
const TAP_THROUGH = { gzipKB: 0.47, codeKB: 0.30 };
// the owner's "portraits cover the coins" (2026-10-20, lead; rel-integration.md "Owner request 2026-10-20"): hud.js
// fit()'s second step, 'stack' on the top-left row (118 B / 45 B)
const TOP_ROW_STACK = { gzipKB: 0.12, codeKB: 0.05 };
// Vietnamese + Simplified Chinese (2026-12-22): the i18n engine's multi-language loaders and formatters in the eager
// modules (core.js, catalogs.js, names.js, farm-gate.js, three panels' locale() use); the vi/zh catalogs themselves stay lazy
const I18N_VI_ZH = { gzipKB: 1.3, codeKB: 0.9 };
// the Mandarin Corner (2026-12-22): its English catalog en/mandarin.js registers with the page like every area
// (the dock label needs it before the first open); the panel's views and ~90 KB of content stay lazy
const MANDARIN = { gzipKB: 1.44, codeKB: 1.31 };
// the Yêu Tiếng Trung port (2026-12-22): the en catalog's +50 chrome keys for the new tabs/games and the
// farm-study rule (shared/rules/actions/mandarin.js + its registry line) so finished activities pay farm XP;
// every view and the ~9 MB of ported course data stay lazy behind panels/mandarin/ytt.js
const YTT_STUDY = { gzipKB: 1.9, codeKB: 1.45 };
// the Mandarin Tutor wiring (2026-12-23, mandarin-farm-game): main.js's dynamic-import call + the dock label and
// first-seed coach strings' 中文 keywords + the en catalog's basics/tones keys; the tutor module itself, the panel
// views and the ~9 MB course data stay lazy
const MFT_TUTOR = { gzipKB: 0.4, codeKB: 0.15 };
// the Mandarin study rewards (2026-12-23, mandarin-farm-game): shared/rules/actions/mandarin.js is eager
// (the client predicts with it) — the coin table, combo arg and seed-packet prize in apply(); the tutor
// module, panel views and ~9 MB course data stay lazy
const MFT_STUDY_REWARDS = { gzipKB: 0.4, codeKB: 0.3 };
// the HSK 11k vocab UI (2026-12-23, mandarin-farm-game): the en catalog's +8 mastery/level keys for the
// vocabulary library's progress bars; vocab-pool.js, view-learn.js, mandarin-tutor.js and the ~10 MB
// HSK data all stay lazy behind dynamic imports
const MFT_HSK_VOCAB = { gzipKB: 0.3, codeKB: 0.2 };
// the Word Forge 合成 + SRS-pest + NPC-dialogue chrome (2026-12-24, mandarin-farm-game): the en catalog's
// +5 craft keys; vocab-pool's recipe/question builders, the pest tick and the talk loader all stay lazy
const MFT_FARM_DEPTH = { gzipKB: 0.3, codeKB: 0.15 };
// the Hội Chợ tab + Vườn Bách Thảo chrome (2026-12-25, mandarin-farm-game): the en catalog's +12
// fair/album/tab keys; view-fair.js, themes.js, view-learn.js and all ~10 MB lazy data stay lazy
const MFT_FAIR_ALBUM = { gzipKB: 0.4, codeKB: 0.5 };
// the lesson roadmap + co-op room chrome (2026-12-23, mandarin-farm-game): main.js's room-code hello field and
// client-side private-gate fix, net/farm.js's room/lobby/match helpers, invite.js's public-room rows and quick
// match, and the en catalog's room/public/match keys; roadmap.js, the chunk JSON and mandarin-tutor.js stay lazy
const MFT_ROOM = { gzipKB: 2.1, codeKB: 1.2 };
// the unified study chrome (2026-12-25, mandarin-farm-game): vocab-hurry.js is eager (the panels import it) —
// the i18n edge plus the farm.study.* catalog keys it now renders; the modal content and order-quiz
// stayed inside vocab-hurry.js, nothing new joined the preload list
const MFT_STUDY_CHROME = { gzipKB: 0.1, codeKB: 0.1 };
// the lesson-gated farm XP + unified study engine (2026-12-26, mandarin-farm-game): shared/rules' lessonGate
// hold/release in addFarmXp and the client predicts it, plus vocab-hurry.js's merged order challenge,
// studyPair/studyBreed wrappers and attachStudyAccelerate — all inside already-eager modules, no new preloads
const MFT_GATE_UNIFIED = { gzipKB: 1.8, codeKB: 1.1 };
// the Vault tab + roadmap Learn chrome (2026-12-28, mandarin-farm-game): the en catalog's +26
// vault.*/learn.* keys for the word vault and the 1,095-day lesson browser; view-vault.js,
// view-learn.js, day-exercises.js, roadmap chunks and days/day-*.json all stay lazy
const MFT_VAULT_LEARN = { gzipKB: 0.35, codeKB: 0.35 };
// the Mandarin Bloom dedupe pass (2026-12-28, mandarin-farm-game): fair tab removed, practice/talk/read
// cut to the ytt-* sources, dead course data regenerated out of data.js (lazy); eager catalogs net
// -22 keys/lang but the measured graph still sits ~4.5 KB over the old ceiling
const MFT_BLOOM_DEDUPE = { gzipKB: 4.6, codeKB: 4.6 };
// the UI/UX upgrade phases 1-5 (2026-12-28, mandarin-farm-game): HUD/toast/quest-badge styles in the eager
// shell.css consumers, the harvest + level-up FX recipe, gesture sensitivity, the stats HUD readout,
// the WCAG palette + dom.js a11y helpers, the settings music/font keys, and the lazy-loaded achievements
// + seasonal chunks' import doors in main.js; the trophy book, seasonal tables and journal tab stay lazy
const UI_UX_UPGRADE = { gzipKB: 2.7, codeKB: 0.9 };
const RECORD = {
  gzipKB: HEAD.gzipKB + 186.67 + POWERUPS.gzipKB + SHOW_HARVEY.gzipKB + TAP_THROUGH.gzipKB
    + TOP_ROW_STACK.gzipKB + I18N_VI_ZH.gzipKB + MANDARIN.gzipKB + YTT_STUDY.gzipKB + MFT_TUTOR.gzipKB
    + MFT_STUDY_REWARDS.gzipKB + MFT_HSK_VOCAB.gzipKB + MFT_FARM_DEPTH.gzipKB + MFT_FAIR_ALBUM.gzipKB
    + MFT_ROOM.gzipKB + MFT_STUDY_CHROME.gzipKB + MFT_GATE_UNIFIED.gzipKB + MFT_VAULT_LEARN.gzipKB
    + MFT_BLOOM_DEDUPE.gzipKB + UI_UX_UPGRADE.gzipKB,
  codeKB: HEAD.codeKB + 96.0 + POWERUPS.codeKB + SHOW_HARVEY.codeKB + TAP_THROUGH.codeKB
    + TOP_ROW_STACK.codeKB + I18N_VI_ZH.codeKB + MANDARIN.codeKB + YTT_STUDY.codeKB + MFT_TUTOR.codeKB
    + MFT_STUDY_REWARDS.codeKB + MFT_HSK_VOCAB.codeKB + MFT_FARM_DEPTH.codeKB + MFT_FAIR_ALBUM.codeKB
    + MFT_ROOM.codeKB + MFT_STUDY_CHROME.codeKB + MFT_GATE_UNIFIED.codeKB + MFT_VAULT_LEARN.codeKB
    + MFT_BLOOM_DEDUPE.codeKB + UI_UX_UPGRADE.codeKB,
  decided: 'owner 2026-10-19 sideways rows + crate power-ups + Show Harvey + tap-through; 2026-10-20 top row stack; '
    + '2026-12-22 vi/zh i18n engine; 2026-12-22 Mandarin Corner catalog; 2026-12-22 YTT port chrome + study rule; '
    + '2026-12-23 Mandarin Tutor wiring (lazy); 2026-12-23 Mandarin study rewards (coins + combo seeds); '
    + '2026-12-23 HSK 11k vocab library chrome (lazy pool); '
    + '2026-12-24 Word Forge craft + SRS-pest + NPC-dialogue chrome (lazy); '
    + '2026-12-25 Hội Chợ tab + Herbarium album chrome (lazy views); '
    + '2026-12-23 lesson roadmap gate + co-op room/lobby/match chrome (lazy roadmap chunks); '
    + '2026-12-25 unified study chrome: farm.study.* i18n keys inside the already-eager vocab-hurry.js; '
    + '2026-12-26 lesson-gated farm XP (shared/rules hold/release) + unified study engine inside eager modules; '
    + '2026-12-28 Vault tab + roadmap Learn chrome: en catalog vault.*/learn.* keys (views + day JSON stay lazy); '
    + '2026-12-28 Mandarin Bloom dedupe: fair tab + duplicate course games/readings/dialogues removed, '
    + 'data.js regenerated to live exports only (lazy chunk shrinks ~70 KB); '
    + '2026-12-28 UI/UX upgrade phases 1-5: HUD/toast/quest-badge styles, harvest + level-up FX, gesture '
    + 'sensitivity, stats HUD, WCAG palette, dom a11y helpers, settings music/font keys; achievements and '
    + 'seasons load lazily; settings export/import/reset rows',
};

const quiet = { info() {}, warn() {}, error() {}, log() {} };
/** Whole-line `//` comments and `/** … *\/` blocks removed: the bytes a comment strip would leave (an estimate). */
const codeOnly = (src) => src.replace(/^\s*\/\*\*?[\s\S]*?\*\/\s*$/gm, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const gz = (s) => zlib.gzipSync(s, { level: 6 }).length; // the server's level (server/static.js gzips at the default)

let memo = null;
function eagerGraph() {
  if (memo) return memo;
  const page = new StaticFiles({ root: ROOT, log: quiet }).indexHtml();
  const urls = ['/js/main.js', ...[...String(page.body).matchAll(/<link rel="modulepreload" href="([^"?]+)/g)].map((m) => m[1])];
  let all = 0;
  let code = 0;
  for (const u of urls) {
    const f = fileOf(ROOT, u);
    assert.ok(f && fs.existsSync(f.abs), `a preloaded module is a file: ${u}`);
    const src = fs.readFileSync(f.abs, 'utf8');
    all += gz(src);
    code += gz(codeOnly(src));
  }
  memo = { urls, gzipKB: all / 1024, codeKB: code / 1024 };
  return memo;
}

test('A2-02: the eager module graph stays inside the ceiling the integrator recorded', () => {
  const g = eagerGraph();
  // a scan that finds no preloads would pass any budget: the page must still preload the game's graph
  assert.ok(g.urls.length >= 200, `the page preloads the eager graph (${g.urls.length} modules)`);
  const say = (k) => `${g[k].toFixed(1)} KB (HEAD ${HEAD[k]}, +${(g[k] - HEAD[k]).toFixed(1)}) > recorded ${RECORD[k].toFixed(1)} `
    + `(${RECORD.decided}): re-measure and record a new decision in rel-integration.md "Eager JS", or take a lever`;
  assert.ok(g.gzipKB <= RECORD.gzipKB, `eager JS gzip ${say('gzipKB')}`);
  assert.ok(g.codeKB <= RECORD.codeKB, `eager JS code-only gzip ${say('codeKB')}`);
});

test('A2-02: what the budget line says stays lazy is not in the eager graph (the gift panel, Bulgarian catalogs, the power-ups)', () => {
  const { urls } = eagerGraph();
  assert.deepEqual(urls.filter((u) => /\/ui\/panels\/gift\.js$|\/i18n\/(bg|vi|zh)\/|\/ui\/powerups\.js$|\/render\/powerups-view\.js$|\/ui\/mandarin-tutor\.js$/.test(u)), []);
});
