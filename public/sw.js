// Sayfa önce internetten istenir ki güncellemeler hemen gelsin. Adında parmak izi olan dosyalar değişmez, saklanandan verilir.
const CACHE = 'zincir-2';
// Yan uygulamalar aynı adresin altında durur ama kendi dosyalarıyla çalışır, buradan geçmez
const mine = (path) => path.startsWith('/zincir/') && !['/zincir/ingilizce/', '/zincir/gecer/', '/zincir/kitap/', '/zincir/izle/', '/zincir/giris/', '/zincir/gizlilik/', '/zincir/davet/'].some((p) => path.startsWith(p));
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([caches.delete('zincir-1'), self.clients.claim()])));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !mine(url.pathname)) return;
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

// Bildirimler
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data.json();
  } catch (err) {
    // İçerik okunamasa da tarayıcı bir bildirim gösterilmesini bekler
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Günebakan', {
      body: d.body || 'Bugünü işaretledin mi?',
      tag: d.tag,
      icon: '/zincir/icon-192.png?v=3',
      badge: '/zincir/icon-192.png?v=3',
      lang: 'tr',
      data: { url: d.url || '/zincir/', actions: d.actions || [] },
      actions: (d.actions || []).map((a) => ({ action: a.action, title: a.title })),
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  const act = (data.actions || []).find((a) => a.action === e.action);
  const url = new URL((act && act.url) || data.url || '/zincir/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (all) => {
      const open = all.find((c) => mine(new URL(c.url).pathname));
      if (!open) return self.clients.openWindow(url.href);
      await open.focus();
      return open.navigate(url.href);
    }),
  );
});
