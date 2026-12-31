import { DAY, toDay, toISO, WEEK } from '../calendar';
import { aheadOf, Chain, daysIn, raysOf, Goal, goalOf, isClosed, statusText, totalText, weekLine, withGoal } from '../chains';
import { parseMeasure } from '../measure';
import { arcsOf, ringArt, templatePath } from '../pencil';
import { emptyState, reduce, restore } from '../../state/model';
import { apply, diff, fromTree, toTree } from '../cloudDoc';

const today = toDay('2027-03-18');
const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...over,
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
  test('çizim gün sayısı kadar yaya bölünür, kalan günler ışındır', () => {
    for (const goal of [1, 2, 3, 4, 7]) {
      const arcs = arcsOf(goal);
      const all = templatePath(50, 50, 26, 0, 0, arcs);
      expect((all.match(/A/g) ?? []).length).toBe(arcs);
      // Parçalar ve ışınlar birlikte hep yedi gündür
      expect((all.match(/M/g) ?? []).length).toBe(7);
      expect(templatePath(50, 50, 26, 7, 0, arcs)).toBe('');
      expect(ringArt(50, 50, 26, goal, goal, 0, 5).hatch).toHaveLength(2);
      expect(ringArt(50, 50, 26, 7, goal, 0, 5).ink).not.toContain('NaN');
    }
  });
  test('hafta ortasında başlayan ilk haftada yapılamayacak ışın çizilmez', () => {
    const week = toDay('2027-03-15');
    const c = chain({ start: '2027-03-18', goal: 7 });
    expect([goalOf(c, week), daysIn(c, week), daysIn(c, toDay('2027-03-22'))]).toEqual([4, 4, 7]);
    const pieces = (g: number, d: number) => (templatePath(50, 50, 26, 0, 0, g, true, d).match(/M/g) ?? []).length;
    expect([pieces(4, 4), pieces(3, 4), pieces(4, 7)]).toEqual([4, 4, 7]);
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

describe('Bugün ekranındaki cümle', () => {
  const d = toDay('2027-03-18');
  const w = toDay('2027-03-15');
  const did = (...n: number[]) => Object.fromEntries(n.map((x) => [`2027-03-${x}`, 1 as const]));
  const say = (o: Partial<Chain>, day = d) => weekLine(chain(o), w, day);
  test('kalan gün, kapanan halka, başlamamış ve ilk kez işaretlenecek zincir', () => {
    expect(say({ days: did(15, 16) })).toBe('2 gün oldu, 2 kaldı');
    expect(say({ days: did(15, 16, 17, 18) })).toBe('Halka kapandı');
    expect(say({ start: '2027-03-22' })).toBe('22 Mart günü başlıyor');
    expect(weekLine(chain({ start: '2027-03-15' }), w, d, true)).toBe('4 gün dolunca halka kapanır');
    expect(say({ start: '2027-03-15' })).toBe('4 gün kaldı, hepsi gerek');
    expect(say({ start: '2027-03-15' }, w)).toBe('4 gün yap, kapansın');
  });
  test('geçen haftada kalan gün söylenmez', () => {
    const monday = toDay('2027-03-22');
    expect(say({ days: did(15, 16) }, monday)).toBe('2 gün');
    expect(say({ days: { '2027-03-08': 1 } }, monday)).toBe('Boş kaldı');
  });
});

describe('yılın güneşi', () => {
  const four = (iso: string) => Object.fromEntries([0, 1, 2, 3].map((i) => [toISO(toDay(iso) + i * DAY), 1 as const]));
  test('kapanan her halka bir ışın, boş hafta silmez', () => {
    const c = chain({ days: { ...four('2027-01-04'), '2027-01-11': 1, ...four('2027-01-18') } });
    expect(raysOf(c, 2027)).toEqual({ n: 2, total: 52 });
  });
  test('sonradan başlayan ve süreli zincirin ışını kendi haftası kadardır', () => {
    expect(raysOf(chain({ start: '2027-12-13' }), 2027).total).toBe(3);
    expect(raysOf(chain({ start: '2027-03-01', weeks: 4 }), 2027).total).toBe(4);
  });
});
