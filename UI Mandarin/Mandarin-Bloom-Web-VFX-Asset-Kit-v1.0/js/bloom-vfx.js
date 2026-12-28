/**
 * Mandarin Bloom Web VFX — zero-dependency ES module.
 * Works in Vite / React / Vue / Next / plain <script type="module">.
 */

const PALETTES = {
  sparkle: ['#F2C35D', '#FFD98A', '#F17863', '#FFFFFF', '#A9D4EF'],
  star: ['#F2C35D', '#FFE08A', '#F6B58E', '#FFFFFF'],
  petal: ['#F2A6B6', '#F7BEC9', '#F17863', '#FFD8D2'],
  heart: ['#F17863', '#F2A6B6', '#FF9B86', '#FF7A1A'],
  leaf: ['#8EAD72', '#A9C68E', '#5C8C68', '#D6E3B8'],
  confetti: ['#FF7A1A', '#7C6CF0', '#F2C35D', '#57B8A5', '#F2A6B6'],
  coin: ['#F2C35D', '#FFD98A', '#E7B66A'],
};

const DEFAULT_COUNTS = {
  sparkle: 14,
  star: 12,
  petal: 12,
  heart: 8,
  leaf: 10,
  confetti: 22,
  coin: 8,
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.mbReducedMotion === 'true') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resolveHost(host) {
  if (!host) return null;
  const el =
    typeof host === 'string' ? document.querySelector(host) : host;
  if (!el || !(el instanceof HTMLElement)) return null;
  if (getComputedStyle(el).position === 'static') {
    el.classList.add('mb-vfx-host');
  }
  return el;
}

/**
 * Spawn a burst of particles inside a host element.
 * @param {HTMLElement|string} host
 * @param {'sparkle'|'star'|'petal'|'heart'|'leaf'|'confetti'|'coin'} type
 * @param {{count?:number, spread?:number, duration?:number, size?:number, colors?:string[]}} options
 * @returns {() => void} cleanup function
 */
export function burst(host, type = 'sparkle', options = {}) {
  const el = resolveHost(host);
  if (!el || prefersReducedMotion()) return () => {};

  const colors = options.colors ?? PALETTES[type] ?? PALETTES.sparkle;
  const count = options.count ?? DEFAULT_COUNTS[type] ?? 12;
  const spread = options.spread ?? 96;
  const duration = options.duration ?? 900;
  const baseSize = options.size ?? 12;

  const layer = document.createElement('span');
  layer.className = 'mb-burst-layer';
  layer.setAttribute('aria-hidden', 'true');

  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomBetween(-0.35, 0.35);
    const distance = randomBetween(spread * 0.45, spread);
    const p = document.createElement('span');
    p.className = `mb-particle mb-particle--${type}`;
    p.style.setProperty('--mb-x', `${Math.cos(angle) * distance}px`);
    p.style.setProperty('--mb-y', `${Math.sin(angle) * distance - 10}px`);
    p.style.setProperty('--mb-r', `${randomBetween(-220, 220)}deg`);
    p.style.setProperty('--mb-scale', String(randomBetween(0.7, 1.2)));
    p.style.setProperty('--mb-size', `${randomBetween(baseSize * 0.7, baseSize * 1.35)}px`);
    p.style.setProperty('--mb-color', pick(colors));
    p.style.setProperty('--mb-dur', `${Math.round(duration * randomBetween(0.8, 1.15))}ms`);
    p.style.setProperty('--mb-delay', `${Math.round(randomBetween(0, 90))}ms`);
    layer.appendChild(p);
    particles.push(p);
  }

  el.appendChild(layer);
  const timer = window.setTimeout(() => layer.remove(), duration + 260);

  return () => {
    window.clearTimeout(timer);
    layer.remove();
  };
}

/**
 * Start a continuous ambient effect inside a host element.
 * @param {HTMLElement|string} host
 * @param {'petal'|'snow'|'leaf'|'star'|'firefly'|'heart'} type
 * @param {{count?:number, interval?:number, duration?:number, size?:number, drift?:number, opacity?:number, colors?:string[]}} options
 * @returns {() => void} stop function
 */
