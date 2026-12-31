/**
 * Dönüş halkası (31 Aralık 2026): uzun aradan sonra dönülen haftada kalan günler hedefe yetmiyorsa o haftanın halkası kalan gün kadar parçaya iner.
 * Kazanılacak halkayı verir, halkayı değil: kalan günlerin hepsi yine yapılır. En az iki gün kaldıysa ve aynı zincirde dört haftada en çok bir kez.
 * Zincirde duran alan: donus { pazartesi: parça } (VERI.md). İşaretlenince yazılır, o zamana kadar yalnızca gösterilir (donusle).
 * Hesap burada tek yerdedir: Günebakan (src/lib/chains.ts), bildirim göndericisi ve yan uygulamalar buradan alır. Ekran ve ağ bilmez, testi donus.test.ts.
 * Gün, UTC gece yarısıdır (milisaniye).
 */
import { haftaGunu, isHaftasi, kapali } from './isgunu.js';

const GUN = 864e5;
const HAFTA = 7 * GUN;
const iso = (g) => new Date(g).toISOString().slice(0, 10);
const gunu = (g) => Date.parse(`${g}T00:00:00Z`);
const pazartesisi = (g) => g - ((new Date(g).getUTCDay() + 6) % 7) * GUN;
/** Aynı zincirde iki dönüş halkası arasında en az bu kadar hafta olur, yoksa kısa halka alışkanlığın kendisi olurdu */
export const ARALIK = 4;

/**
 * O hafta istenen gün sayısı: hedef sonradan değiştiyse o haftadaki
 * @param {{ goal: number, past?: Record<string, number> }} c
 * @param {number} pzt
 * @returns {number}
 */
export const istenen = (c, pzt) => {
  let hedef = c.goal;
  let sinir = Infinity;
  for (const g in c.past) {
    const t = gunu(g);
    if (t > pzt && t < sinir) [sinir, hedef] = [t, c.past[g]];
  }
  return hedef;
};
/**
 * Bu günden önceki son işaret, yoksa null
 * @param {{ days?: Record<string, number> }} c
 * @param {number} once
 * @returns {number | null}
 */
export const sonIsaret = (c, once) => {
  let son = null;
  for (const g in c.days) {
    const t = gunu(g);
    if (c.days[g] && t < once && (son === null || t > son)) son = t;
  }
  return son;
};
const bosHafta = (c, pzt) => {
  for (let d = pzt; d < pzt + HAFTA; d += GUN) if (c.days && c.days[iso(d)]) return false;
  return true;
};
/** O haftanın dönüş halkası sayılmadan zincirin kendisi */
const donussuz = (c, pzt) => {
  if (!c.donus || !(iso(pzt) in c.donus)) return c;
  const { [iso(pzt)]: _eski, ...donus } = c.donus;
  const { donus: _hepsi, ...kalan } = c;
  return Object.keys(donus).length ? { ...kalan, donus } : kalan;
};
/**
 * Halkasını her hafta kapatan birinin iki işareti arasındaki en uzun boşluk: bir haftanın ilk günleri, ötekinin son günleri.
 * Haftada 4 ve üstünde 7 gün, haftada 1 günde 13 gün. Bundan uzunu aradır.
 * İş günü zincirinde hafta sonu, tatil ve izin araya girse de ara sayılmaz.
 * @param {any} c
 * @param {number} g
 * @param {number | null} [sayac] hiç işaret yoksa sayılmaya başlanan gün
 * @returns {boolean}
 */
export const araVerdi = (c, g, sayac = null) => {
  const son = sonIsaret(c, g) ?? sayac;
  if (son === null) return false;
  const pzt = pazartesisi(g);
  if (isHaftasi(c, pzt)) {
    const cok = Math.max(5, 11 - 2 * istenen(c, pzt));
    let n = 0;
    for (let d = g; d > son && n <= cok; d -= GUN) if (!kapali(c, d)) n++;
    return n > cok;
  }
  return g - son > Math.max(7, 15 - 2 * Math.min(istenen(c, pzt), haftaGunu(donussuz(c, pzt), pzt))) * GUN;
};
/**
 * O haftada bu günden sonra daha işaretlenebilecek gün. Bu gün işaretliyse sayılmaz
 * @param {any} c
 * @param {number} pzt
 * @param {number} g
 * @returns {number}
 */
