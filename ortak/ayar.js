/** Üç yan uygulamanın ortak ayar ekranı: Günebakan'daki Row ve Card ile aynı ölçüler. Metinler uygulamanın kendisindedir */
import { iki } from './dil.js';
import { simge } from './simge.js';

const STIL = `
.im { flex: none; width: 42px; height: 42px; display: grid; place-items: center; }
.serit > .im + span { flex: 1; min-width: 0; }
.ayarBas { font-size: 37px; line-height: 45px; margin: 0 0 12px; }
.yuvarlak.ayarGeri { width: 48px; height: 48px; margin: 0 0 0 -19px; }
.ayarKart { background: var(--pale); border-radius: 20px; padding: 18px 20px; margin-bottom: 8px; }
.ayarKart > b { display: block; font-size: 17.5px; line-height: 24px; }
.ayarKart .dugme { margin-top: 14px; min-height: 54px; }
.ayarKart .kucuk { margin-top: 12px; }
.ayarKart .kisi { margin-bottom: 0; }
.ayarSatir { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 66px; padding: 10px 16px 10px 14px; text-align: left; border: 2px solid var(--g-line); border-top: 0; border-bottom-width: 1px; background: var(--g-kutu); color: var(--ink); text-decoration: none; }
/* Art arda gelen satırlar tek kutudadır (Günebakan'daki Box) */
.ayarSatir:first-child, :not(.ayarSatir) + .ayarSatir { border-top: 2px solid var(--g-line); border-top-left-radius: 26px; border-top-right-radius: 26px; margin-top: 8px; }
.ayarSatir:not(:has(+ .ayarSatir)) { border-bottom-width: 2px; border-bottom-left-radius: 26px; border-bottom-right-radius: 26px; }
.ayarSatir:focus-visible { outline-offset: -5px; }
.ayarSatir > span { flex: 1; min-width: 0; }
.ayarSatir b { display: block; font-size: 16px; line-height: 23px; }
.ayarSatir > span > span { display: block; font-size: 14px; line-height: 20px; color: var(--mute); }
.ayarSatir .kisaAd { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ayarSatir > .ik { flex: none; margin-right: -7px; }
.anahtar2 { flex: none; width: 56px; height: 32px; border-radius: 16px; border: 2px solid var(--ink); background: var(--g-kutu); position: relative; transition: background-color .2s; }
.anahtar2 u { display: block; position: absolute; left: 4px; top: 4px; width: 20px; height: 20px; border-radius: 50%; background: var(--ink); transition: transform .2s; }
.vaatler { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; text-align: left; }
.vaatler li { display: flex; align-items: center; gap: 12px; font-size: 17px; line-height: 23px; }
[data-karsila] .buyukLogo { width: min(44vw, 176px, 24dvh); }
@media (max-height: 620px) { .vaatler { gap: 6px; margin-top: 10px; } .vaatler li { font-size: 15.5px; line-height: 20px; } .vaatler .im { width: 36px; height: 36px; } .vaatler .im svg { width: 32px; height: 32px; } [data-karsila] .buyukLogo { width: 92px; } }
[aria-checked=true] > .anahtar2 u { transform: translateX(24px); background: var(--g-topuz); }
`;
const stilKoy = () => {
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
  const i = dugum('i', 'im', simge(ad, 38));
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
/** Karşılamada uygulamanın yaptığı üç iş: [simge, cümle] */
export const vaatler = (l) => {
  stilKoy();
  const u = dugum('ul', 'vaatler');
  for (const [ad, yazi] of l) {
    const li = document.createElement('li');
    const s = document.createElement('span');
    s.textContent = yazi;
    li.append(im(ad), s);
    u.append(li);
  }
  return u;
};
/** Üstteki renkli hesap kartı */
export const ayarKarti = (...cocuk) => {
  stilKoy();
  const k = dugum('div', 'ayarKart');
  k.append(...cocuk.flat().filter(Boolean));
  return k;
};
