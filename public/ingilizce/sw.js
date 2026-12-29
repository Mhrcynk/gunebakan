// Önce internet, olmazsa saklanan. Uygulama bir kez açıldıktan sonra internetsiz de çalışır.
const CACHE = 'ingilizce-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith('/zincir/ingilizce/')) return;
  const key = e.request.mode === 'navigate' ? '/zincir/ingilizce/' : e.request;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(e.request);
        if (fresh.ok) cache.put(key, fresh.clone());
        return fresh;
      } catch (err) {
        const saved = await cache.match(key);
        if (saved) return saved;
        throw err;
      }
    })(),
  );
});
