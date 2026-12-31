/** Tarihte gezinince her yıl ve hafta yalnızca kendine ait olanı gösterir */
import { aimState, aimWeek, firstCounted } from '../aim';
import { DAY, toDay, toISO, WEEK, weeksOfYear } from '../calendar';
import { allPages, askedIn, BLANK, Chain, livedIn, pagesOf, pageYear, shownIn, statusText, yearsOf } from '../chains';
import { groupIn, type GroupDoc, type Side, weeksWith } from '../together';

const run = (from: string, n: number, step = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * step * DAY), 1 as const]));
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Kitap', start: '2026-10-05', goal: 4, ...o });
const D = toDay;

describe('zincirin yılları', () => {
  test('başlamadığı ve gelmediği yıl gezilmez', () => {
    expect(yearsOf(chain(), D('2026-12-31'))).toEqual([2026]);
    expect(yearsOf(chain(), D('2027-01-05'))).toEqual([2026, 2027]);
    // Yılın son haftasında başlayan zincir yalnızca yeni yıldadır
    expect(yearsOf(chain({ start: '2026-12-29' }), D('2026-12-31'))).toEqual([2027]);
    expect(yearsOf(chain({ start: '2027-02-01' }), D('2026-12-31'))).toEqual([2027]);
  });
  test('biten zincir son işaretinin yılında kalır', () => {
    const c = chain({ start: '2025-03-03', archived: true, days: run('2025-03-03', 40, 9) });
    expect(yearsOf(c, D('2028-01-04'))).toEqual([2025, 2026]);
  });
  test('ömrünün dışındaki hafta kaçırılmış sayılmaz', () => {
    const c = chain({ days: run('2026-10-05', 10), archived: true });
    expect([livedIn(c, D('2026-09-28')), livedIn(c, D('2026-10-05')), livedIn(c, D('2026-10-12')), livedIn(c, D('2026-10-19'))]).toEqual([false, true, true, false]);
    expect(statusText(c, D('2026-10-19'), D('2027-03-01'))).toBe('Zincir bitmişti');
    expect(statusText(c, D('2026-09-28'), D('2027-03-01'))).toBe('Zincir başlamamıştı');
    // Süreli zincirin son haftası boş kaldıysa boş kalmıştır
    expect(statusText(chain({ weeks: 4, archived: true, days: run('2026-10-05', 3) }), D('2026-10-26'), D('2027-03-01'))).toBe('Boş kaldı');
  });
  test('başlamamış zincir her haftada başlayacağı günü söyler', () => {
    const c = chain({ start: '2027-01-04' });
    for (const w of ['2026-12-28', '2027-01-04', '2027-02-01']) expect(statusText(c, D(w), D('2026-12-31'))).toBe('4 Ocak günü başlıyor');
  });
  test('eski yılda o zamanki gün sayısı yazar', () => {
    const c = chain({ goal: 5, past: { '2027-03-01': 3 } });
    expect([askedIn(c, D('2026-12-28')), askedIn(c, D('2027-03-01'))]).toEqual([3, 5]);
  });
});

describe('defter', () => {
  test('süreli zincirin cümlesi başka yılın defterine karışmaz, kendi defteri bölünmez', () => {
    const c = chain({ start: '2026-12-07', weeks: 8, lines: { '2026-12-07': 'Aralık', '2027-01-11': 'Ocak' } });
    expect(allPages(c).map((p) => [p.line, pageYear(c, p.week)])).toEqual([['Ocak', 2027], ['Aralık', 2026]]);
    expect(pagesOf(c, 2027)).toHaveLength(2);
  });
  test('yılın son haftasında başlayanın ilk cümlesi yeni yılın defterindedir', () => {
    const c = chain({ start: '2026-12-29', lines: { '2026-12-28': 'İlk' } });
    expect(pageYear(c, D('2026-12-28'))).toBe(2027);
    expect(pageYear(chain(), D('2026-12-28'))).toBe(2026);
  });
});

describe('birlikte', () => {
  const side = (bas: string, gunler = {}, gir = '2026-12-28'): Side => ({ ad: 'Elif Demir', resim: '', zincir: 'Kitap', birakma: false, hedef: 4, gecmis: {}, bas, gunler, gir });
  const doc = (mine: Side, other: Side): GroupDoc => ({ kisiler: ['ben', 'o'], acan: 'ben', bitis: 0, ilk: '2026-12-28', k: { ben: mine, o: other }, uc: { id: 'u', ad: 'Tiyatro', n: 4, bas: '2026-12-28' } });
  const g = (mine: Side, other: Side) => groupIn('k', doc(mine, other), 'ben')!;
  test('birlikte yürünmeyen yılda arkadaşın adı yazmaz', () => {
    const c = chain();
    const group = g(side('2026-12-28'), side('2027-01-04'));
    expect(weeksWith(c, group, weeksOfYear(2026))).toBeNull();
    expect(weeksWith(c, group, weeksOfYear(2027))?.mates).toHaveLength(1);
    expect(weeksWith(c, null, weeksOfYear(2027))).toBeNull();
  });
  test('sonradan gelen, kendisinden önceki yılda sayılmaz', () => {
    const d = doc(side('2026-10-05', {}, '2026-10-05'), side('2026-10-05', {}, '2026-10-05'));
    d.kisiler.push('u');
    d.k.u = { ...side('2027-02-01', {}, '2027-02-01'), ad: 'Mert Aydın' };
    const group = groupIn('k', d, 'ben')!;
    expect([2026, 2027].map((y) => weeksWith(chain(), group, weeksOfYear(y))?.mates.length)).toEqual([1, 2]);
  });
  test.each([['ben', '2027-01-04', '2026-12-28'], ['o', '2026-12-28', '2027-01-04']])('biri daha başlamadıysa ortak sayım ilk ortak haftayla başlar (%s bekliyor)', (_who, mine, other) => {
    const today = D('2026-12-31');
    const full = run('2026-12-28', 4);
    const c = chain({ start: mine, days: mine < '2027' ? full : {} });
    const group = g(side(mine, c.days), side(other, other < '2027' ? full : {}));
    const s = aimState(c, group, today)!;
    expect(s.left).toBe(4);
    expect(toISO(firstCounted(c, group, today))).toBe('2027-01-04');
    expect(aimWeek(s.aim, c, group, today)).toBe(D('2027-01-04') + 3 * WEEK);
  });
});

test('Bugün ekranında eski haftaya gidince yalnızca o hafta süren zincirler görünür', () => {
  const c = chain({ start: '2026-10-07', days: run('2026-10-07', 10) });
  expect([D('2026-09-28'), D('2026-10-05'), D('2026-11-30')].map((w) => shownIn(c, w))).toEqual([false, true, true]);
  // Bitirilen zincir son işaretinin haftasına kadar, süreli olan erken bitirildiyse de
  for (const weeks of [null, 12]) {
    const old = chain({ start: '2026-10-07', archived: true, weeks, days: run('2026-10-07', 10) });
    expect([D('2026-10-05'), D('2026-10-12'), D('2026-10-19')].map((w) => shownIn(old, w))).toEqual([true, true, false]);
  }
});
