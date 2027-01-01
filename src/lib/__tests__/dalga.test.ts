/** "Canım çekti": Günebakan'daki bırakma zincirleri ve Sigarayı Bırak aynı dalgayı kullanır (ortak/dalga.js) */
import { dalgaBoyu, dalgaDizisi, dalgaHaftalari, dalgaNokta, dalgaSozu, seyreldi } from '../../../ortak/dalga';
import { emptyState, reduce, restore } from '@/state/model';
import { mergeChains } from '../backup';
import { toDay } from '../calendar';
import { BLANK, Chain } from '../chains';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const GECER = require('../../../public/gecer/kayit.js');
const T = toDay('2027-04-03');
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yatakta telefon', quit: true, start: '2027-01-04', time: '22:00', ...o });
const h = (...n: number[]) => n.map((x, i) => ({ hafta: String(i), n: x }));

test('haftalar pazartesiden başlar, boş hafta da sayılır, en çok sekizi gösterilir', () => {
  expect(dalgaHaftalari({ '2027-03-14': 2, '2027-03-15': 1, '2027-04-03': 4 }, '2027-03-14', '2027-04-03')).toEqual([
    { hafta: '2027-03-08', n: 2 }, { hafta: '2027-03-15', n: 1 }, { hafta: '2027-03-22', n: 0 }, { hafta: '2027-03-29', n: 4 },
  ]);
  expect(dalgaHaftalari({}, '2027-01-04', '2027-04-03')).toHaveLength(8);
  expect(dalgaHaftalari({ '2027-04-03': 1 }, '2027-04-03', '2027-04-03')).toHaveLength(1);
});
test('seyrekleşti demek için dört hafta bitmiş, azalma belirgin, uygulama da kullanılmış olmalı', () => {
  expect(seyreldi(h(14, 11, 12, 7, 5, 3), true)).toBe(true);
  expect(seyreldi(h(14, 11, 12, 7, 5, 3), false)).toBe(false);
  expect(seyreldi(h(14, 11, 5, 3), true)).toBe(false);
  expect(seyreldi(h(2, 3, 5, 6, 8, 1), true)).toBe(false);
  expect(seyreldi(h(5, 5, 4, 5, 4, 0), true)).toBe(false);
  // İki üç istekten sonuç çıkarılmaz
  expect(seyreldi(h(2, 1, 0, 0, 0), true)).toBe(false);
});
test('cümle yalnızca azaldıysa söylenir, bitmeyen hafta karşılaştırılmaz', () => {
  expect(dalgaSozu(h(14, 11, 5, 2))).toBe('3 hafta önce 14 kez geldi, geçen hafta\u00a05.');
  expect(dalgaSozu(h(3, 5, 1))).toBe('');
  expect(dalgaSozu(h(9, 0, 1))).toBe('');
  expect(dalgaSozu(h(9, 2))).toBe('');
});
test('her yeni tur daha alçak, nokta çizginin dışına çıkmaz, boş haftada çizim bozulmaz', () => {
  expect([1, 2, 3, 9].map(dalgaBoyu)).toEqual([150, 130, 110, 80]);
  expect([dalgaNokta(-1), dalgaNokta(0), dalgaNokta(1), dalgaNokta(7)]).toEqual([16, 16, 362, 362]);
  expect(JSON.stringify(dalgaDizisi([0, 0], 300, 120))).not.toContain('null');
});
test('geçen dalga güne yazılır, bozuk kayıt atılır, iki kayıt birleşince kaybolmaz', () => {
  let s = { ...emptyState(T), chains: [chain()] };
  for (const day of ['2027-04-03', '2027-04-03', '2027-04-02']) s = reduce(s, { type: 'wave', id: 'a', day });
  expect(s.chains[0].waves).toEqual({ '2027-04-03': 2, '2027-04-02': 1 });
  expect(s.chains[0].days).toEqual({});
  const back = restore(JSON.stringify({ version: 1, chains: [chain({ waves: { '2027-04-03': 2, bozuk: 1, '2027-04-01': -3 } })] }), T);
  expect(back.chains[0].waves).toEqual({ '2027-04-03': 2 });
  const [m] = mergeChains([chain({ waves: { '2027-04-03': 2 } })], [chain({ waves: { '2027-04-03': 3, '2027-03-01': 4 } })]);
  expect(m.waves).toEqual({ '2027-04-03': 3, '2027-03-01': 4 });
});
test('Sigarayı Bırak: gece yarısından sonraki istek önceki günündür', () => {
  const s = { ...GECER.bos(), istek: { a: { g: '2027-04-05', s: 2, son: 'gecti', z: 1 }, b: { g: '2027-04-05', s: 19, son: 'gecti', z: 1 } } };
  expect(GECER.istekGunleri(s)).toEqual({ '2027-04-04': 1, '2027-04-05': 1 });
});
test('sigara dışındaki zincirde sonuç için söz verilmez', () => {
  const page = readFileSync('src/app/urge/[id].tsx', 'utf8');
  expect(page).not.toMatch(/geçiyor|geçecek|sigara içme|nikotin/i);
});
