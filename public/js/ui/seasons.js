// Seasonal event system for Harvest Hollow
// Manages seasonal themes, particles, and special events

const LS_KEY = 'hh-season-v1';

// Season definitions
export const SEASONS = Object.freeze({
  spring: {
    name: 'Spring',
    icon: '🌸',
    months: [2, 3, 4], // March-May (0-indexed)
    theme: 'cherry',
    colors: { bg: '#FFF0F5', accent: '#FF69B4', particle: '#FFB7C5' },
    particles: { type: 'petal', count: 30, speed: 0.5 },
  },
  summer: {
    name: 'Summer',
    icon: '☀️',
    months: [5, 6, 7], // June-August
    theme: 'beach',
    colors: { bg: '#E0F7FA', accent: '#FF9800', particle: '#FFE082' },
    particles: { type: 'sparkle', count: 20, speed: 0.3 },
  },
  autumn: {
    name: 'Autumn',
    icon: '🍂',
    months: [8, 9, 10], // September-November
    theme: 'harvest',
    colors: { bg: '#FFF3E0', accent: '#FF5722', particle: '#FFCC80' },
    particles: { type: 'leaf', count: 25, speed: 0.4 },
  },
  winter: {
    name: 'Winter',
    icon: '❄️',
    months: [11, 0, 1], // December-February
    theme: 'snow',
    colors: { bg: '#E3F2FD', accent: '#2196F3', particle: '#FFFFFF' },
    particles: { type: 'snowflake', count: 40, speed: 0.2 },
  },
});

// Special events (override season)
export const SPECIAL_EVENTS = Object.freeze({
  valentine: {
    name: "Valentine's Day",
    icon: '💝',
    startMonth: 1, // February
    startDay: 14,
    endMonth: 1,
    endDay: 14,
    theme: 'love',
    colors: { bg: '#FFF0F5', accent: '#FF1744', particle: '#FF4081' },
    particles: { type: 'heart', count: 25, speed: 0.3 },
  },
  easter: {
    name: 'Easter',
    icon: '🐰',
    startMonth: 3, // April (approximate)
    startDay: 1,
    endMonth: 3,
    endDay: 30,
    theme: 'spring',
    colors: { bg: '#F1F8E9', accent: '#8BC34A', particle: '#C5E1A5' },
    particles: { type: 'egg', count: 20, speed: 0.4 },
  },
  halloween: {
    name: 'Halloween',
    icon: '🎃',
    startMonth: 9, // October
    startDay: 1,
    endMonth: 9,
    endDay: 31,
    theme: 'spooky',
    colors: { bg: '#1A1A1A', accent: '#FF6F00', particle: '#FF8A65' },
    particles: { type: 'bat', count: 15, speed: 0.6 },
  },
  christmas: {
    name: 'Christmas',
    icon: '🎄',
    startMonth: 11, // December
    startDay: 1,
    endMonth: 11,
    endDay: 25,
    theme: 'winter',
    colors: { bg: '#E8F5E9', accent: '#D32F2F', particle: '#FFFFFF' },
    particles: { type: 'snowflake', count: 50, speed: 0.2 },
  },
});

function loadSeason() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') ?? {}; }
  catch { return {}; }
}

function saveSeason(d) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch { /* private window */ }
}

/** Get current season based on date */
export function getCurrentSeason(date = new Date()) {
  const month = date.getMonth();
  
  // Check special events first
  for (const [id, event] of Object.entries(SPECIAL_EVENTS)) {
    if (isSpecialEventActive(event, date)) return { type: 'event', id, ...event };
  }
  
  // Regular seasons
  for (const [id, season] of Object.entries(SEASONS)) {
    if (season.months.includes(month)) return { type: 'season', id, ...season };
  }
  
  return { type: 'season', id: 'winter', ...SEASONS.winter };
}

/** Check if special event is active */
function isSpecialEventActive(event, date) {
  const month = date.getMonth();
  const day = date.getDate();
  
  if (month === event.startMonth && day >= event.startDay && day <= event.endDay) return true;
  if (event.endMonth !== event.startMonth && month === event.endMonth && day <= event.endDay) return true;
  
  return false;
}

/** Apply season theme to document */
export function applySeason(season) {
  // Remove all season classes
  document.body.classList.remove(
    'season-spring', 'season-summer', 'season-autumn', 'season-winter',
    'event-valentine', 'event-easter', 'event-halloween', 'event-christmas'
  );
  
  // Add current season/event class
  if (season.type === 'event') {
    document.body.classList.add(`event-${season.id}`);
  } else {
    document.body.classList.add(`season-${season.id}`);
  }
  
  // Set CSS variables
  const root = document.documentElement;
  root.style.setProperty('--season-bg', season.colors.bg);
  root.style.setProperty('--season-accent', season.colors.accent);
  root.style.setProperty('--season-particle', season.colors.particle);
  
  return season;
}

