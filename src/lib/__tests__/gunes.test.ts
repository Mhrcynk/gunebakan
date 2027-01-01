/** Günün güneşi (Bugün) ve yılın güneşi (Ben): bütün zincirler tek çizimde. Yan uygulamalardaki kopyası aynı sayıyı söyler */
import { gunesHesap, gunesSvg, gunesYazi } from '../../../ortak/gunes';
import { DAY, toDay, toISO, WEEK } from '../calendar';
import { BLANK, Chain, closedCount, closedWeeks, dayParts, wholeSun } from '../chains';

const T = toDay('2027-03-18');
const run = (from: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * DAY), 1 as const]));
const chain = (id: string, o: Partial<Chain> = {}): Chain => ({ ...BLANK, id, name: id, start: '2027-01-04', goal: 4, ...o });
const left = (...c: Chain[]) => { const p = dayParts(c, T); return [p.all.length, p.left.map((x) => x.id).join('')]; };

test('"bugün tamam" sözü: bugün işaretlenen düşer, bitmiş ve başlamamış zincir sayılmaz', () => {
  expect(left(chain('a'), chain('b', { days: run('2027-03-18', 1) }))).toEqual([2, 'a']);
  expect(left(chain('a', { start: '2027-03-20' }), chain('b', { archived: true }), chain('c', { weeks: 2 }))).toEqual([0, '']);
});
test('haftanın halkası kapandıysa bugün işaret istenmez', () => {
  expect(left(chain('a', { goal: 3, days: run('2027-03-15', 3) }), chain('b', { goal: 7, days: run('2027-03-15', 3) }))).toEqual([2, 'b']);
});
test('izinli gün sayılmaz, izinliyken yapılan gün sayılır', () => {
  const is = { is: { '2000-01-03': 1 as const }, goal: 5 as const, izin: { '2027-03-18': 1 as const } };
  expect(left(chain('a', is), chain('b'))).toEqual([1, 'b']);
  expect(left(chain('a', { ...is, days: run('2027-03-18', 1) }), chain('b'))).toEqual([2, 'b']);
});

test('yılın güneşinde her hafta bir kez durur, sayı o hafta kapanan halkadır', () => {
  const a = chain('a', { goal: 1, days: run('2027-01-05', 1) });
  const b = chain('b', { goal: 1, days: { ...run('2027-01-06', 1), ...run('2027-01-13', 1) } });
  const sun = wholeSun([a, b], 2027);
  expect(sun.length).toBe(52);
  expect(sun.slice(0, 3).map((w) => w.n)).toEqual([2, 1, 0]);
  sun.slice(1).forEach((w, i) => expect(w.week - sun[i].week).toBe(WEEK));
  expect(sun.reduce((s, w) => s + w.n, 0)).toBe(closedCount(a, 2027) + closedCount(b, 2027));
  expect(closedWeeks(b, 2028)).toEqual([]);
});

const kayit = { g: '2027-03-18', hepsi: ['a', 'b', 'c'], acik: ['a', 'b'] };
test('yan uygulama kendi zincirini düşer, ikinci kez düşmez', () => {
  const bir = gunesHesap(kayit, 'a', '2027-03-18')!;
  expect([bir.n, bir.t, gunesYazi(bir)]).toEqual([2, 3, 'Bugün 1 iş daha gerek']);
  expect(gunesHesap(bir.gunes, 'a', '2027-03-18')!.n).toBe(2);
  expect(gunesYazi(gunesHesap(bir.gunes, 'b', '2027-03-18')!)).toBe('Bugünün güneşi doğdu');
});
test('bugün gereken tek iş bitince de güneş doğar', () => {
  const bir = gunesHesap({ ...kayit, hepsi: ['a'], acik: ['a'] }, 'a', '2027-03-18')!;
  expect([bir.n, bir.t]).toEqual([1, 1]);
});
test('eski gün, bugün gerekmeyen zincir ve bozuk kayıtta güneş yoktur', () => {
  expect(gunesHesap(kayit, 'a', '2027-03-19')).toBeNull();
  expect(gunesHesap(kayit, 'x', '2027-03-18')).toBeNull();
  for (const b of [undefined, null, {}, { g: '2027-03-18', hepsi: 'a', acik: [] }]) expect(gunesHesap(b as never, 'a', '2027-03-18')).toBeNull();
});
test('ışınlar yalnızca gün tamamken çizilir', () => {
  expect(gunesSvg({ n: 1, t: 3 })).toContain('viewBox="14 14 332 332"');
  expect(gunesSvg({ n: 3, t: 3 })).toContain('viewBox="-54 -54 468 468"');
  // Dokuz zincirin sekizi bitince halka daha kapanmaz
  expect(gunesSvg({ n: 8, t: 9 })).toContain('viewBox="14 14 332 332"');
});