export const kalanGun = (c, pzt, g) => {
  const ilk = Math.max(pzt, g, gunu(c.start));
  let n = 0;
  for (let d = ilk; d < pzt + HAFTA; d += GUN) if (!kapali(c, d) && !(d === ilk && c.days && c.days[iso(d)])) n++;
  return n;
};
/**
 * Zincire bu gün dönülürse o haftanın halkası kaç parça olur. 0: dönüş halkası yok, halka olduğu gibi kalır
 * @param {any} c
 * @param {number} g
 * @returns {number}
 */
export const donusParca = (c, g) => {
  const pzt = pazartesisi(g);
  if (c.archived || g < gunu(c.start) || !bosHafta(c, pzt) || kapali(c, g)) return 0;
  if (c.weeks && pzt >= pazartesisi(gunu(c.start)) + c.weeks * HAFTA) return 0;
  const yalin = donussuz(c, pzt);
  const n = kalanGun(yalin, pzt, g);
  if (n < 2 || n >= Math.min(istenen(yalin, pzt), haftaGunu(yalin, pzt)) || !araVerdi(yalin, g)) return 0;
  return Object.keys(yalin.donus || {}).some((k) => gunu(k) < pzt && pzt - gunu(k) < ARALIK * HAFTA) ? 0 : n;
};
/**
 * Zincirin o günkü görünüşü: daha işaretlenmemiş haftada dönüş halkası her gün yeniden hesaplanır. Değişmeyen zincir aynı nesne kalır
 * @template T
 * @param {T} c
 * @param {number} g
 * @returns {T}
 */
export const donusle = (c, g) => {
  const pzt = pazartesisi(g);
  if (!bosHafta(c, pzt)) return c;
  const n = donusParca(c, g);
  if (((/** @type {any} */ (c).donus || {})[iso(pzt)] || 0) === n) return c;
  const yalin = donussuz(c, pzt);
  return n ? { ...yalin, donus: { ...yalin.donus, [iso(pzt)]: n } } : yalin;
};
/**
 * İşaretler zincire işlenince: haftanın ilk işareti uzun aradan sonraysa o haftanın kısa halkası yazılır, haftada hiç işaret kalmadıysa silinir.
 * @template T
 * @param {T} c
 * @param {Record<string, unknown>} gunler gün -> 1 işaretlendi, boş ya da 0 işareti kalktı
 * @param {(g: number) => boolean} [yeter] hangi günün işareti dönüş sayılır
 * @returns {T}
 */
export const isaretle = (c, gunler, yeter = () => true) => {
  let o = /** @type {any} */ (c);
  for (const g of Object.keys(gunler).sort()) {
    const t = gunu(g);
    const pzt = pazartesisi(t);
    if (gunler[g]) {
      if (o.days && o.days[g]) continue;
      const n = yeter(t) ? donusParca(o, t) : 0;
      const yalin = bosHafta(o, pzt) ? donussuz(o, pzt) : o;
      o = { ...yalin, ...(n ? { donus: { ...yalin.donus, [iso(pzt)]: n } } : null), days: { ...o.days, [g]: 1 } };
    } else if (o.days && o.days[g]) {
      const { [g]: _kalkan, ...days } = o.days;
      o = { ...o, days };
      if (bosHafta(o, pzt)) o = donussuz(o, pzt);
    }
  }
  return o;
};
/**
 * Yan uygulama zincire yazarken yanında gidecek değişiklik: pazartesi -> parça, 0 silinir. Değişmediyse null
 * @returns {Record<string, number> | null}
 */
export const donusFarki = (c, gunler) => {
  const once = c.donus || {};
  const sonra = isaretle(c, gunler).donus || {};
  /** @type {Record<string, number>} */
  const o = {};
  for (const k of new Set([...Object.keys(once), ...Object.keys(sonra)])) if (once[k] !== sonra[k]) o[k] = sonra[k] || 0;
  return Object.keys(o).length ? o : null;
};
/**
 * Kayıttan gelen alan: bozuk satır ve içinde işaret olmayan hafta atlanır
 * @param {unknown} v
 * @param {Record<string, unknown>} days
 * @returns {Record<string, number>}
 */
export const donusOku = (v, days) =>
  Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isInteger(n) && n >= 2 && n <= 6 && !bosHafta({ days }, gunu(k))));
