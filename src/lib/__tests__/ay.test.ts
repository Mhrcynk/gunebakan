/** Ayın sayfası: halkalar, yan uygulamaların o ay yaptığı ve ne zaman kendiliğinden açıldığı (month.ts) */
import { DAY, toDay, toISO } from '../calendar';
import { BLANK, Chain, Seen } from '../chains';
import { dueMonth, inMonth, monthKey, monthPage, monthsOf, monthSum, monthTitle, toNext, weeksOfMonth } from '../month';

/* eslint-disable @typescript-eslint/no-require-imports */
const GECER = require('../../../public/gecer/kayit.js');
const KITAP = require('../../../public/kitap/kayit.js');
const DILE = require('../../../public/ingilizce/kayit.js');
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yürüyüş', start: '2027-01-04', goal: 3, time: '20:00', ...o });
const run = (from: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * DAY), 1 as const]));
const seen = (month?: string): Seen => ({ year: 2027, sunday: null, comeback: {}, ...(month ? { month } : null) });
const MART = chain({ days: { ...run('2027-03-01', 3), ...run('2027-03-08', 1), ...run('2027-03-29', 3) } });

test('hafta pazartesisinin ayına sayılır, on iki ayda hiçbir hafta iki kez geçmez', () => {
  expect(weeksOfMonth('2027-03').map(toISO)).toEqual(['2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22', '2027-03-29']);
  expect(monthKey(toDay('2027-04-03'))).toBe('2027-03');
  const all = Array.from({ length: 12 }, (_, i) => weeksOfMonth(`2027-${String(i + 1).padStart(2, '0')}`)).flat();
  expect(new Set(all).size).toBe(52);
  expect(weeksOfMonth('2026-12').map(toISO)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
});
test('sayfa önce yapılanı söyler', () => {
  const p = monthPage([MART], {}, '2027-03');
  expect([p.rings, p.closed, p.days]).toEqual([5, 2, 7]);
  expect(p.rows[0].note).toBe('7 gün');
  expect(monthSum(p)).toBe('5 halkanın 2 tanesi kapandı');
  expect(monthSum({ rings: 5, closed: 5, days: 15 })).toBe('5 halkanın hepsi kapandı');
  expect(monthSum({ rings: 5, closed: 0, days: 2 })).toBe('Toplam 2 gün');
  expect(monthSum({ rings: 1, closed: 1, days: 3 })).toBe('Halkan kapandı');
});
test('yan uygulamanın ayı, bırakma zincirinin dalgası ve son cümle yazar', () => {
  const sis = { kitap: { zincir: 'a', aylar: { '2027-03': '412 sayfa, bir kitap bitti' } } };
  const quit = chain({ id: 'q', quit: true, days: run('2027-03-01', 3), waves: { '2027-03-02': 2, '2027-04-03': 1, '2027-04-05': 9 } });
  const p = monthPage([{ ...MART, lines: { '2027-03-01': 'Eski', '2027-03-29': 'Yeni', '2027-04-05': 'Nisan' } }, quit], sis, '2027-03');
  expect(p.rows.map((r) => [r.note, r.sister])).toEqual([['412 sayfa, bir kitap bitti', 'kitap'], ['3 gün direndin, 3 dalga geçti', null]]);
  expect(p.line).toBe('Yeni');
  // Bu ay orada iş yapılmadıysa zincirin kendi günü yazar
  expect(monthPage([MART], { kitap: { zincir: 'a', haftalar: {} } }, '2027-03').rows[0]).toMatchObject({ note: '7 gün', sister: null });
});
test('ayın son halkası geçince bir kez, boş ay ve aralık için hiç', () => {
  expect(dueMonth([MART], seen(), toDay('2027-04-04'))).toBeNull();
  expect(dueMonth([MART], seen(), toDay('2027-04-05'))).toBe('2027-03');
  expect(dueMonth([MART], seen('2027-03'), toDay('2027-04-05'))).toBeNull();
  expect(dueMonth([MART], seen('2027-02'), toDay('2027-04-20'))).toBe('2027-03');
  expect(dueMonth([MART], seen(), toDay('2027-05-04'))).toBeNull();
  expect(dueMonth([chain({ days: run('2027-12-06', 5) })], seen(), toDay('2028-01-04'))).toBeNull();
  expect(dueMonth([], seen(), toDay('2027-04-05'))).toBeNull();
});
test('defterde yalnızca biten ve yaşanan aylar durur', () => {
  expect(monthsOf([MART], toDay('2027-04-04'))).toEqual([]);
  expect(monthsOf([MART, chain({ id: 'b', days: run('2027-01-04', 2) })], toDay('2027-05-10'))).toEqual(['2027-01', '2027-03']);
  expect(monthsOf([], toDay('2027-05-10'))).toEqual([]);
});
test('ay adları cümleye uyar', () => {
  expect([toNext('2027-03'), toNext('2027-11'), toNext('2027-12'), inMonth('2027-10')]).toEqual(['Nisana geç', 'Aralığa geç', 'Ocağa geç', 'Ekimde']);
  expect([monthTitle('2027-03', toDay('2027-04-05')), monthTitle('2026-12', toDay('2027-04-05'))]).toEqual(['Mart', 'Aralık 2026']);
});
test('yan uygulamalar ayı kendi kaydından özetler', () => {
  const istek = { a: { g: '2027-03-02', s: 9, son: 'gecti', z: 1 }, b: { g: '2027-04-04', s: 9, son: 'icti', z: 1 }, c: { g: '2027-04-06', s: 9, son: 'gecti', z: 1 } };
  expect(GECER.aylar({ ...GECER.bos(), istek })).toEqual({ '2027-03': '2 kez canın çekti, 1 kez geçti', '2027-04': '1 kez canın çekti, geçti' });
  const k = { ...KITAP.bos(), kitap: { x: { ad: 'K', sayfa: 200, durum: 'bitti', ilk: 0, son: '2027-03-20', z: 1 } }, okuma: { o1: { k: 'x', g: '2027-03-10', s: 120, n: 120, z: 1 }, o2: { k: 'x', g: '2027-03-20', s: 200, n: 80, z: 1 } } };
  expect(KITAP.aylar(k)).toEqual({ '2027-03': '200 sayfa, bir kitap bitti' });
  expect(DILE.aylar({ hafta: { 1: { n: 0, adim: ['2027-03-02', '2027-03-03'], once: ['2027-02-02'] } } })).toEqual({ '2027-03': '2 ders', '2027-02': '1 ders' });
});
