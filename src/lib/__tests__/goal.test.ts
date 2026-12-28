import { DAY, toDay, toISO, WEEK } from '../calendar';
import { aheadOf, Chain, Goal, goalOf, isClosed, statusText, totalOf, totalText, withGoal } from '../chains';
import { parseMeasure } from '../measure';
import { arcsOf, ringArt, templatePath } from '../pencil';
import { emptyState, reduce, restore } from '../../state/model';
import { apply, diff, fromTree, toTree } from '../cloudDoc';

const today = toDay('2027-03-18');
const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', tiny: '1 sayfa', cue: 'Kahveden sonra', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, archived: false, ...over,
});
/** Bu haftadan geriye doğru haftalık gün sayıları */
const past = (...counts: number[]) => {
  const days: Chain['days'] = {};
  counts.forEach((n, i) => { for (let k = 0; k < n; k++) days[toISO(toDay('2027-03-15') - (i + 1) * WEEK + k * DAY)] = 1; });
  return days;
};

describe('halka 1-7 günde kapanır', () => {
  test('3, 2, 1', () => {
    for (const goal of [1, 2, 3] as Goal[]) {
      const c = chain({ goal, days: past(goal) });
      const week = toDay('2027-03-08');
      expect(isClosed(c, week)).toBe(true);
      expect(isClosed(chain({ goal, days: past(goal - 1) }), week)).toBe(false);
      expect(statusText(chain({ goal, days: past(goal + 1) }), week, today)).toBe('Halka kapandı, 1 gün fazladan');
      expect(statusText(chain({ goal, days: past(7) }), week, today)).toBe('Haftanın her günü tamam');
    }
  });
  test('çizim gün sayısı kadar yaya bölünür, kalan günler noktadır', () => {
    for (const goal of [1, 2, 3, 4, 7]) {
      const arcs = arcsOf(goal);
      expect((templatePath(50, 50, 26, 0, arcs).match(/A/g) ?? []).length).toBe(arcs);
      // Parçalar ve noktalar birlikte hep yedi gündür
      for (const n of [0, goal, 7]) {
        const art = ringArt(50, 50, 26, n, goal, 0, 5);
        expect(art.slots.length + art.dots.length).toBe(7 - arcs);
        expect(art.dots).toHaveLength(Math.max(0, n - arcs));
        expect(art.dots.map((d) => d.d).join('')).not.toContain('NaN');
      }
      expect(ringArt(50, 50, 26, goal, goal, 0, 5).hatch).toHaveLength(2);
      expect(ringArt(50, 50, 26, 7, goal, 0, 5).ink).not.toContain('NaN');
    }
  });
  test('değişiklik bu haftadan geçerlidir, eski halkalar bozulmaz', () => {
    const old = chain({ days: past(3, 4) });
    const c = withGoal(old, 3, today);
    expect([goalOf(c, toDay('2027-03-08')), goalOf(c, toDay('2027-03-15')), goalOf(c, toDay('2027-03-22'))]).toEqual([4, 3, 3]);
    // Aynı hafta içinde ikinci değişiklik geçmişi yeniden yazmaz
    const again = withGoal(c, 2, today);
    expect([goalOf(again, toDay('2027-03-08')), goalOf(again, toDay('2027-03-15'))]).toEqual([4, 2]);
    // Haftalar sonra bir kez daha
    const later = withGoal(again, 5, toDay('2027-04-14'));
    expect([goalOf(later, toDay('2027-03-08')), goalOf(later, toDay('2027-04-05')), goalOf(later, toDay('2027-04-12'))]).toEqual([4, 2, 5]);
  });
  test('kayıttan ve buluttan aynen döner', () => {
    const s = reduce({ ...emptyState(today), chains: [chain()] }, { type: 'goal', id: 'a', goal: 2, today });
    expect(goalOf(restore(JSON.stringify(s), today).chains[0], toDay('2027-03-08'))).toBe(4);
    const before = toTree({ ...emptyState(today), chains: [chain()] });
    const c = fromTree(apply(before, diff(before, toTree(s))), s, today).chains[0];
    expect([c.goal, goalOf(c, toDay('2027-03-08'))]).toEqual([2, 4]);
  });
});

test('binlik ve ondalık yazım', () => {
  expect(parseMeasure('7.000 adım')).toEqual({ amount: 7000, unit: 'adım' });
  expect(parseMeasure('1.5 saat ders')).toEqual({ amount: 90, unit: 'dakika' });
});

