/* Devamı Var kaldırıldı: eski hizmet çalışanı saklanan sayfasını siler ve çekilir. Kullanıcının kaydına dokunmaz */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await Promise.all(['izle-1', 'izle-2'].map((ad) => caches.delete(ad)));
      await self.registration.unregister();
      for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).pathname.startsWith('/zincir/izle/')) c.navigate('/zincir/').catch(() => {});
    })(),
  ),
);
