import { emptyState, reduce } from '@/state/model';
import { DAY, toDay, toISO } from '../calendar';
import { BLANK, Chain, inOrder, moveTo, yearNameOf } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { cellsOf, chainsIn, openYear, PAPER, papersOf, paperYears, sumOf, wrapName } from '../yearPage';

const T = toDay('2027-03-18');
const run = (from: string, n: number, step = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * step * DAY), 1 as const]));
const chain = (id: string, o: Partial<Chain> = {}): Chain => ({ ...BLANK, id, name: `Zincir ${id}`, start: '2027-01-04', goal: 1, ...o });

test('sıra kaydedilir, yeni zincir sona gelir, öteki cihazda aynı durur', () => {
  let s = { ...emptyState(T), chains: ['a', 'b', 'c'].map((i) => chain(i)) };
  s = reduce(s, { type: 'order', ids: ['c', 'a', 'b'] });
  expect(s.chains.map((c) => c.id)).toEqual(['c', 'a', 'b']);
  s = reduce(s, { type: 'add', id: 'd', today: T, draft: { name: 'Yeni', time: '20:00', why: '', title: '', goal: 4, weeks: null } });
  expect(fromTree(toTree(s), emptyState(T), T).chains.map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
});
test('sıra değişince günlere dokunulmaz, listede olmayan zincir silinmez', () => {
  const s = { ...emptyState(T), chains: [chain('a', { days: run('2027-03-01', 3) }), chain('b'), chain('x', { archived: true })] };
  const n = reduce(s, { type: 'order', ids: ['b', 'a'] });
  expect(n.chains.map((c) => c.id)).toEqual(['b', 'a', 'x']);
  expect(n.chains[1].days).toEqual(s.chains[0].days);
});
test('taşıma ve sıralama kenarda durur', () => {
  expect(moveTo([1, 2, 3], 0, 9)).toEqual([2, 3, 1]);
  expect(moveTo([1, 2, 3], 2, -4)).toEqual([3, 1, 2]);
  expect(inOrder([chain('b'), chain('a'), chain('z', { sira: 1 })]).map((c) => c.id)).toEqual(['z', 'a', 'b']);
});

test('yılın son haftasında başlayan zincir yeni yılın sayfasındadır', () => {
  const c = chain('a', { start: '2026-12-29', days: { '2026-12-30': 1 } });
  expect(paperYears([c], toDay('2026-12-31'))).toEqual([2027]);
  expect(sumOf(c, 2027)).toBe('1 gün, 1 halka');
});
test('yıllar: süren zincir bugüne kadar, biten zincir son gününe kadar, süreli zincir kendi haftaları', () => {
  const old = chain('a', { start: '2025-03-03', days: run('2025-03-03', 9, 7), archived: true });
  const live = chain('b', { start: '2026-10-05', days: run('2026-10-05', 5, 7) });
  const short = chain('c', { start: '2026-12-14', weeks: 4 });
  expect(paperYears([old], T)).toEqual([2025]);
  expect(paperYears([live], T)).toEqual([2026, 2027]);
  expect(paperYears([short], T)).toEqual([2026]);
  expect(paperYears([old, live, short], T)).toEqual([2025, 2026, 2027]);
});
test('hiç halkası kapanmadan bitirilen zincir sayfada yer almaz', () => {
  expect(chainsIn([chain('a', { archived: true }), chain('b')], 2027, T).map((c) => c.id)).toEqual(['b']);
  expect(paperYears([chain('a', { archived: true })], T)).toEqual([]);
  expect(openYear([], T)).toBeUndefined();
});
test('yılbaşında biten yıl açılır, ilk halka kapanınca yeni yıl', () => {
  const c = chain('a', { start: '2026-10-05', goal: 1, days: run('2026-10-05', 5, 7) });
  expect(openYear([c], toDay('2027-01-04'))).toBe(2026);
  expect(openYear([{ ...c, days: { ...c.days, '2027-01-05': 1 } }], toDay('2027-01-05'))).toBe(2027);
});
test('yılın adı bir kez yazılır, hangi zincirde duruyorsa hepsi içindir', () => {
  const t = (n: string) => ({ titles: { '2027': n } });
  expect(yearNameOf([chain('a'), chain('b', t('Derinleşme')), chain('c', { weeks: 4 })], 2027)).toBe('Derinleşme');
  expect(yearNameOf([chain('c', { weeks: 4, ...t('Eski') })], 2027)).toBe('');
});
test('dörtten fazlası ikinci kâğıda geçer', () => {
  expect(papersOf('abcdefghi'.split('').map((i) => chain(i))).map((p) => p.length)).toEqual([4, 4, 1]);
});
test.each([1, 2, 3, 4])('%i zincir kâğıttan taşmaz, birbirine binmez', (n) => {
  const names = ['Her akşam yatmadan önce 20 sayfa kitap ', 'Koşu', 'Şekersiz bir ay geçirmek için uğraşıyorum', 'İngilizce'];
  for (const weeks of [null, 4, 12, 26]) {
    const cells = cellsOf(names.slice(0, n).map((name, i) => chain(String(i), { name, weeks: i ? null : weeks })), 2027, true);
    cells.forEach((c) => {
      expect(c.scale).toBeGreaterThan(0.3);
      expect(c.x - 175 * c.scale).toBeGreaterThan(0);
      expect(c.x + 175 * c.scale).toBeLessThan(PAPER.width);
      expect(c.textY + (c.name.lines.length - 1) * c.name.size * 1.2 + c.note * 1.6).toBeLessThan(790);
    });
    if (n > 2) expect(cells[0].textY + c0(cells[0])).toBeLessThan(cells[2].y - 250 * cells[2].scale);
  }
});
const c0 = (c: { note: number; name: { lines: string[]; size: number } }) => (c.name.lines.length - 1) * c.name.size * 1.2 + c.note * 1.6;
test('ad iki satıra bölünür, bölünemeyen uzun ad kısalır', () => {
  expect(wrapName('Koşu', 200, 16)).toEqual({ lines: ['Koşu'], size: 16 });
  expect(wrapName('Her akşam yatmadan önce kitap', 180, 16).lines).toHaveLength(2);
  const long = wrapName('A'.repeat(40), 150, 16);
  expect(long.size).toBe(9);
  expect(long.lines[0].endsWith('…')).toBe(true);
});
