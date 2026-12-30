/**
 * Yeni sürüm ilk açılışta görünsün. Hizmet çalışanı saklanan sayfayı hemen verir, yenisini arkada alır ve haber verir.
 * Haber gelince sayfa yalnızca kimse dokunmadan, ana ekrandayken tazelenir; yoksa uygulamaya bir sonraki dönüşü bekler. Bir işin ortası bölünmez.
 */
const ILK_AN = 8000;
const UZAK = 120e3;
/**
 * yol: hizmet çalışanının yeri, '/gunebakan/gecer/' gibi. rahat: şu an tazelenirse bir şey kaybolmaz mı
 * @param {string} yol
 * @param {() => boolean} rahat
 */
export const surumIzle = (yol, rahat) => {
  const sw = typeof navigator !== 'undefined' && navigator.serviceWorker;
  if (!sw) return;
  let yeni = false;
  let dokundu = false;
  let geldi = Date.now();
  let bakildi = geldi;
  let gitti = geldi;
  const tazele = () => {
    if (!yeni || dokundu || Date.now() - geldi > ILK_AN || document.hidden || !rahat()) return;
    try {
      // Yayın sırasında iki sürüm gidip gelirse sayfa durmadan tazelenmesin
      if (Date.now() - Number(sessionStorage.getItem('surum') || 0) < 60e3) return;
      sessionStorage.setItem('surum', String(Date.now()));
    } catch (e) {
      return;
    }
    location.reload();
  };
  sw.addEventListener('message', (e) => {
    if (!e.data || e.data.yeniSurum !== yol) return;
    yeni = true;
    tazele();
  });
  for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => (dokundu = true), { capture: true, passive: true });
  // iPhone ana ekrandaki uygulamayı kapatmadan bekletir: dönünce yeniden sorulur
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return void (gitti = Date.now());
    // Kısa gidiş Google girişi ya da paylaşma olabilir, bölünmez
    if (Date.now() - gitti < UZAK) return;
    dokundu = false;
    geldi = Date.now();
    if (yeni) return tazele();
    if (geldi - bakildi < 60e3) return;
    bakildi = geldi;
    sw.getRegistration(yol).then((k) => k && k.active && k.active.postMessage('surum-bak')).catch(() => {});
  });
};
