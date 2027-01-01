import { toDay } from '../calendar';
import { BLANK, type Chain } from '../chains';
import { daily } from '../daily';

const today = toDay('2027-01-15');
const chain = (id: string, c: Partial<Chain> = {}): Chain => ({ ...BLANK, id, name: id, goal: 2, start: '2027-01-04', ...c });
const book = chain('kitap');
const urgent = chain('spor', { goal: 3 });
const waiting = chain('dil', { start: '2027-01-18' });
const closed = chain('yürü', { days: { '2027-01-11': 1, '2027-01-12': 1 } });

test('bugün gereken ilk iş öne çıkar, kayıtlı sıra korunur', () => {
  const another = chain('ikinci', { goal: 3 });
  const chains = [book, urgent, waiting, another];
  const result = daily(chains, today);
  expect(result.rows).toEqual([urgent, book, waiting, another]);
  expect(result.must.left).toEqual([urgent, another]);
  expect(chains[0]).toBe(book);
});

test('başlamamış zincir ilerlemeye katılmaz, kapanmış hafta geride kalır', () => {
  const marked = { ...urgent, days: { '2027-01-15': 1 as const } };
  const result = daily([waiting, closed, marked, book], today);
  expect(result.lead).toBe(book);
  expect(result.progress).toBeCloseTo(2 / 3);
  expect(result.must.left).toHaveLength(0);
  expect(daily([marked, closed], today).complete).toBe(true);
});

test('boş ve bekleyen günde ilerleme veya öncelik uydurulmaz', () => {
  for (const chains of [[], [waiting]]) {
    expect(daily(chains, today)).toMatchObject({ progress: 0, complete: false, lead: undefined });
  }
});
