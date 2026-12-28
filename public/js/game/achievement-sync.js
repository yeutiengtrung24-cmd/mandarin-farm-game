// Achievement sync (Phase 5.2): reads the farm's persistent counters (farm.stats, players[].xp —
// shared/rules/progress.js bumpStat keys) and pushes progress into ui/achievements.js. Mandarin-side
// achievements are synced by panels/mandarin/store.js award() instead. Runs on store 'change',
// throttled; an unlock fires onUnlock so the shell can toast it.
import { ACHIEVEMENTS, updateProgress, isUnlocked } from '../ui/achievements.js';
import { levelFromXp } from '../../../shared/content/index.js';
import { CROPS } from '../../../shared/content/crops.js';

/** The stat value one achievement reads from the live farm state (null = skip this round). */
function statValue(stat, state, pid) {
  const stats = state?.farm?.stats ?? {};
  switch (stat) {
    case 'farmLevel': {
      const xp = state?.players?.[pid]?.xp ?? 0;
      return levelFromXp(xp);
    }
    case 'cropKinds':
      return Object.keys(stats).filter((k) => k.startsWith('harvest.')).length;
    case 'itemsSold':
      return Object.keys(stats).reduce((n, k) => (k.startsWith('sold.') ? n + (stats[k] ?? 0) : n), 0);
    default:
      return stats[stat] ?? 0;
  }
}

/** One sync pass: farming / trading / social achievements only (mandarin has its own sync). */
export function syncAchievements(state, pid, { onUnlock } = {}) {
  if (!state || !pid) return { unlocked: [] };
  const unlocked = [];
  for (const [id, def] of Object.entries(ACHIEVEMENTS)) {
    if (def.category === 'mandarin' || def.stat == null) continue;
    const value = statValue(def.stat, state, pid);
    if (value == null) continue;
    const before = isUnlocked(pid, id);
    updateProgress(pid, id, value);
    if (!before && isUnlocked(pid, id)) unlocked.push(id);
  }
  if (unlocked.length && onUnlock) {
    try { onUnlock(unlocked); } catch { /* a toast failure never breaks the sync */ }
  }
  return { unlocked };
}

/** Subscribe to farm changes; returns a stop function. Throttled to 2 syncs/second. */
export function startAchievementSync(store, { onUnlock, intervalMs = 2000 } = {}) {
  if (!store || typeof store.on !== 'function') return () => {};
  let last = 0;
  let timer = 0;
  const run = () => {
    last = performance.now();
    try { syncAchievements(store.state, store.pid, { onUnlock }); }
    catch (err) { console.error('achievement sync failed', err); }
  };
  const off = store.on('change', () => {
    const wait = intervalMs - (performance.now() - last);
    if (wait <= 0) { if (timer) { clearTimeout(timer); timer = 0; } run(); }
    else if (!timer) timer = setTimeout(() => { timer = 0; run(); }, wait);
  });
  run();
  return () => { off?.(); if (timer) clearTimeout(timer); };
}
