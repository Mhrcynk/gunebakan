/** Dört yan uygulamanın ortak ayar ekranı: Günebakan'daki Row ve Card ile aynı ölçüler. Metinler uygulamanın kendisindedir */
import { iki } from './dil.js';
import { simge } from './simge.js';

const STIL = `
.im { flex: none; width: 40px; height: 40px; display: grid; place-items: center; }
.serit > .im + span { flex: 1; min-width: 0; }
.ayarBas { font-size: 38px; line-height: 45px; letter-spacing: -.02em; margin: 0 0 12px; }
.yuvarlak.ayarGeri { width: 48px; height: 48px; margin: 0 0 0 -19px; }
.ayarKart { background: var(--g-kutu); border-radius: 24px; padding: 18px 20px; margin-bottom: 8px; }
.ayarKart > b { display: block; font-size: 18px; line-height: 24px; }
.ayarKart > p { color: var(--mute); margin-top: 3px; }
.ayarKart .dugme { margin-top: 14px; min-height: 54px; }
.ayarKart .kucuk { margin-top: 12px; }
.ayarKart .kisi { margin-bottom: 0; }
/* Satırlar kutusuz, ince çizgiyle ayrılır (Günebakan'daki Row) */
.ayarSatir { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 66px; padding: 10px 0; text-align: left; border: 0; border-bottom: 1px solid var(--g-line); color: var(--ink); text-decoration: none; }
.ayarSatir:not(:has(+ .ayarSatir)) { border-bottom: 0; }
.ayarSatir > span { flex: 1; min-width: 0; }
.ayarSatir b { display: block; font-size: 18px; line-height: 24px; font-weight: 500; }
.ayarSatir > span > span { display: block; font-size: 15px; line-height: 20px; color: var(--mute); }
.ayarSatir .kisaAd { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ayarSatir > .ik { flex: none; margin-right: -7px; color: var(--mute); }
.anahtar2 { flex: none; width: 58px; height: 34px; border-radius: 17px; background: var(--g-template); position: relative; transition: background-color .2s; }
.anahtar2 u { display: block; position: absolute; left: 4px; top: 4px; width: 26px; height: 26px; border-radius: 50%; background: var(--g-mute); transition: transform .2s, background-color .2s; }
[aria-checked=true] > .anahtar2 { background: var(--g-bas); }
[aria-checked=true] > .anahtar2 u { transform: translateX(24px); background: var(--g-onBas); }
/* Hesaptaki kayıt beklenirken (kapi.js) */
.bekleLogo { width: 92px; height: 92px; }
.bekleLogo svg { display: block; width: 100%; height: 100%; }
.bekleYazi { margin-top: 14px; color: var(--g-mute); opacity: 0; animation: bekleYazi .3s .9s forwards; }
@keyframes bekleYazi { to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .bekleYazi { opacity: 1; } }
[data-bekle] .sola { margin-top: 10px; max-width: 320px; }
`;
/** Ortak biçim sayfaya bir kez konur */
export const stilKoy = () => {
  if (document.getElementById('ayar-stil')) return;
  const s = document.createElement('style');
  s.id = 'ayar-stil';
  s.textContent = STIL;
  document.head.append(s);
};
const dugum = (tag, sinif, html) => {
  const e = document.createElement(tag);
  if (sinif) e.className = sinif;
  if (html) e.innerHTML = html;
  return e;
};
/** Satırın başındaki simge */
export const im = (ad) => {
  stilKoy();
  const i = dugum('i', 'im', simge(ad, 30));
  i.setAttribute('aria-hidden', 'true');
  return i;
};
/** Ayar satırı. on: dokununca. acik verilirse anahtardır, href verilirse bağlantı. kisa: açıklama kullanıcının yazdığı addır, sığmazsa üç noktayla kesilir ki satırlar aynı boyda kalsın */
export const ayarSatiri = ({ ad, baslik, not, on, acik, href, kisa }) => {
  stilKoy();
  const e = dugum(href ? 'a' : 'button', 'ayarSatir');
  if (href) e.href = href;
  else e.type = 'button';
  const yazi = document.createElement('span');
  const b = document.createElement('b');
  b.textContent = baslik;
  yazi.append(b);
  if (not) {
    const n = dugum('span', kisa && 'kisaAd');
    n.textContent = not;
    yazi.append(n);
  }
  e.append(im(ad), yazi);
  if (acik === undefined) e.insertAdjacentHTML('beforeend', simge('ileri', 24, 2.5));
  else {
    e.setAttribute('role', 'switch');
    e.setAttribute('aria-checked', String(acik));
    e.append(dugum('i', 'anahtar2', '<u></u>'));
  }
  if (on) e.addEventListener('click', () => {
    if (acik === undefined) return on();
    const yeni = e.getAttribute('aria-checked') !== 'true';
    e.setAttribute('aria-checked', String(yeni));
    on(yeni);
  });
  return e;
};
/** Ekranın başı: geri oku ve büyük başlık */
export const ayarBasi = (geri, yazi = iki('Ayarlar', 'Settings')) => {
  stilKoy();
  const g = dugum('button', 'yuvarlak ayarGeri', simge('geri', 26, 2.6));
  g.type = 'button';
  g.setAttribute('aria-label', iki('Geri', 'Back'));
  g.addEventListener('click', geri);
  const h = dugum('h1', 'ayarBas');
  h.textContent = yazi;
  return [g, h];
};
/** Üstteki renkli hesap kartı */
export const ayarKarti = (...cocuk) => {
  stilKoy();
  const k = dugum('div', 'ayarKart');
  k.append(...cocuk.flat().filter(Boolean));
  return k;
};
