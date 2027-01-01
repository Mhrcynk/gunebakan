/** Biten kitap ve ders, zincirde o haftanın halkasına takılır (marks.ts) */
import { mondayOf, toDay } from '../calendar';
import { BLANK, Chain } from '../chains';
import { markIn, marksOf } from '../marks';

/* eslint-disable @typescript-eslint/no-require-imports */
const KITAP = require('../../../public/kitap/kayit.js');
const DILE = require('../../../public/ingilizce/kayit.js');
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Kitap', start: '2027-01-06', goal: 4, time: '20:00', ...o });
const kitap = (ad: string, son: string, o: object = {}) => ({ ad, sayfa: 200, durum: 'bitti', ilk: 0, son, z: 1, ...o });

test('iz yalnızca bağlı zincirde ve zincirin yaşadığı haftada durur', () => {
  const sis = { kitap: { zincir: 'a', izler: { '2027-03-08': 'Çalıkuşu bitti', '2026-12-07': 'Eski kitap bitti', bozuk: 'x', '2027-03-15': '' } } };
  expect(marksOf(sis, chain())).toEqual([{ week: toDay('2027-03-08'), kind: 'kitap', text: 'Çalıkuşu bitti' }]);
  expect(marksOf(sis, chain({ id: 'b' }))).toEqual([]);
  expect(marksOf({ kitap: { zincir: 'a' } }, chain())).toEqual([]);
  expect(markIn(marksOf(sis, chain()), mondayOf(toDay('2027-03-11')))).toBe('Çalıkuşu bitti');
  expect(markIn(marksOf(sis, chain()), toDay('2027-03-15'))).toBe('');
});
test('Kitap Oku: aynı hafta biten kitaplar tek izde, bırakılan ve silinen kitap iz bırakmaz', () => {
  const s = { ...KITAP.bos(), kitap: { a: kitap('Çalıkuşu', '2027-03-09'), b: kitap('Martı', '2027-03-14'), c: kitap('Silinen', '2027-03-16', { sil: true }), d: kitap('Okunan', '', { durum: 'okuyorum' }), e: kitap('Bir', '2027-03-22'), f: kitap('İki', '2027-03-23'), g: kitap('Üç', '2027-03-24') } };
  expect(KITAP.izler(s)).toEqual({ '2027-03-08': 'Çalıkuşu ve Martı bitti', '2027-03-22': '3 kitap bitti' });
});
test('İngilizce Öğren: ders beşinci adımda biter, baştan alınınca ilk bitişi de durur', () => {
  const adi = (k: string) => ({ '1': 'Kahve söylemek', 'B1-1': 'Bir yer tavsiye etmek' })[k] ?? '';
  const gun = ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-08'];
  expect(DILE.izler({ hafta: { 1: { n: 0, adim: gun } } }, adi, 5)).toEqual({ '2027-03-08': '“Kahve söylemek” dersi bitti' });
  expect(DILE.izler({ hafta: { 1: { n: 0, adim: gun.slice(0, 4) }, yok: { n: 0, adim: gun } } }, adi, 5)).toEqual({});
  expect(DILE.izler({ hafta: { 1: { n: 1, once: gun, adim: ['2027-04-05'] } } }, adi, 5)).toEqual({ '2027-03-08': '“Kahve söylemek” dersi bitti' });
});
