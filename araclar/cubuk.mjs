/**
 * Alttaki çubuğun dört simgesini kalem çizgisiyle çizer, ortak/cubuk.js içine yazar: node araclar/cubuk.mjs
 * Dil uygulamanın halkasıdır: Bugün logo, Yıl ışınları uzayan güneş, Birlikte iç içe iki halka, Ben halkanın içinde kişi.
 */
import { writeFileSync } from 'node:fs';
import { LOGO_CIZGI, LOGO_DAIRE, LOGO_KARE } from '../ortak/logo.js';

const rastgele = (t) => () => ((t = (t * 1664525 + 1013904223) >>> 0) / 4294967296);
const s = (n) => +n.toFixed(2);
const egri = (P) => {
  let d = `M${s(P[0][0])} ${s(P[0][1])}`;
  for (let i = 1; i < P.length - 1; i++) d += `Q${s(P[i][0])} ${s(P[i][1])} ${s((P[i][0] + P[i + 1][0]) / 2)} ${s((P[i][1] + P[i + 1][1]) / 2)}`;
  return `${d}L${s(P.at(-1)[0])} ${s(P.at(-1)[1])}`;
};
/** Yukarıdan saat yönünde a'dan b'ye, hafif titrek yay */
const yay = (x, y, r, a, b, tohum) => {
  const q = rastgele(tohum * 7919);
  const [f1, f2] = [q() * 6.28, q() * 6.28];
  const n = Math.max(6, Math.floor(Math.abs(b - a) / 9));
  return egri(Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    const u = r * (1 + 0.026 * Math.sin(2 * t + f1) + 0.012 * Math.sin(5 * t + f2));
    return [x + u * Math.sin(t), y - u * Math.cos(t)];
  }));
};
const tara = (x, y, r, adim) => {
  let d = '';
  for (let k = -r + adim * 0.8; k < r - 0.3; k += adim) {
    const h = Math.sqrt(Math.max(0, r * r - k * k));
    const [ox, oy] = [x + 0.643 * k, y + 0.766 * k];
    d += `M${s(ox - 0.766 * h)} ${s(oy + 0.643 * h)}L${s(ox + 0.766 * h)} ${s(oy - 0.643 * h)}`;
  }
  return d;
};
const cizgi = (d, renk, kalin) => `<path d="${d}" fill="none" stroke="${renk}" stroke-width="${kalin}" stroke-linecap="round" stroke-linejoin="round"/>`;
const boya = (x, y, r, [acik, koyu], kalin, adim) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${acik}"/>${cizgi(tara(x, y, r - 0.6, adim), koyu, kalin)}`;
const TURUNCU = ['#F8D3A2', '#DD8B3F'];
const YESIL = ['#CFE3C0', '#5E9A52'];
const C = 'RENK';

const logo = (secili) =>
  secili
    ? `<path d="${LOGO_DAIRE}" fill="#F8D3A2"/>${LOGO_CIZGI.map((p) => cizgi(p.d, p.renk, p.kalin)).join('')}`
    : LOGO_CIZGI.slice(1).map((p) => cizgi(p.d, C, Math.round(p.kalin * 0.86))).join('');
// Zincir gibi geçer: üstte soldaki halka öndedir, altta sağdaki. Arkada kalan yerinde açıktır ki her zeminde dursun
const R = 7.6;
const kesis = (Math.asin(4.8 / R) * 180) / Math.PI;
const ACIK = 27;
const SOL = yay(11.2, 16.5, R, 180 - kesis + ACIK, 540 - kesis - ACIK, 3);
const SAG = yay(20.8, 16.5, R, 360 - kesis + ACIK, 720 - kesis - ACIK, 5);
const birlikte = (secili) => (secili ? boya(11.2, 16.5, 6.8, TURUNCU, 1.3, 2.6) + boya(20.8, 16.5, 6.8, YESIL, 1.3, 2.6) : '') + cizgi(SOL + SAG, C, 2.8);
// Yılın güneşi: geçen haftaların ışını uzun, gelecekler kısa
const ISIN = 14;
const isinlar = Array.from({ length: ISIN }, (_, i) => {
  const a = (i / ISIN) * Math.PI * 2;
  const [x, y] = [Math.sin(a), -Math.cos(a)];
  const son = i < 5 ? 14.7 : 12.3;
  return `M${s(16 + x * 10.6)} ${s(16.5 + y * 10.6)}L${s(16 + x * son)} ${s(16.5 + y * son)}`;
}).join('');
const yil = (secili) => (secili ? boya(16, 16.5, 6.2, TURUNCU, 1.3, 2.5) : '') + cizgi(yay(16, 16.5, 6.7, 0, 360, 17), C, 2.7) + cizgi(isinlar, C, 2.3);
const ben = (secili) =>
  (secili ? '<circle cx="16" cy="16.5" r="11" fill="#F8D3A2"/>' : '') +
  cizgi([0, 1, 2, 3].map((i) => yay(16, 16.5, 12.2, i * 90 + 12, i * 90 + 78, 21 + i)).join(''), C, 2.7) +
  `<circle cx="16" cy="13.2" r="3.5" fill="${C}"/><path d="M9.8 22.3C10.5 18.8 13 17.900 16 17.900C19 17.900 21.500 18.800 22.200 22.300C20.500 23.900 18.300 24.700 16 24.700C13.700 24.700 11.500 23.900 9.800 22.300Z" fill="${C}"/>`;

const kare = '0 0 32 32';
const cikti = {
  bugun: { kare: `${LOGO_KARE.x} ${LOGO_KARE.y} ${LOGO_KARE.en} ${LOGO_KARE.boy}`, bos: logo(false), dolu: logo(true) },
  yil: { kare, bos: yil(false), dolu: yil(true) },
  birlikte: { kare, bos: birlikte(false), dolu: birlikte(true) },
  ben: { kare, bos: ben(false), dolu: ben(true) },
};
writeFileSync(new URL('../ortak/cubuk.js', import.meta.url), `/** Alttaki çubuğun simgeleri. Elle değiştirilmez, araclar/cubuk.mjs yazar. RENK: çizginin rengi, bos: seçili değil, dolu: seçili */\nexport const CUBUK = ${JSON.stringify(cikti, null, 2)};\n`);
