// Saklanan sayfa hemen açılır, yenisi arkada alınır, ortak/surum.js sayfayı uygun anda tazeler. İnternet beklenmez.
const CACHE = 'zincir-4';
const KOK = '/zincir/';
// Yan uygulamalar aynı adresin altında durur ama kendi dosyalarıyla çalışır, buradan geçmez
const mine = (path) => path.startsWith(KOK) && !['/zincir/ingilizce/', '/zincir/gecer/', '/zincir/kitap/', '/zincir/izle/', '/zincir/giris/', '/zincir/gizlilik/', '/zincir/davet/'].some((p) => path.startsWith(p));
/** Yeni sürüm çıktıysa bütün dosyaları alınır, sayfa en son saklanır: yarım sürüm hiç açılmaz. Saklanandan farklıysa true */
const tazele = async () => {
  const cache = await caches.open(CACHE);
  const [sayfa, eski] = await Promise.all([fetch(KOK, { cache: 'no-cache' }), cache.match(KOK)]);
  if (!sayfa.ok) return false;
  const html = await sayfa.clone().text();
  if (eski && (await eski.clone().text()) === html) return false;
  // Listeyi araclar/dosyalar.mjs yazar
  const liste = await fetch(`${KOK}dosyalar.json`, { cache: 'no-cache' });
  if (!liste.ok) return false;
  const dosyalar = await liste.json();
  // Sayfa ile liste ayrı sürümlerdense beklenir, sonraki açılışta yeniden denenir
  if ([...html.matchAll(/src="([^"]+)"/g)].some((m) => !dosyalar.includes(m[1]))) return false;
  await Promise.all(
    dosyalar.map(async (d) => {
      if (await cache.match(d)) return;
      const r = await fetch(d);
      if (!r.ok) throw new Error(d);
      await cache.put(d, r);
    }),
  );
  await cache.put(KOK, sayfa);
  for (const k of await cache.keys()) {
    const p = new URL(k.url).pathname;
    if (/\/(_expo|assets)\//.test(p) && !dosyalar.includes(p)) await cache.delete(k);
  }
  return !!eski;
};
const sayfalar = async () => (await self.clients.matchAll({ type: 'window' })).filter((c) => mine(new URL(c.url).pathname));
/** Açık sayfaya yeni sürümün geldiğini söyler (ortak/surum.js dinler) */
const tazeleVeSoyle = async () => {
  if (await tazele()) for (const c of await sayfalar()) c.postMessage({ yeniSurum: KOK });
};
self.addEventListener('message', (e) => e.data === 'surum-bak' && e.waitUntil(tazeleVeSoyle().catch(() => {})));
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(tazele().catch(() => {}));
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim();
      // Yeni sürüm alınamadıysa eskisi durur, internetsiz de açılır
      if (!(await (await caches.open(CACHE)).match(KOK))) return;
      const silinen = await Promise.all(['zincir-1', 'zincir-2', 'zincir-3'].map((a) => caches.delete(a)));
      // Bu habere kadarki sayfalar haberi dinlemiyordu: ana ekranda ya da tanıtımda duran bir kez tazelenir. Beklenmez, yoksa geçiş kilitlenir
      if (silinen[2]) for (const c of await sayfalar()) if (new URL(c.url).pathname === KOK) c.navigate(c.url).catch(() => {});
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !mine(url.pathname)) return;
  const page = e.request.mode === 'navigate';
  const key = page ? KOK : e.request;
  // Adında parmak izi ya da sürümü olan dosya değişmez
  const fixed = /\/(_expo|assets)\//.test(url.pathname) || /\?v=\d+$/.test(url.search);
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(key);
      if (saved && fixed) return saved;
      if (saved) {
        e.waitUntil((page ? tazeleVeSoyle() : fetch(e.request).then((r) => r.ok && cache.put(key, r))).catch(() => {}));
        return saved;
      }
      const fresh = await fetch(e.request);
      // Sayfayı yalnızca tazele saklar ki dosyalarıyla birlikte gelsin
      if (fresh.ok && !page) e.waitUntil(cache.put(key, fresh.clone()));
      return fresh;
    })(),
  );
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
