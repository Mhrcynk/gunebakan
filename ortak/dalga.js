/**
 * "Canım çekti" dalgası: Sigarayı Bırak'ın ve Günebakan'daki bırakma zincirlerinin ortak hesabı ve çizgisi.
 * Bir dalga bir istektir. Haftalar yan yana gelince her hafta bir tepe olur, boyu o hafta gelen istek kadar.
 * Testi dalga.test.ts içinde.
 */
import { cogul, iki } from './dil.js';

/** Bir turun süresi, saniye */
export const DALGA = 180;
/** Yarıda kalan dalga bu kadar süre içinde açılırsa kaldığı yerden sürer */
export const DALGA_BEKLER = 15 * 60e3;
/** Tek dalganın çizimi 390 birim ende, 250 birim boydadır */
export const DALGA_EN = 390;
export const DALGA_BOY = 250;
/** x'teki yükseklik. h: tepenin boyu */
export const dalgaTepe = (x, h) => DALGA_BOY - 46 - h * Math.exp(-(((x - 165) / 72) ** 2));
/** Noktanın x'i. p: 0 ile 1 arası */
export const dalgaNokta = (p) => 16 + Math.max(0, Math.min(1, p)) * (DALGA_EN - 44);
/** Her yeni dalga bir öncekinden alçaktır. n: kaçıncı tur */
export const dalgaBoyu = (n) => Math.max(80, 170 - n * 20);
export const dalgaEgrisi = (a, b, h) => {
  const p = [];
  for (let x = a; x < b; x += 3) p.push(`${x} ${dalgaTepe(x, h).toFixed(1)}`);
  p.push(`${b} ${dalgaTepe(b, h).toFixed(1)}`);
  return p.join('L');
};

const GUN = 864e5;
const oku = (g) => Date.parse(`${g}T00:00:00Z`);
const yaz = (t) => new Date(t).toISOString().slice(0, 10);
const pazartesi = (t) => t - ((new Date(t).getUTCDay() + 6) % 7) * GUN;
/** Gün gün istek sayısından haftalar: ilk haftadan bugüne, en çok son sekizi. Bir haftadan kısaysa çizilecek bir şey yoktur, tek hafta döner */
export const dalgaHaftalari = (gunler, ilk, bugun, enCok = 8) => {
  const son = pazartesi(oku(bugun));
  const h = {};
  for (const g in gunler) {
    const p = yaz(pazartesi(oku(g)));
    h[p] = (h[p] || 0) + gunler[g];
  }
  const l = [];
  for (let t = pazartesi(oku(ilk)); t <= son; t += 7 * GUN) l.push({ hafta: yaz(t), n: h[yaz(t)] || 0 });
  return l.slice(-enCok);
};
/**
 * Dalgalar seyrekleşiyor mu? Yalnızca biten haftalara bakar: son ikisi ilk ikisinden en az üçte bir az olmalı.
 * surdu: son iki haftada uygulama kullanıldı mı. Kullanılmadıysa azalan istek değil kayıttır, bir şey söylenmez
 */
export const seyreldi = (haftalar, surdu) => {
  const b = haftalar.slice(0, -1).map((x) => x.n);
  if (!surdu || b.length < 4) return false;
  const [once, sonra] = [b[0] + b[1], b[b.length - 1] + b[b.length - 2]];
  return once >= 6 && sonra <= once * (2 / 3);
};
/** "5 hafta önce 14 kez geldi, geçen hafta 5." Azalmadıysa boş: sayılar çizimde zaten durur, yazı moral bozmaz. Hiç kaydı olmayan hafta için de susar, belki açılmamıştır */
export const dalgaSozu = (haftalar) => {
  const b = haftalar.slice(0, -1);
  const [ilk, son] = [b[0], b[b.length - 1]];
  return b.length < 2 || !son.n || son.n >= ilk.n ? '' : iki(`${b.length} hafta önce ${ilk.n} kez geldi, geçen hafta\u00a0${son.n}.`, `${b.length} weeks ago it came ${cogul(ilk.n, 'time')}, last week\u00a0${son.n}.`);
};
/** Haftaların yan yana tepeleri: yol, taranacak çizgiler ve zemin */
export const dalgaDizisi = (sayilar, gen, yuk, ust = 8) => {
  const adim = gen / sayilar.length;
  const cok = Math.max(1, ...sayilar);
  const y = (x) => yuk - 3 - Math.min(1.05, sayilar.reduce((t, n, i) => t + (n / cok) * Math.exp(-(((x - (i + 0.5) * adim) / (adim * 0.3)) ** 2)), 0)) * (yuk - 3 - ust);
  const nokta = [];
  for (let x = 0; x < gen; x += 2) nokta.push(`${x} ${y(x).toFixed(1)}`);
  nokta.push(`${gen} ${y(gen).toFixed(1)}`);
  let tara = '';
  for (let x = 4; x < gen; x += 9) if (yuk - y(x) > 9) tara += `M${x} ${yuk - 3}L${x} ${(y(x) + 3).toFixed(1)}`;
  return { cizgi: `M${nokta.join('L')}`, alan: `M0 ${yuk}L${nokta.join('L')}L${gen} ${yuk}Z`, tara, orta: (i) => (i + 0.5) * adim };
};
