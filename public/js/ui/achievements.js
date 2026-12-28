// Achievement system for Harvest Hollow
// Tracks player accomplishments across farming, trading, social, and Mandarin learning
import { CROPS } from '../../../shared/content/crops.js';

const LS_KEY = 'hh-achievements-v1';

/** The target a def's `requirement` resolves to ('all' = every crop kind for cropKinds). */
function requirementOf(def) {
  return def.requirement === 'all' ? CROPS.length : def.requirement;
}

// Achievement definitions. `stat` names the farm.stats / progress counter syncAchievements() reads
// (shared/rules/progress.js bumpStat keys); `requirement` is the target value of that counter.
export const ACHIEVEMENTS = Object.freeze({
  // Farming — farm.stats: cropsHarvested, harvest.<crop>, ordersFilled, levelFromXp(players[].xp)
  farm_first_harvest: { name: 'First Harvest', desc: 'Harvest your first crop', icon: '🌱', category: 'farming', reward: 50, stat: 'cropsHarvested', requirement: 1 },
  farm_10_harvests: { name: 'Green Thumb', desc: 'Harvest 10 crops', icon: '🌿', category: 'farming', reward: 100, stat: 'cropsHarvested', requirement: 10 },
  farm_100_harvests: { name: 'Harvest Master', desc: 'Harvest 100 crops', icon: '🌾', category: 'farming', reward: 200, stat: 'cropsHarvested', requirement: 100 },
  farm_level_10: { name: 'Rising Farmer', desc: 'Reach farm level 10', icon: '⭐', category: 'farming', reward: 150, stat: 'farmLevel', requirement: 10 },
  farm_level_25: { name: 'Veteran Farmer', desc: 'Reach farm level 25', icon: '🌟', category: 'farming', reward: 300, stat: 'farmLevel', requirement: 25 },
  farm_all_crops: { name: 'Crop Collector', desc: 'Harvest every crop type', icon: '📦', category: 'farming', reward: 250, stat: 'cropKinds', requirement: 'all' },
  farm_orders_10: { name: 'On Time', desc: "Fill 10 of Mabel's orders", icon: '💯', category: 'farming', reward: 200, stat: 'ordersFilled', requirement: 10 },

  // Trading — farm.stats: coins.earned, coins.spent, sum of sold.<item>
  trade_first_sale: { name: 'First Sale', desc: 'Sell your first item', icon: '💵', category: 'trading', reward: 50, stat: 'itemsSold', requirement: 1 },
  trade_1000_gold: { name: 'Gold Digger', desc: 'Earn 1,000 gold', icon: '🪙', category: 'trading', reward: 100, stat: 'coins.earned', requirement: 1000 },
  trade_10000_gold: { name: 'Gold Rush', desc: 'Earn 10,000 gold', icon: '💎', category: 'trading', reward: 200, stat: 'coins.earned', requirement: 10000 },
  trade_50_sales: { name: 'Merchant', desc: 'Sell 50 items', icon: '🏪', category: 'trading', reward: 150, stat: 'itemsSold', requirement: 50 },
  trade_big_spender: { name: 'Big Spender', desc: 'Spend 5,000 coins', icon: '👑', category: 'trading', reward: 300, stat: 'coins.spent', requirement: 5000 },

  // Social — farm.stats: highFives, duets, thanksSent, goldenHours, giftsOpened
  social_first_friend: { name: 'First High-five', desc: 'Give a high five', icon: '✋', category: 'social', reward: 50, stat: 'highFives', requirement: 1 },
  social_10_duets: { name: 'Frequent Collaborators', desc: 'Cook 10 duets together', icon: '👥', category: 'social', reward: 150, stat: 'duets', requirement: 10 },
  social_10_thanks: { name: 'Grateful', desc: 'Send 10 Thanks notes', icon: '💌', category: 'social', reward: 75, stat: 'thanksSent', requirement: 10 },
  social_5_golden: { name: 'Golden Hour', desc: 'Spend 5 Golden Hours together', icon: '⏳', category: 'social', reward: 100, stat: 'goldenHours', requirement: 5 },
  social_5_gifts: { name: 'Gift Giver', desc: 'Open 5 gifts', icon: '🎁', category: 'social', reward: 75, stat: 'giftsOpened', requirement: 5 },

  // Mandarin Learning — synced from panels/mandarin/store.js progress
  mandarin_first_word: { name: 'First Word', desc: 'Save your first word', icon: '📝', category: 'mandarin', reward: 50, stat: 'wordsLearned', requirement: 1 },
  mandarin_100_words: { name: 'Word Collector', desc: 'Save 100 words', icon: '📖', category: 'mandarin', reward: 150, stat: 'wordsLearned', requirement: 100 },
  mandarin_500_words: { name: 'Vocabulary Master', desc: 'Save 500 words', icon: '🎓', category: 'mandarin', reward: 300, stat: 'wordsLearned', requirement: 500 },
  mandarin_lesson_10: { name: 'Student', desc: 'Reach Mandarin lesson 10', icon: '🎯', category: 'mandarin', reward: 100, stat: 'lessonsDone', requirement: 10 },
  mandarin_lesson_50: { name: 'Scholar', desc: 'Reach Mandarin lesson 50', icon: '🏆', category: 'mandarin', reward: 200, stat: 'lessonsDone', requirement: 50 },
  mandarin_perfect_quiz: { name: 'Quiz Master', desc: 'Score 100% on a quiz', icon: '⭐', category: 'mandarin', reward: 150, stat: 'quizPerfect', requirement: 1 },
  mandarin_streak_7: { name: 'Week Warrior', desc: '7-day learning streak', icon: '🔥', category: 'mandarin', reward: 200, stat: 'streak', requirement: 7 },
});

