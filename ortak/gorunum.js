/**
 * Renkler ve yazı boyu. Sayfanın başında, hiçbir şey çizilmeden çalışır ki ekran parlamasın: public/ortak/gorunum.js (npm run build:dock).
 * Sayfanın dilini de burada söyler (dil.js): ekran okuyucu metni doğru dilde okur, tarayıcı çeviri önermez.
 * Yazı boyu seçimi bu cihazda durur ('gorunum/v1'), beş uygulama aynı kaydı okur. Şimdilik tek ton vardır, eski "açık" ve "koyu" seçimleri okunmaz.
 */
import { dil } from './dil.js';
import { BUYUK, RENK } from './renk.js';

export const YER = 'gorunum/v1';
/** Bozuk ya da eksik kayıt varsayılana döner */
export const coz = (ham) => {
  let v = null;
  try {
    v = JSON.parse(ham);
  } catch (e) {
    // Varsayılan geçerli
  }
  return { y: v && v.y === 'buyuk' ? 'buyuk' : 'normal' };
};
const satir = (r) => Object.entries(r).map(([k, v]) => `--g-${k}:${v}`).join(';');
export const stil = () => `:root{color-scheme:dark;${satir(RENK)};--g-y1:1;--g-y2:1}:root[data-yazi=buyuk]{--g-y1:${BUYUK.yazi};--g-y2:${BUYUK.baslik}}`;

if (typeof document !== 'undefined' && typeof localStorage !== 'undefined') {
  const oku = () => {
    try {
      return coz(localStorage.getItem(YER));
    } catch (e) {
      return coz(null);
    }
  };
  const dinleyen = new Set();
  /** Kayıt tutulamayan sekmede de seçim o açılışta geçerli olsun */
  let secim = oku();
  let an;
  const uygula = () => {
    if (an && an.y === secim.y) return;
    an = secim;
    document.documentElement.dataset.yazi = secim.y;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = RENK[m.dataset.zemin || 'white'];
    dinleyen.forEach((f) => f());
  };
  const s = document.createElement('style');
  s.id = 'gorunum';
  document.documentElement.lang = dil();
  s.textContent = stil();
  document.head.append(s);
  uygula();
  const tazele = () => {
    secim = oku();
    uygula();
  };
  // Başka sekmede değiştiyse ya da geri tuşuyla dönüldüyse
  window.addEventListener('storage', (e) => e.key === YER && tazele());
  window.addEventListener('pageshow', (e) => e.persisted && tazele());
  window.Gorunum = {
    simdi: () => an,
    dinle: (f) => {
      dinleyen.add(f);
      return () => dinleyen.delete(f);
    },
    sec: (v) => {
      secim = { ...secim, ...v };
      try {
        localStorage.setItem(YER, JSON.stringify(secim));
      } catch (e) {
        // Bu açılışta yine geçerli
      }
      uygula();
    },
  };
}
