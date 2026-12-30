/**
 * Yan uygulamaların hizmet çalışanı: public/<uygulama>/sw.js bunun kopyasıdır (npm run build:dock).
 * Saklanan sayfa hemen açılır, yenisi arkada alınır ve ortak/surum.js sayfayı uygun anda tazeler. İnternet beklenmez, internetsiz de çalışır.
 */
const AD = 'ingilizce';
const CACHE = `${AD}-3`;
const KOK = `/gunebakan/${AD}/`;
/** Bulut katmanı ve yazı tipleri dört uygulamada ortaktır, bir kez iner */
const ORTAK = '/gunebakan/ortak/';
const ORTAK_CACHE = 'ortak-1';
const depo = (url) => caches.open(url.pathname.startsWith(ORTAK) ? ORTAK_CACHE : CACHE);
const al = async (adres, ayar) => {
  const url = new URL(adres, self.location.origin);
  const r = await fetch(url.href, ayar);
  if (!r.ok) throw new Error(`${r.status} ${url.pathname}`);
  return [url, r];
};
/** Sayfayı ve istediği dosyaları alır. Sayfa en son saklanır: yeni sayfa eski dosyalarla karışmaz. Saklanandan farklıysa true */
const tazele = async () => {
  // GitHub sayfayı 10 dakika saklatır, sorulmazsa eskisi gelir
  const [, sayfa] = await al(KOK, { cache: 'no-cache' });
  const html = await sayfa.clone().text();
  const eski = await (await caches.open(CACHE)).match(KOK);
  if (eski && (await eski.clone().text()) === html) return false;
  const adresler = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|woff2|png|json|svg)(?:\?v=\d+)?)"/g)].map((m) => new URL(m[1], self.location.origin + KOK)).filter((u) => u.origin === self.location.origin && (u.pathname.startsWith(KOK) || u.pathname.startsWith(ORTAK)));
  const gelen = await Promise.all(adresler.map((u) => al(u.href)));
  for (const [url, r] of gelen) {
    const d = await depo(url);
    await d.put(url.href, r);
    // Aynı dosyanın eski sürümü yer kaplamasın
    for (const k of await d.keys()) {
      const e = new URL(k.url);
      if (e.pathname === url.pathname && e.search !== url.search) await d.delete(k);
    }
  }
  await (await caches.open(CACHE)).put(KOK, sayfa);
  return !!eski;
};
/** Açık sayfaya yeni sürümün geldiğini söyler (ortak/surum.js dinler) */
const tazeleVeSoyle = async () => {
  if (!(await tazele())) return;
  for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).pathname.startsWith(KOK)) c.postMessage({ yeniSurum: KOK });
};
self.addEventListener('message', (e) => e.data === 'surum-bak' && e.waitUntil(tazeleVeSoyle().catch(() => {})));
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(tazele().catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([caches.delete(`${AD}-1`), caches.delete(`${AD}-2`), self.clients.claim()])));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !(url.pathname.startsWith(KOK) || url.pathname.startsWith(ORTAK))) return;
  const sayfa = e.request.mode === 'navigate';
  const anahtar = sayfa ? KOK : url.href;
  // Sürümlü dosya ve ses değişmez, saklanan varken internete hiç sorulmaz
  const sabit = !sayfa && (/\?v=\d+$/.test(url.search) || url.pathname.endsWith('.mp3'));
  e.respondWith(
    (async () => {
      const d = await depo(url);
      const saklanan = await d.match(anahtar);
      if (saklanan && sabit) return saklanan;
      if (saklanan) {
        e.waitUntil((sayfa ? tazeleVeSoyle() : fetch(e.request).then((r) => r.ok && d.put(anahtar, r))).catch(() => {}));
        return saklanan;
      }
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(d.put(anahtar, r.clone()));
      return r;
    })(),
  );
});