export function ambient(host, type = 'petal', options = {}) {
  const el = resolveHost(host);
  if (!el || prefersReducedMotion()) return () => {};

  const colors =
    options.colors ??
    (type === 'snow'
      ? ['#FFFFFF', '#F3F8FF', '#DDEBFA']
      : type === 'star'
        ? PALETTES.star
        : type === 'firefly'
          ? ['#FFE28A', '#F2C35D', '#FFF2B8']
          : PALETTES[type] ?? PALETTES.petal);
  const count = options.count ?? 18;
  const interval = options.interval ?? 480;
  const duration = options.duration ?? 8200;
  const baseSize = options.size ?? 11;
  const drift = options.drift ?? 70;
  const opacity = options.opacity ?? 0.9;

  const layer = document.createElement('span');
  layer.className = 'mb-ambient-layer';
  layer.setAttribute('aria-hidden', 'true');
  el.appendChild(layer);

  let stopped = false;
  let spawnTimer = null;

  const spawnOne = () => {
    if (stopped) return;
    const p = document.createElement('span');
    p.className = `mb-ambient mb-ambient--${type}`;
    p.style.setProperty('--mb-left', `${randomBetween(2, 98)}%`);
    p.style.setProperty('--mb-size', `${randomBetween(baseSize * 0.65, baseSize * 1.5)}px`);
    p.style.setProperty('--mb-color', pick(colors));
    p.style.setProperty('--mb-drift', `${randomBetween(-drift, drift)}px`);
    p.style.setProperty('--mb-r', `${randomBetween(120, 420)}deg`);
    p.style.setProperty('--mb-opacity', String(opacity));
    const d = Math.round(duration * randomBetween(0.75, 1.25));
    p.style.setProperty('--mb-dur', `${d}ms`);
    layer.appendChild(p);
    window.setTimeout(() => p.remove(), d + 200);
  };

  for (let i = 0; i < Math.min(count, 6); i += 1) {
    window.setTimeout(spawnOne, i * 220);
  }

  if (count > 6) {
    spawnTimer = window.setInterval(spawnOne, interval);
    window.setTimeout(() => {
      if (spawnTimer) {
        window.clearInterval(spawnTimer);
        spawnTimer = null;
      }
    }, count * interval + duration);
  }

  return () => {
    stopped = true;
    if (spawnTimer) window.clearInterval(spawnTimer);
    layer.remove();
  };
}

/**
 * Show a floating text pop (e.g. "+20 XP", "Chính xác!").
 */
export function popText(host, text, options = {}) {
  const el = resolveHost(host);
  if (!el || !text) return () => {};
  const duration = options.duration ?? 950;
  const node = document.createElement('span');
  node.className = 'mb-xp-pop';
  node.textContent = text;
  node.style.setProperty('--mb-dur', `${duration}ms`);
  if (options.fontSize) node.style.setProperty('--mb-font-size', `${options.fontSize}px`);
  if (options.color) {
    node.style.backgroundColor = options.color;
  }
  el.appendChild(node);
  const timer = window.setTimeout(() => node.remove(), duration + 100);
  return () => {
    window.clearTimeout(timer);
    node.remove();
  };
}

/**
 * Play a short feedback animation on an element (correct / wrong).
 */
export function feedback(el, kind = 'correct') {
  const node = typeof el === 'string' ? document.querySelector(el) : el;
  if (!node || !(node instanceof HTMLElement)) return;
  const cls = kind === 'wrong' ? 'mb-feedback-wrong' : 'mb-feedback-correct';
  node.classList.remove('mb-feedback-correct', 'mb-feedback-wrong');
  // force reflow so the animation can replay
  void node.offsetWidth;
  node.classList.add(cls);
  window.setTimeout(() => node.classList.remove(cls), 720);
}

/**
 * Attach a burst to click events; returns a cleanup function.
 */
export function attachBurstOnClick(el, type = 'sparkle', options = {}) {
  const node = typeof el === 'string' ? document.querySelector(el) : el;
  if (!node || !(node instanceof HTMLElement)) return () => {};
  const handler = (event) => {
    const rect = node.getBoundingClientRect();
    const host = document.createElement('span');
    host.style.cssText = `position:fixed;left:${event.clientX - rect.left}px;top:${event.clientY - rect.top}px;width:1px;height:1px;pointer-events:none;z-index:9999;`;
    document.body.appendChild(host);
    burst(host, type, options);
    window.setTimeout(() => host.remove(), (options.duration ?? 900) + 400);
  };
  node.addEventListener('click', handler);
  return () => node.removeEventListener('click', handler);
}

const api = {
  burst,
  ambient,
  popText,
  feedback,
  attachBurstOnClick,
  prefersReducedMotion,
};

if (typeof window !== 'undefined') {
  window.BloomVFX = api;
}

export default api;
