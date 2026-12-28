// Sayfa önce internetten istenir ki güncellemeler hemen gelsin. Adında parmak izi olan dosyalar değişmez, saklanandan verilir.
const CACHE = 'zincir-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith('/zincir/')) return;
  const page = e.request.mode === 'navigate';
  const key = page ? '/zincir/' : e.request;
  const load = async () => {
    const cache = await caches.open(CACHE);
    const fixed = /\/(_expo|assets)\//.test(url.pathname);
    const saved = await cache.match(key);
    if (fixed && saved) return saved;
    try {
      const fresh = await fetch(e.request);
      // GitHub Pages iç adreslerde 404 durumuyla aynı sayfayı verir, onu ana sayfa yerine saklama
      if (fresh.ok) cache.put(key, fresh.clone());
      return fresh;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  };
  e.respondWith(load());
});
