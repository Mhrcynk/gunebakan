/** Dört yan uygulamanın ortak ayar ekranı: Günebakan'daki Row ve Card ile aynı ölçüler. Metinler uygulamanın kendisindedir */
import { KOPYALANDI, PAYLAS, PAYLAS_NOT, PAYLASILAMADI } from './paylas.js';
import { simge } from './simge.js';

const STIL = `
.im { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: var(--pale); color: var(--ink); }
.serit > .im { background: #fff; }
.serit > .im + span { flex: 1; min-width: 0; }
.ayarBas { font-size: 37px; line-height: 45px; margin: 0 0 14px; }
.ayarGeri { margin: -8px 0 0 -12px; }
.ayarKart { background: var(--pale); border-radius: 20px; padding: 18px 20px; margin-bottom: 8px; }
.ayarKart > b { display: block; font-size: 17.5px; line-height: 24px; }
.ayarKart .dugme { margin-top: 14px; min-height: 54px; }
.ayarKart .kucuk { margin-top: 12px; background: #fff; }
.ayarKart .kisi { margin-bottom: 0; }
.ayarSatir { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 66px; padding: 10px 0; text-align: left; border-bottom: 1px solid #e4dfd3; color: var(--ink); text-decoration: none; }
.ayarSatir > span { flex: 1; min-width: 0; }
.ayarSatir b { display: block; font-size: 16px; line-height: 23px; }
.ayarSatir > span > span { display: block; font-size: 14px; line-height: 20px; color: var(--mute); }
.ayarSatir > .ik { flex: none; }
.anahtar2 { flex: none; width: 56px; height: 32px; border-radius: 16px; border: 2px solid var(--ink); background: #fff; position: relative; transition: background-color .2s; }
.anahtar2 u { display: block; position: absolute; left: 4px; top: 4px; width: 20px; height: 20px; border-radius: 50%; background: var(--ink); transition: transform .2s; }
[aria-checked=true] > .anahtar2 { background: var(--tint); }
[aria-checked=true] > .anahtar2 u { transform: translateX(24px); }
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
  const i = dugum('i', 'im', simge(ad, 24));
  i.setAttribute('aria-hidden', 'true');
  return i;
};
/** Ayar satırı. on: dokununca. acik verilirse anahtardır, href verilirse bağlantı */
export const ayarSatiri = ({ ad, baslik, not, on, acik, href }) => {
  stilKoy();
  const e = dugum(href ? 'a' : 'button', 'ayarSatir');
  if (href) e.href = href;
  else e.type = 'button';
  const yazi = document.createElement('span');
  const b = document.createElement('b');
  b.textContent = baslik;
  yazi.append(b);
  if (not) {
    const n = document.createElement('span');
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
/** Zincir Günebakan'da yürütülür, arkadaş da oradan çağrılır */
export const arkadasSatiri = () => ayarSatiri({ ad: 'kisiEkle', baslik: 'Arkadaş ekle', not: 'Günebakan’da birlikte yürütün', href: '../friends' });
/** Telefonun paylaşma penceresi, yoksa bağlantı kopyalanır */
export const paylasSatiri = (id) => {
  const { yazi, adres } = PAYLAS[id];
  const e = ayarSatiri({
    ad: 'paylas',
    baslik: 'Uygulamayı paylaş',
    not: PAYLAS_NOT,
    on: async () => {
      if (typeof navigator.share === 'function' && /iPhone|iPad|Android/.test(navigator.userAgent)) return navigator.share({ text: yazi, url: adres }).catch(() => {});
      let oldu = false;
      try {
        await navigator.clipboard.writeText(adres);
        oldu = true;
      } catch (err) {
        // Tarayıcı kopyalamaya izin vermedi
      }
      not.textContent = oldu ? KOPYALANDI : PAYLASILAMADI;
    },
  });
  const not = e.querySelector('span > span');
  not.setAttribute('aria-live', 'polite');
  return e;
};
/** Ekranın başı: geri oku ve büyük başlık */
export const ayarBasi = (geri, yazi = 'Ayarlar') => {
  stilKoy();
  const g = dugum('button', 'yuvarlak ayarGeri', simge('geri', 26, 2.6));
  g.type = 'button';
  g.setAttribute('aria-label', 'Geri');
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