// Categories for filtering
export const CATEGORIES = Object.freeze({
  farming: { name: 'Farming', icon: '🌾' },
  trading: { name: 'Trading', icon: '💰' },
  social: { name: 'Social', icon: '🤝' },
  mandarin: { name: 'Mandarin', icon: '📚' },
});

function loadAll() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') ?? {}; }
  catch { return {}; }
}

function saveAll(d) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch { /* private window */ }
}

/** Check if achievement is unlocked */
export function isUnlocked(pid, achievementId) {
  const all = loadAll();
  const player = all[pid] ?? {};
  return player[achievementId]?.unlocked ?? false;
}

/** Get progress (0-100) for achievement */
export function getProgress(pid, achievementId) {
  const all = loadAll();
  const player = all[pid] ?? {};
  const ach = player[achievementId];
  
  if (ach?.unlocked) return 100;
  
  const def = ACHIEVEMENTS[achievementId];
  const req = def?.requirement != null ? requirementOf(def) : null;
  if (req == null) return ach?.progress ? Math.min(100, ach.progress) : 0;

  const progress = ach?.progress ?? 0;
  return Math.min(100, Math.round((progress / req) * 100));
}

/** Unlock achievement */
export function unlock(pid, achievementId, progress = null) {
  const all = loadAll();
  const player = all[pid] ?? {};
  
  if (player[achievementId]?.unlocked) return { success: false, achievement: ACHIEVEMENTS[achievementId] };
  
  const def = ACHIEVEMENTS[achievementId];
  if (!def) return { success: false, achievement: null };
  
  // Check requirement
  const req = def.requirement != null ? requirementOf(def) : null;
  if (req !== null && progress !== null && progress < req) {
    player[achievementId] = { unlocked: false, progress };
    all[pid] = player;
    saveAll(all);
    return { success: false, achievement: def, progress };
  }
  
  // Unlock it
  player[achievementId] = { unlocked: true, unlockedAt: Date.now() };
  all[pid] = player;
  saveAll(all);
  
  return { success: true, achievement: def };
}

/** Update progress for achievement */
export function updateProgress(pid, achievementId, progress) {
  const all = loadAll();
  const player = all[pid] ?? {};
  const ach = player[achievementId];
  
  if (ach?.unlocked) return { success: false };
  
  const def = ACHIEVEMENTS[achievementId];
  const req = def?.requirement != null ? requirementOf(def) : null;
  if (req === null) return { success: false };

  player[achievementId] = { unlocked: false, progress: Math.min(progress, req) };
  all[pid] = player;
  saveAll(all);

  // Auto-unlock if requirement met
  if (progress >= req) {
    return unlock(pid, achievementId, progress);
  }
  
  return { success: true, progress };
}

/** Get all achievements for player */
export function getPlayerAchievements(pid) {
  const all = loadAll();
  const player = all[pid] ?? {};
  
  const unlocked = [];
  const locked = [];
  
  for (const [id, def] of Object.entries(ACHIEVEMENTS)) {
    const ach = player[id];
    if (ach?.unlocked) {
      unlocked.push({ id, ...def, unlockedAt: ach.unlockedAt });
    } else {
      locked.push({ id, ...def, progress: ach?.progress ?? 0, percent: getProgress(pid, id) });
    }
  }
  
  return { unlocked, locked };
}

/** Get achievements by category */
export function getAchievementsByCategory(pid, category) {
  const all = getPlayerAchievements(pid);
  const filter = (ach) => ach.category === category;
  
  return {
    unlocked: all.unlocked.filter(filter),
    locked: all.locked.filter(filter),
  };
}

/** Get achievement stats */
export function getStats(pid) {
  const all = getPlayerAchievements(pid);
  const total = Object.keys(ACHIEVEMENTS).length;
  const unlocked = all.unlocked.length;
  
  const byCategory = {};
  for (const cat of Object.keys(CATEGORIES)) {
    const catAch = getAchievementsByCategory(pid, cat);
    byCategory[cat] = {
      unlocked: catAch.unlocked.length,
      total: catAch.unlocked.length + catAch.locked.length,
      percent: Math.round((catAch.unlocked.length / (catAch.unlocked.length + catAch.locked.length)) * 100),
    };
  }
  
  return {
    total,
    unlocked,
    percent: Math.round((unlocked / total) * 100),
    byCategory,
  };
}

/** Reset all achievements (for testing) */
export function resetAll(pid) {
  const all = loadAll();
  delete all[pid];
  saveAll(all);
}
