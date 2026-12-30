/** Bir kez çıkan ipuçları ve yılın son haftasında başlayan zincir */
import { emptyState, reduce, restore } from '@/state/model';
import { toDay, toISO } from '../calendar';
import { aheadOf, type Chain, closedCount, needsNewYear, pagesOf, raysOf, totalOf, warmWeek, weeksIn, yearAt } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { homeTip } from '../tips';

const today = toDay('2026-12-30');
const days = (...d: string[]) => Object.fromEntries(d.map((x) => [x, 1])) as Chain['days'];
const chain = (o: Partial<Chain> = {}): Chain => ({ id: 'a', name: 'Koşu', time: '20:00', why: '', titles: {}, goal: 4, start: '2026-12-30', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...o });

describe('yılın son haftası', () => {
  const c = chain({ days: days('2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'), lines: { '2026-12-28': 'iyi başladım' } });
  test('zincir yeni yıla sayılır, emek ve ışın kaybolmaz', () => {
    expect(yearAt(c, today)).toBe(2027);
    expect(weeksIn(c, 2027)).toHaveLength(53);
    expect(toISO(weeksIn(c, 2027)[0])).toBe('2026-12-28');
    expect(totalOf(c, 2027).days).toBe(4);
    expect(raysOf(c, 2027)).toEqual({ n: 1, total: 53 });
    expect(closedCount(c, 2026)).toBe(0);
    expect(aheadOf(chain(), today)).toMatchObject({ year: 2027, total: { days: 212 } });
    expect(pagesOf(c, 2027)).toHaveLength(1);
    expect(pagesOf(c, 2026)).toHaveLength(0);
  });
  test('4 Ocak’ta devam sorusu çıkmaz, 2028’de çıkar', () => {
    expect(needsNewYear([c], 2026, toDay('2027-01-04'))).toBe(false);
    expect(needsNewYear([c], 2026, toDay('2028-01-03'))).toBe(true);
    expect(needsNewYear([chain({ start: '2026-11-02' })], 2026, toDay('2027-01-04'))).toBe(true);
  });
  test('öteki zincirler değişmez', () => {
    for (const x of [chain({ start: '2026-12-21' }), chain({ start: '2027-01-04' }), chain({ weeks: 4 })]) expect(warmWeek(x)).toBeNull();
    expect(yearAt(chain({ start: '2026-12-21' }), today)).toBe(2026);
    expect(weeksIn(chain({ start: '2027-01-04' }), 2027)).toHaveLength(52);
  });
  test('biten yıla yazılmış ad yeni yıla geçer', () => {
    const s = restore(JSON.stringify({ ...emptyState(today), chains: [chain({ titles: { 2026: 'Derinleşme yılı' } })] }), today);
    expect(s.chains[0].titles).toEqual({ 2027: 'Derinleşme yılı' });
    expect(restore(JSON.stringify(s), today).chains[0].titles).toEqual({ 2027: 'Derinleşme yılı' });
  });
});

describe('ipuçları', () => {
  const base = { today, install: false, out: false, apps: true, seen: emptyState(today).seen };
  const marked = chain({ days: days('2026-12-30') });
  const see = (...ids: string[]) => ({ ...base.seen, tips: Object.fromEntries(ids.map((i) => [i, 1 as const])) });
  test('ilk gün işaretlenmeden hiçbiri çıkmaz', () => {
    expect(homeTip({ ...base, chains: [] })).toBeNull();
    expect(homeTip({ ...base, out: true, chains: [chain()] })).toBeNull();
  });
  test('sırayla ve birer birer gelir', () => {
    expect(homeTip({ ...base, install: true, out: true, chains: [marked] })?.id).toBe('kur');
    expect(homeTip({ ...base, out: true, chains: [marked] })?.id).toBe('giris');
    expect(homeTip({ ...base, out: true, seen: see('giris'), chains: [marked] })?.id).toBe('gunes');
    expect(homeTip({ ...base, seen: see('gunes'), chains: [marked] })).toBeNull();
    expect(homeTip({ ...base, apps: false, chains: [marked] })).toBeNull();
  });
  test('zincirin ucu ilk halka kapanınca, hedefi olmayana sorulur', () => {
    const closed = chain({ days: days('2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02') });
    const at = { ...base, today: toDay('2027-01-02'), seen: see('gunes') };
    expect(homeTip({ ...at, chains: [closed] })).toEqual({ id: 'uc', chain: 'a' });
    expect(homeTip({ ...at, chains: [{ ...closed, uc: { id: 'u', ad: 'x', n: 2, bas: '2026-12-28' } }] })).toBeNull();
    expect(homeTip({ ...at, chains: [{ ...closed, weeks: 1 }] })).toBeNull();
    expect(homeTip({ ...at, seen: see('gunes', 'uc'), chains: [closed] })).toBeNull();
  });
  test('okunan ipucu kaydedilir, hesaba gider ve geri gelir', () => {
    const s = reduce(reduce(emptyState(today), { type: 'tip', id: 'zincir' }), { type: 'tip', id: 'gunes' });
    expect(fromTree(toTree(s), s, today).seen.tips).toEqual({ zincir: 1, gunes: 1 });
  });
});
