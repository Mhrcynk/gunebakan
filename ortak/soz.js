/**
 * Defterden gelen (31 Aralık 2026): halka kapanınca arada bir kişinin kendi eski sözü çıkar. Uygulama kendi sözünü yazmaz, geleceğini de söylemez.
 * Kaynaklar: haftanın cümlesi (Haftan'da yazılan cumleler, eskiden zincirdeki lines), Kitap Oku'da altını çizdiği yer (yan.kitap.sozler), İngilizce Öğren'de o cihazda duran ilk kaydı.
 * Kayıt tutulmaz: hangi haftada çıkacağı ve hangisinin çıktığı zincirden ve haftadan bulunur, böylece dört uygulamada aynıdır. Testi soz.test.ts.
 */
import { aralik, iki } from './dil.js';

const GUN = 864e5;
const gunu = (g) => Date.parse(`${g}T00:00:00Z`);
const iso = (g) => new Date(g).toISOString().slice(0, 10);
/** Yaklaşık beş kapanışta bir */
export const SEYREK = 5;
/** Bundan yeni söz "eski" sayılmaz */
const EN_YENI = 28 * GUN;
/** Ekranda birkaç satırı geçen alıntı çıkmaz */
export const SOZ_BOY = 160;
/** Çıkmış söz bu kadar hafta yeniden çıkmaz */
const UNUTMA = 52;

/** Yazıdan hep aynı sayı */
const karma = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};
/** Bu zincirin bu haftası sürprizli mi */
export const cikarMi = (zincir, hafta) => karma(`${zincir}/${hafta}`) % SEYREK === 0;

/**
 * Bütün eski sözler. zincirler: Günebakan'ın zincirleri, yan: yan uygulamaların özetleri
 * Bırakma zincirine yazılan söz özeldir, yalnızca o zincirin kendi halkası kapanınca çıkar
 * @param {{ id?: string, quit?: boolean, lines?: Record<string, string> }[]} zincirler
 * @param {Record<string, any> | null} [yan]
 * @param {string} [kapanan] halkası kapanan zincir
 * @param {Record<string, string>} [cumleler] Haftan'da yazılanlar
 * @returns {{ g: string, m: string, tur: 'hafta' | 'alinti' | 'ses', ad?: string }[]}
 */
export const sozListesi = (zincirler, yan, kapanan, cumleler) => [
  ...[...zincirler, { lines: cumleler }].filter((c) => !c.quit || c.id === kapanan).flatMap((c) => Object.entries(c.lines || {}).filter(([, m]) => typeof m === 'string' && m.trim()).map(([g, m]) => ({ g, m: m.trim(), tur: /** @type {const} */ ('hafta') }))),
  ...Object.values(yan || {}).flatMap((o) => (o && Array.isArray(o.sozler) ? o.sozler : [])).filter((s) => s && typeof s.m === 'string' && s.m && typeof s.g === 'string').map((s) => ({ g: s.g, m: s.m, ad: s.ad || '', tur: /** @type {const} */ ('alinti') })),
];
/**
 * Halkası bu hafta kapanan zincirde çıkacak söz. Sıra bu haftada değilse ya da dört haftadan eski, daha çıkmamış söz yoksa null
 * @template {{ g: string, m: string }} T
 * @param {{ zincir: string, hafta: string, liste: T[] }} o
 * @returns {T | null}
 */
export const eskiSoz = ({ zincir, hafta, liste }) => {
  if (!cikarMi(zincir, hafta)) return null;
  const son = gunu(hafta);
  const sirali = [...liste].sort((a, b) => (a.g !== b.g ? (a.g < b.g ? -1 : 1) : a.m < b.m ? -1 : 1));
  const cikan = new Set();
  let soz = null;
  // Eski haftalarda hangisi çıktıysa o atlanır
  for (let h = son - UNUTMA * 7 * GUN; h <= son; h += 7 * GUN) {
    if (!cikarMi(zincir, iso(h))) continue;
    const olur = sirali.filter((s) => gunu(s.g) <= h - EN_YENI && !cikan.has(s.m));
    soz = olur.length ? olur[karma(`${iso(h)}/${zincir}/soz`) % olur.length] : null;
    if (soz) cikan.add(soz.m);
  }
  return soz;
};
/** Sözün üstünde yazan: nereden geldiği */
export const sozYeri = (s) =>
  s.tur === 'alinti' ? iki(`Altını çizmiştin${s.ad ? `: ${s.ad}` : ''}`, `You underlined this${s.ad ? `: ${s.ad}` : ''}`)
  : iki(`${aralik(gunu(s.g), gunu(s.g) + 6 * GUN)} haftasında yazmıştın`, `You wrote this the week of ${aralik(gunu(s.g), gunu(s.g) + 6 * GUN)}`);
