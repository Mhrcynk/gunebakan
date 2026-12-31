/**
 * Görünüm ve yazı boyu. Sayfanın başında, hiçbir şey çizilmeden çalışır ki beyaz parlamasın: public/ortak/gorunum.js (npm run build:dock).
 * Sayfanın dilini de burada söyler (dil.js): ekran okuyucu metni doğru dilde okur, tarayıcı çeviri önermez.
 * Seçim bu cihazda durur ('gorunum/v1'), dört uygulama aynı kaydı okur. Seçilmediyse cihazın ayarına uyar.
 */
import { dil } from './dil.js';
import { ACIK, BUYUK, KOYU } from './renk.js';

export const YER = 'gorunum/v1';
/** Bozuk ya da eksik kayıt varsayılana döner */
export const coz = (ham) => {
  let v = null;
  try {
    v = JSON.parse(ham);
  } catch (e) {
    // Varsayılan geçerli
  }
  return { g: v && ['acik', 'koyu'].includes(v.g) ? v.g : 'cihaz', y: v && v.y === 'buyuk' ? 'buyuk' : 'normal' };
};
const satir = (r) => Object.entries(r).map(([k, v]) => `--g-${k}:${v}`).join(';');
export const stil = () => `:root{color-scheme:only light;${satir(ACIK)};--g-y1:1;--g-y2:1}:root[data-gorunum=koyu]{color-scheme:dark;${satir(KOYU)}}:root[data-yazi=buyuk]{--g-y1:${BUYUK.yazi};--g-y2:${BUYUK.baslik}}`;

if (typeof document !== 'undefined' && typeof matchMedia === 'function') {
  const cihaz = matchMedia('(prefers-color-scheme: dark)');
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
    const koyu = secim.g === 'koyu' || (secim.g === 'cihaz' && cihaz.matches);
    const yeni = { ...secim, koyu };
    if (an && an.g === yeni.g && an.y === yeni.y && an.koyu === koyu) return;
    an = yeni;
    const kok = document.documentElement;
    kok.dataset.gorunum = koyu ? 'koyu' : 'acik';
    kok.dataset.yazi = secim.y;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = (koyu ? KOYU : ACIK)[m.dataset.zemin || 'white'];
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
  cihaz.addEventListener('change', uygula);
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
