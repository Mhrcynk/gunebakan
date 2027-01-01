/**
 * Yeni sürüm gecikmeden görünsün. Hizmet çalışanı saklanan sayfayı hemen verir, yenisini arkada alır ve haber verir.
 * Biri açılınca ötekilerin yenisi de alınır: Günebakan'dan geçilen yan uygulama eski hâliyle açılmaz.
 * Haber gelince sayfa ana ekrandayken, birkaç saniye dokunulmayınca tazelenir. Bir işin ortası bölünmez.
 */
const SAKIN = 3000;
const BAKIS = 1000;
const UZAK = 120e3;
const HEPSI = ['/gunebakan/', '/gunebakan/gecer/', '/gunebakan/ingilizce/', '/gunebakan/kitap/', '/gunebakan/spor/'];
/**
 * yol: hizmet çalışanının yeri, '/gunebakan/gecer/' gibi. rahat: şu an tazelenirse bir şey kaybolmaz mı
 * @param {string} yol
 * @param {() => boolean} rahat
 */
export const surumIzle = (yol, rahat) => {
  const sw = typeof navigator !== 'undefined' && navigator.serviceWorker;
  if (!sw) return;
  let yeni = false;
  let dokundu = 0;
  let bakildi = Date.now();
  let gitti = bakildi;
  let saat;
  const tazele = () => {
    if (!yeni || document.hidden || Date.now() - dokundu < SAKIN || !rahat()) return;
    try {
      // Yayın sırasında iki sürüm gidip gelirse sayfa durmadan tazelenmesin
      if (Date.now() - Number(sessionStorage.getItem('surum') || 0) < 60e3) return;
      sessionStorage.setItem('surum', String(Date.now()));
    } catch (e) {
      return;
    }
    clearInterval(saat);
    location.reload();
  };
  const sor = (yollar) =>
    yollar.forEach((y) => {
      // Hiç açılmamış uygulamanın kaydı yoktur, o ilk açılışta zaten yenisiyle gelir
      sw.getRegistration(y).then((k) => k && k.active && k.scope.endsWith(y) && k.active.postMessage('surum-bak')).catch(() => {});
    });
  sw.addEventListener('message', (e) => {
    if (!e.data || e.data.yeniSurum !== yol || yeni) return;
    yeni = true;
    // Şu an uygun değilse ana ekrana dönüp durmasını bekler
    saat = setInterval(tazele, BAKIS);
    tazele();
  });
  for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => (dokundu = Date.now()), { capture: true, passive: true });
  setTimeout(() => sor(HEPSI.filter((y) => y !== yol)), 1500);
  // iPhone ana ekrandaki uygulamayı kapatmadan bekletir: dönünce hepsi yeniden sorulur
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return void (gitti = Date.now());
    // Kısa gidiş Google girişi ya da paylaşma olabilir, bölünmez
    if (Date.now() - gitti < UZAK) return void (dokundu = Date.now());
    dokundu = 0;
    if (yeni) return tazele();
    if (Date.now() - bakildi < 60e3) return;
    bakildi = Date.now();
    sor(HEPSI);
  });
};