/** Get player's preferred season (can override auto-detection) */
export function getPlayerSeason(pid) {
  const data = loadSeason();
  return data[pid]?.preferred ?? null;
}

/** Set player's preferred season */
export function setPlayerSeason(pid, seasonId) {
  const data = loadSeason();
  data[pid] = { ...data[pid], preferred: seasonId };
  saveSeason(data);
}

/** Get season-specific quests */
export function getSeasonalQuests(season) {
  const quests = {
    spring: [
      { id: 'petal_collector', name: 'Petal Collector', desc: 'Gather 50 cherry blossoms', reward: 200 },
      { id: 'lantern_lighting', name: 'Lantern Lighting', desc: 'Light all farm lanterns', reward: 150 },
      { id: 'spring_cleaning', name: 'Spring Cleaning', desc: 'Clear 10 weeds', reward: 100 },
    ],
    summer: [
      { id: 'sun_seeker', name: 'Sun Seeker', desc: 'Harvest 20 sun-loving crops', reward: 200 },
      { id: 'beach_cleanup', name: 'Beach Cleanup', desc: 'Collect 30 seashells', reward: 150 },
      { id: 'water_sports', name: 'Water Sports', desc: 'Complete 5 fishing activities', reward: 100 },
    ],
    autumn: [
      { id: 'pumpkin_patch', name: 'Pumpkin Patch', desc: 'Grow 10 pumpkins', reward: 200 },
      { id: 'leaf_rake', name: 'Leaf Rake', desc: 'Collect 100 autumn leaves', reward: 150 },
      { id: 'harvest_moon', name: 'Harvest Moon', desc: 'Harvest under full moon', reward: 100 },
    ],
    winter: [
      { id: 'snow_angel', name: 'Snow Angel', desc: 'Build a snowman', reward: 200 },
      { id: 'ice_skating', name: 'Ice Skating', desc: 'Complete 10 ice activities', reward: 150 },
      { id: 'new_year', name: 'New Year', desc: 'Celebrate at midnight', reward: 100 },
    ],
  };
  
  return quests[season.id] ?? quests.winter;
}

/** Get seasonal rewards */
export function getSeasonalRewards(season) {
  const rewards = {
    spring: { frame: 'cherry_blossom', trail: 'petal', decor: 'lantern' },
    summer: { frame: 'beach', trail: 'sun', decor: 'umbrella' },
    autumn: { frame: 'pumpkin', trail: 'leaf', decor: 'scarecrow' },
    winter: { frame: 'snowflake', trail: 'snow', decor: 'tree' },
  };
  
  return rewards[season.id] ?? rewards.winter;
}

/** Floating season particles (petals / sparkles / leaves / snowflakes) over the farm, pointer-transparent. */
function spawnParticles(season) {
  document.getElementById('season-particles')?.remove();
  const conf = season.particles;
  if (!conf || typeof document === 'undefined') return;
  const root = document.createElement('div');
  root.id = 'season-particles';
  root.className = 'season-particles';
  root.setAttribute('aria-hidden', 'true');
  const frag = document.createDocumentFragment();
  for (let i = 0; i < conf.count; i++) {
    const p = document.createElement('span');
    p.className = 'season-particle';
    p.style.left = `${Math.random() * 100}vw`;
    p.style.animationDuration = `${8 + Math.random() * 8}s`;
    p.style.animationDelay = `${-Math.random() * 16}s`;
    p.style.width = p.style.height = `${5 + Math.random() * 7}px`;
    frag.append(p);
  }
  root.append(frag);
  document.body.append(root);
}

/** Initialize seasonal system */
export function initSeasonalSystem(pid, { onSeasonChange } = {}) {
  const preferred = getPlayerSeason(pid);
  const current = preferred ? { type: 'season', id: preferred, ...SEASONS[preferred] } : getCurrentSeason();

  applySeason(current);
  spawnParticles(current);
  
  // Check for season change (once per hour)
  setInterval(() => {
    const newSeason = getCurrentSeason();
    const oldSeason = getCurrentSeason(new Date(Date.now() - 3600000)); // 1 hour ago
    
    if (newSeason.id !== oldSeason.id) {
      applySeason(newSeason);
      spawnParticles(newSeason);
      onSeasonChange?.(newSeason);
    }
  }, 3600000); // Check every hour
  
  return current;
}
