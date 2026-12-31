/** Halkan sana uysun: üç hafta yarım kalan zincire yapabildiği kadarı önerilir */
import { haftaHedefi } from '../../../ortak/bag';
import { emptyState, reduce } from '@/state/model';
import { DAY, toDay, toISO, WEEK } from '../calendar';
import { askedIn, BLANK, type Chain, countIn, easierFor, goalOf, isClosed, nextNudge, type Seen, withGoal } from '../chains';
import { fromTree, toTree } from '../cloudDoc';

const MON = toDay('2027-04-05');
const SUN = MON + 6 * DAY;
const SEEN: Seen = { year: 2027, sunday: null, comeback: {} };
/** Son üç haftanın gün sayısı, bu hafta sonda */
const did = (...n: number[]) => Object.fromEntries(n.flatMap((k, i) => Array.from({ length: k }, (_, d) => [toISO(MON + (i - n.length + 1) * WEEK + d * DAY), 1 as const])));
const chain = (days: Chain['days'], over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap oku', goal: 5, start: '2027-01-04', days, ...over });
const evening = new Date(2027, 3, 11, 18);

describe('ne zaman sorar', () => {
  test('üç hafta üst üste yarım kalınca, en iyi haftası kadar önerir', () => {
    expect(easierFor(chain(did(2, 3, 2)), SEEN, SUN)).toEqual({ did: [2, 3, 2], goal: 3 });
    expect(nextNudge([chain(did(2, 3, 2))], SEEN, evening, SUN)).toEqual({ kind: 'easier', id: 'k', did: [2, 3, 2], goal: 3 });
  });
  test('bir hafta kapandıysa, boş geçtiyse ya da zincir daha yeniyse sormaz', () => {
    expect(easierFor(chain(did(5, 3, 2)), SEEN, SUN)).toBeNull();
    expect(easierFor(chain(did(2, 0, 2)), SEEN, SUN)).toBeNull();
    expect(easierFor(chain(did(2, 2), { start: '2027-03-29' }), SEEN, SUN)).toBeNull();
    expect(easierFor(chain(did(2, 2, 2), { start: '2027-03-24' }), SEEN, SUN)).toBeNull();
  });
  test('bırakma zincirinde ve biten zincirde sormaz', () => {
    expect(easierFor(chain(did(4, 4, 4), { quit: true, goal: 7 }), SEEN, SUN)).toBeNull();
    expect(easierFor(chain(did(2, 2, 2), { start: '2027-03-22', weeks: 3 }), SEEN, SUN)).toBeNull();
  });
  test('pazar akşamından önce ve bugün işaretleyince kapanacaksa sormaz', () => {
    expect(nextNudge([chain(did(2, 3, 2))], SEEN, new Date(2027, 3, 11, 12), SUN)).toBeNull();
    expect(nextNudge([chain(did(2, 3, 2))], SEEN, new Date(2027, 3, 10, 18), SUN - DAY)).toBeNull();
    expect(nextNudge([chain(did(4, 4, 4))], SEEN, evening, SUN)).toBeNull();
  });
  test('iş günü zincirinde tatille kısalan hafta sayılmaz', () => {
    const is = { '2000-01-03': 1 as const };
    expect(easierFor(chain(did(2, 3, 2), { is }), SEEN, SUN)?.goal).toBe(3);
    expect(easierFor(chain(did(2, 3, 2), { is, izin: { '2027-03-30': 1 } }), SEEN, SUN)).toBeNull();
  });
  test('yanıtlanan zincir 12 hafta sorulmaz, öteki zincir sorulabilir', () => {
    const seen = { ...SEEN, easier: { k: toISO(SUN - 11 * WEEK) } };
    expect(easierFor(chain(did(2, 3, 2)), seen, SUN)).toBeNull();
    expect(easierFor(chain(did(2, 3, 2)), { ...SEEN, easier: { k: toISO(SUN - 12 * WEEK) } }, SUN)).not.toBeNull();
    expect(nextNudge([chain(did(2, 3, 2)), chain(did(1, 1, 1), { id: 'y' })], seen, evening, SUN)).toMatchObject({ kind: 'easier', id: 'y', goal: 1 });
    // Sorulmayan zincirde pazar kartı eskisi gibi çıkar
    expect(nextNudge([chain(did(2, 3, 2))], seen, evening, SUN)).toEqual({ kind: 'sunday', id: 'k' });
  });
});

describe('yanıt', () => {
  const state = { ...emptyState(SUN), chains: [chain(did(2, 3, 2))] };
  test('yeni sayı pazartesiden geçerli olur, süren ve eski halkalar değişmez', () => {
    const next = reduce(state, { type: 'easier', id: 'k', goal: 3, today: SUN });
    const c = next.chains[0];
    expect([MON - 2 * WEEK, MON - WEEK, MON, MON + WEEK, MON + 9 * WEEK].map((w) => goalOf(c, w))).toEqual([5, 5, 5, 3, 3]);
    // Yan uygulamalar da aynı sayıyı bulur
    expect([MON - WEEK, MON, MON + WEEK].map((w) => haftaHedefi(c, toISO(w)))).toEqual([5, 5, 3]);
    expect(isClosed(c, MON - WEEK)).toBe(false);
    expect(countIn(c, MON)).toBe(2);
    expect(nextNudge(next.chains, next.seen, evening, SUN)).toBeNull();
  });
  test('böyle kalsın derse zincir aynı kalır, o pazar başka kart da çıkmaz', () => {
    const next = reduce(state, { type: 'easier', id: 'k', goal: null, today: SUN });
    expect(next.chains[0]).toEqual(state.chains[0]);
    expect(nextNudge(next.chains, next.seen, evening, SUN)).toBeNull();
  });
  test('yanıt buluttan geri gelir', () => {
    const next = reduce(state, { type: 'easier', id: 'k', goal: 3, today: SUN });
    const back = fromTree(toTree(next), next, SUN);
    expect(back.seen.easier).toEqual({ k: '2027-04-11' });
    expect(goalOf(back.chains[0], MON)).toBe(5);
    expect(goalOf(back.chains[0], MON + WEEK)).toBe(3);
  });
  test('aynı gün Düzenle’den fikrini değiştirirse eski haftalar bozulmaz', () => {
    const later = withGoal(chain(did(2, 3, 2)), 3, MON + WEEK);
    const four = withGoal(later, 4, SUN);
    expect([MON - WEEK, MON, MON + WEEK].map((w) => askedIn(four, w))).toEqual([5, 4, 4]);
    const same = withGoal(later, 5, SUN);
    expect([MON - WEEK, MON, MON + WEEK].map((w) => askedIn(same, w))).toEqual([5, 5, 5]);
    expect(same.past ?? {}).toEqual({});
  });
});