describe('her halka kapanırsa', () => {
  test('başlamamış yıllık zincir bütün yılı sayar', () => {
    const a = aheadOf(chain(), toDay('2026-12-28'));
    expect([a.year, a.done.days, a.total.days, totalText(a.total)]).toEqual([2027, 0, 208, '2.080 sayfa']);
    expect(totalText(aheadOf(chain({ name: 'Fitness', goal: 3 }), toDay('2026-12-28')).total)).toBe('156 gün');
  });
  test('yapılanlar olduğu gibi kalır, kaçan haftalar geri eklenmez', () => {
    // 2027'de 52 halka, 15 Mart 11. halka: önünde 42 halka var
    const a = aheadOf(chain({ days: past(6, 2) }), today);
    expect([a.done.days, a.total.days]).toEqual([8, 8 + 42 * 4]);
  });
  test('bu haftada yalnızca kalan günler sayılır', () => {
    const sunday = toDay('2027-03-21');
    expect(aheadOf(chain(), sunday).total.days).toBe(1 + 41 * 4);
    expect(aheadOf(chain({ days: { '2027-03-21': 1 } }), sunday).total.days).toBe(1 + 41 * 4);
  });
  test('süreli zincir kendi son gününde biter', () => {
    const a = aheadOf(chain({ start: '2027-03-15', weeks: 4 }), toDay('2027-03-15'));
    expect([a.year, toISO(a.end), a.total.days]).toEqual([null, '2027-04-11', 16]);
  });
});

describe('gerçek miktar', () => {
  const one = (c: Chain) => ({ ...emptyState(today), chains: [c] });
  const day = '2027-03-17';
  const marked = one(chain({ days: { '2027-03-15': 1, '2027-03-16': 2, [day]: 1 } }));
  const total = (s: ReturnType<typeof one>) => totalText(totalOf(s.chains[0], 2027));
  test('fazlası toplama eklenir, gün sayısı değişmez', () => {
    expect(total(marked)).toBe('21 sayfa');
    const s = reduce(marked, { type: 'amount', id: 'a', day, amount: 25 });
    expect([total(s), totalOf(s.chains[0], 2027).days, s.chains[0].days[day]]).toEqual(['36 sayfa', 3, 1]);
    // Hedefe ya da küçük haline eşitlenince ayrı kayıt kalmaz
    expect(reduce(s, { type: 'amount', id: 'a', day, amount: 10 }).chains[0].amounts).toBeUndefined();
    const small = reduce(s, { type: 'amount', id: 'a', day, amount: 1 }).chains[0];
    expect([small.days[day], small.amounts]).toEqual([2, undefined]);
  });
  test('gün geri alınınca ya da tamamı seçilince miktar da gider', () => {
    const s = reduce(marked, { type: 'amount', id: 'a', day, amount: 25 });
    expect(reduce(s, { type: 'mark', id: 'a', day, mark: null }).chains[0].amounts).toBeUndefined();
    expect(total(reduce(s, { type: 'mark', id: 'a', day, mark: 1 }))).toBe('21 sayfa');
  });
  test('yıl sonu hesabı fazlayı da sayar', () => {
    const s = reduce(marked, { type: 'amount', id: 'a', day, amount: 25 });
    expect(aheadOf(s.chains[0], today).total.amount!.amount - aheadOf(marked.chains[0], today).total.amount!.amount).toBe(15);
  });
  test('hedef ölçüsü değişince eski günler yapıldığı gibi kalır', () => {
    const s = reduce(marked, { type: 'update', id: 'a', patch: { name: '20 sayfa kitap' } });
    expect(total(s)).toBe('21 sayfa');
    expect(total(reduce(s, { type: 'mark', id: 'a', day: '2027-03-18', mark: 1 }))).toBe('41 sayfa');
    expect(total(reduce(marked, { type: 'update', id: 'a', patch: { name: '10 sayfa roman' } }))).toBe('21 sayfa');
  });
  test('kayıttan ve buluttan aynen döner, silinen miktar bulutta da silinir', () => {
    const s = reduce(marked, { type: 'amount', id: 'a', day, amount: 25 });
    expect(total(restore(JSON.stringify(s), today) as typeof s)).toBe('36 sayfa');
    const up = apply(toTree(marked), diff(toTree(marked), toTree(s)));
    expect(total(fromTree(up, s, today) as typeof s)).toBe('36 sayfa');
    const back = apply(up, diff(up, toTree(marked)));
    expect(total(fromTree(back, s, today) as typeof s)).toBe('21 sayfa');
  });
});
