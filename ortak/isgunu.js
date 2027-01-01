/**
 * İş günü zinciri: hafta sonu, resmi tatil ve izin günü istenmez. Günebakan, bildirim göndericisi ve yan uygulamalar aynı hesabı buradan alır.
 * Gün, UTC gece yarısıdır (milisaniye). Zincirde duran alanlar VERI.md içinde. Testi isgunu.test.ts.
 */
import { iki } from './dil.js';

const GUN = 864e5;
const iso = (g) => new Date(g).toISOString().slice(0, 10);
const gunu = (g) => Date.parse(`${g}T00:00:00Z`);
/** 0 pazartesi */
const sira = (g) => (new Date(g).getUTCDay() + 6) % 7;

/** Tarihi değişmeyen tatiller (2429 sayılı Kanun), "ay-gün". 28 Ekim öğleye kadar iş günüdür, burada yoktur */
const SABIT = {
  '01-01': () => iki('Yılbaşı', 'New Year’s Day'),
  '04-23': () => iki('Çocuk Bayramı', 'Children’s Day'),
  '05-01': () => iki('Emek Günü', 'Labor Day'),
  '05-19': () => iki('Gençlik Bayramı', 'Youth Day'),
  '07-15': () => iki('Demokrasi Günü', 'Democracy Day'),
  '08-30': () => iki('Zafer Bayramı', 'Victory Day'),
  '10-29': () => iki('Cumhuriyet Bayramı', 'Republic Day'),
};
/**
 * Bayramların ilk günü. Diyanet İşleri Başkanlığı'nın "Resmi Tatil Günleri" listelerinden yıl yıl okundu (31 Aralık 2026).
 * Arifeler yarım gündür, iş günü sayılır. Liste 2035'te biter, yenisi yayımlanınca eklenir
 */
const RAMAZAN = ['2027-03-09', '2028-02-26', '2029-02-14', '2030-02-04', '2031-01-24', '2032-01-14', '2033-01-02', '2033-12-23', '2034-12-12', '2035-12-01'].map(gunu);
const KURBAN = ['2027-05-16', '2028-05-05', '2029-04-24', '2030-04-13', '2031-04-02', '2032-03-22', '2033-03-11', '2034-03-01', '2035-02-18'].map(gunu);
const icinde = (ilkler, n, g) => ilkler.some((b) => g >= b && g < b + n * GUN);
/** Bayram tarihleri bilinen son yıl */
export const SON_YIL = 2035;
/**
 * O gün resmi tatilse adı
 * @param {number} g
 * @returns {string | null}
 */
export const tatil = (g) => (icinde(RAMAZAN, 3, g) ? iki('Ramazan Bayramı', 'Ramadan Feast') : icinde(KURBAN, 4, g) ? iki('Kurban Bayramı', 'Sacrifice Feast') : SABIT[iso(g).slice(5)] ? SABIT[iso(g).slice(5)]() : null);
/**
 * Birkaç gün süren bayram mı
 * @param {number} g
 */
export const bayram = (g) => icinde(RAMAZAN, 3, g) || icinde(KURBAN, 4, g);

/**
 * O hafta yalnızca iş günleri mi isteniyor. is: pazartesi -> 1 | 0, o haftadan beri. Eski haftalar böylece değişmez
 * @param {{ is?: Record<string, number> }} c
 * @param {number} pazartesi
 */
export const isHaftasi = (c, pazartesi) => {
  if (!c.is) return false;
  const p = iso(pazartesi);
  let son = '';
  for (const g in c.is) if (g <= p && g > son) son = g;
  return son !== '' && !!c.is[son];
};
/**
 * İş günü zincirinde o günün istenmeme nedeni. İzin kaydı: gün -> 1 izinli, 0 tatil ama çalışıyor
 * @param {{ is?: Record<string, number>, izin?: Record<string, number> }} c
 * @param {number} g
 * @returns {'hafta' | 'tatil' | 'izin' | null}
 */
export const kapali = (c, g) => {
  if (!c.is || !isHaftasi(c, g - sira(g) * GUN)) return null;
  if (sira(g) > 4) return 'hafta';
  const kendi = c.izin && c.izin[iso(g)];
  if (kendi === 0) return null;
  return tatil(g) ? 'tatil' : kendi === 1 ? 'izin' : null;
};
/**
 * O hafta zincirden istenebilecek gün. Yarıda başlayan ilk haftada başlangıçtan sonrası sayılır.
 * Bütün hafta kapalıysa istenen yoktur, yapılan sayılır: hiç yapılmadıysa 0, halka dinlenir.
 * Zincir o hafta daha başlamadıysa dinlenmez: halkası her zamanki boş halkadır, iş günü zincirinde beş gün.
 * kisa: arkadaşın tarafında tarih yerine hafta hafta kalan iş günü gelir. donus: aradan dönülen haftanın kısa halkası (donus.js)
 * @param {{ start: string, days?: Record<string, number>, is?: Record<string, number>, izin?: Record<string, number>, kisa?: Record<string, number>, donus?: Record<string, number> }} c
 * @param {number} pazartesi
 */
export const haftaGunu = (c, pazartesi) => {
  const bas = gunu(c.start);
  const enCok = (c.donus && c.donus[iso(pazartesi)]) || 7;
  if (!isHaftasi(c, pazartesi)) return Math.min(enCok, bas > pazartesi && bas < pazartesi + 7 * GUN ? 7 - sira(bas) : 7);
  if (bas >= pazartesi + 7 * GUN) return 5;
  const verilen = c.kisa && c.kisa[iso(pazartesi)];
  let n = 0;
  let oldu = 0;
  for (let g = pazartesi; g < pazartesi + 7 * GUN; g += GUN) {
    if (g >= bas && !kapali(c, g)) n++;
    if (c.days && c.days[iso(g)]) oldu++;
  }
  return Math.min(enCok, verilen === undefined ? n : verilen) || oldu;
};
