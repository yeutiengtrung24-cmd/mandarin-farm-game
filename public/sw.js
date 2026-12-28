// Mandarin Bloom service worker — tối thiểu cho PWA installability.
// Chiến lược: network-first cho MỌI thứ (game cần realtime, cấm cache state);
// chỉ cache các asset tĩnh GET thành công để mở lại nhanh khi offline nhẹ.
// Không đụng: /api/*, /f/* html điều hướng game (luôn network), WebSocket (không qua SW fetch).
const CACHE = 'mb-shell-v1';
const NEVER = [/^\/api\//, /\/api\//, /\.webmanifest$/];
const CACHEABLE = [/\.(webp|png|jpg|svg|woff2?|css|js|wasm)$/i];

self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((r) => r.test(url.pathname))) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && CACHEABLE.some((r) => r.test(url.pathname))) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req);
      return hit ?? Response.error();
    }
  })());
});
