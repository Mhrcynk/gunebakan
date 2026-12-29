import { emptyState, reduce } from '@/state/model';
import { toDay } from '../calendar';
import { asOf, canVow, Chain, countIn, isVowed } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { vowDots } from '../pencil';
import { planReminders } from '../reminders';
import { widgetTimeline } from '../widgetData';

const T = toDay('2027-03-17');
const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '20:00', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: { '2027-03-15': 1, '2027-03-16': 1 }, notes: {}, next: {}, lines: {}, archived: false, ...over,
});
const b = chain({ id: 'b', name: 'Yürüyüş', time: '21:00' });

test('söz yalnızca o gün geçerlidir ve işaretlenince yerine gelir', () => {
  const s = reduce({ ...emptyState(T), chains: [chain(), b] }, { type: 'vow', ids: ['b'], day: '2027-03-17' });
  expect(s.chains.map((c) => isVowed(c, T))).toEqual([false, true]);
  expect(isVowed(s.chains[1], toDay('2027-03-18'))).toBe(false);
  expect(isVowed(reduce(s, { type: 'mark', id: 'b', day: '2027-03-17', mark: 1 }).chains[1], T)).toBe(false);
});
test('kapanan, işaretlenen ya da başlamamış zincire söz verilmez', () => {
  expect(canVow(chain(), T)).toBe(true);
  expect(canVow(chain({ goal: 2 }), T)).toBe(false);
  expect(canVow(chain({ days: { '2027-03-17': 1 } }), T)).toBe(false);
  expect(canVow(chain({ start: '2027-03-22' }), T)).toBe(false);
  expect(canVow(chain({ archived: true }), T)).toBe(false);
});
test('hatırlatma söz verilen zinciri seçer, ertesi gün sözden söz etmez', () => {
  const r = planReminders([chain(), chain({ ...b, vow: '2027-03-17', next: { '2027-03-16': 'Sahilden yürü' } })], new Date(2027, 2, 17, 9), T);
  expect(r[0]).toMatchObject({ chainId: 'b', body: 'Yürüyüş: bugün söz vermiştin. Sahilden yürü' });
  expect(r.slice(1).some((x) => x.body.includes('söz'))).toBe(false);
});
test('widget ve bulut sözü taşır', () => {
  const c = chain({ vow: '2027-03-17' });
  expect(widgetTimeline([c], T).slice(0, 2).map((w) => w.props.rings[0].line)).toEqual(['Bugün söz verdin', '']);
  const full = { ...emptyState(T), entered: true, chains: [c] };
  expect(fromTree(toTree(full), full, T).chains[0].vow).toBe('2027-03-17');
});
test('geçmiş gün, sonraki işaretleri göstermez', () => {
  const c = chain({ days: { '2027-03-15': 1, '2027-03-17': 1, '2027-03-18': 1 } });
  expect(countIn(asOf(c, toDay('2027-03-16')), toDay('2027-03-15'))).toBe(1);
  expect(Object.keys(c.days)).toHaveLength(3);
});
test('noktalar her parça sayısında yay boyunca eşit dizilir', () => {
  for (let n = 1; n <= 7; n++) {
    const { d, dash } = vowDots(90, 96, 62, 0, n);
    expect(d).toMatch(/^M[\d. ]+A62 62/);
    expect(dash[1]).toBeGreaterThan(5);
  }
});
