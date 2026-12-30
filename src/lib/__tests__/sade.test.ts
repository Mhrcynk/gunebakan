/** Sadeleştirme: "Söz ver" kalktı, bildirim günlük ve haftalık iki türe indi. Eski kayıtlar bozulmadan açılır. */
import { emptyState, restore } from '@/state/model';
import { toDay } from '../calendar';
import { asOf, Chain, countIn } from '../chains';
import { apply, diff, fromTree, ownPart, toTree } from '../cloudDoc';
import { ALL_ON, planReminders } from '../reminders';

const T = toDay('2027-03-17');
const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '20:00', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: { '2027-03-15': 1, '2027-03-16': 1 }, notes: {}, next: {}, lines: {}, archived: false, ...over,
});
const eskiZincir = { ...chain(), vow: '2027-03-17' };
const eskiBildirim = { daily: false, comeback: true, weekly: true, monthly: false, yearly: true, finish: true };

test('eski kayıttaki söz ve kalkan bildirim türleri atılır, seçim korunur', () => {
  const s = restore(JSON.stringify({ ...emptyState(T), chains: [eskiZincir], notify: eskiBildirim }), T);
  expect(s.chains).toEqual([chain()]);
  expect(s.notify).toEqual({ daily: false, weekly: true, friends: true });
  expect(restore(JSON.stringify({ ...emptyState(T), notify: undefined }), T).notify).toEqual(ALL_ON);
});
test('hesaptaki eski alanlar silinir, işaretler ve yan uygulamaların alanları kalır', () => {
  const bulut = { chains: { a: eskiZincir }, seen: emptyState(T).seen, sound: true, notify: eskiBildirim, gecer: { x: 1 } };
  const yeni = toTree(fromTree(bulut, emptyState(T), T));
  const son = apply(bulut, diff(ownPart(bulut), yeni)) as { chains: { a: Record<string, unknown> }; notify: unknown; gecer: unknown };
  expect(son.chains.a).not.toHaveProperty('vow');
  expect(son.chains.a.days).toEqual(chain().days);
  expect(son.notify).toEqual({ daily: false, weekly: true, friends: true });
  expect(son.gecer).toEqual({ x: 1 });
});
test('ara verince çağıran bildirim günlük hatırlatmayla birlikte açılıp kapanır', () => {
  const c = [chain({ days: { '2027-03-10': 1 } })];
  expect(planReminders(c, new Date(2027, 2, 17, 9), T).some((r) => r.kind === 'comeback' && r.slot === 'daily')).toBe(true);
  expect(planReminders(c, new Date(2027, 2, 17, 9), T, { daily: false, weekly: true, friends: true })).toEqual([]);
});
test('geçmiş gün, sonraki işaretleri göstermez', () => {
  const c = chain({ days: { '2027-03-15': 1, '2027-03-17': 1, '2027-03-18': 1 } });
  expect(countIn(asOf(c, toDay('2027-03-16')), toDay('2027-03-15'))).toBe(1);
  expect(Object.keys(c.days)).toHaveLength(3);
});
