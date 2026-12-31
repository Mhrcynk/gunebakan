import { toDay } from '../calendar';
import type { Chain } from '../chains';
import { due, keyOf, payloadOf, stale } from '../dispatch';
import { ALL_ON, planAll, planReminders, planSummaries } from '../reminders';

const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...over,
});
const mark = (...isos: string[]) => Object.fromEntries(isos.map((d) => [d, 1 as const]));
const at = (iso: string, h = 6, min = 0) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, h, min); };
const week = mark('2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18');

describe('özetler', () => {
  const today = toDay('2027-03-18');
  const plan = (cs: Chain[], over = {}) => planSummaries(cs, at('2027-03-18'), today, { ...ALL_ON, ...over });
  test('pazar akşamı haftalık özet', () => {
    const r = plan([chain({ days: week }), chain({ id: 'b', name: 'Yürüyüş' })])[0];
    expect(r).toMatchObject({ day: '2027-03-21', kind: 'weekly', title: '1 halkan kapandı', body: '2 zincirde toplam 4 gün. Yarın yeni halkalar.' });
    expect(r.at.getHours()).toBe(20);
  });
  test('yalnızca pazarları gelir, kapatılınca gelmez', () => {
    const all = plan([chain(), chain({ id: 'b', weeks: 4, start: '2027-03-15' })]);
    expect(all.length).toBeGreaterThan(5);
    expect(all.every((r) => r.at.getDay() === 0 && r.kind === 'weekly')).toBe(true);
    expect(plan([chain()], { weekly: false })).toEqual([]);
  });
  test('süreli zincirin son pazarında yeni halka denmez', () => {
    const all = plan([chain({ start: '2027-03-01', weeks: 3 })]);
    expect(all.map((r) => [r.day, r.body])).toEqual([['2027-03-21', '10 sayfa kitap bu hafta boş kaldı, öyle kalsın.']]);
  });
  test('zincir yoksa hiç bildirim yok', () => expect(planAll([], at('2027-03-18'), today)).toEqual([]));
});

describe('gönderici', () => {
  const account = (c: Partial<Chain> = {}, over = {}) => ({ chains: { a: chain({ days: mark('2027-03-17'), ...c }) }, ...over });
  test('yalnızca saati yaklaşan gönderilir', () => {
    expect(due(account(), at('2027-03-18', 8, 0), 20 * 60_000)).toEqual([]);
    expect(due(account(), at('2027-03-18', 8, 25), 20 * 60_000).map(keyOf)).toEqual(['2027-03-18-daily-0840']);
    expect(due(account(), at('2027-03-18', 8, 25), 0)).toEqual([]);
  });
  test('gecikince yakalar, çok gecikince bırakır, ikinci kez göndermez', () => {
    expect(due(account(), at('2027-03-18', 9, 30), 0)).toHaveLength(1);
    expect(due(account(), at('2027-03-18', 10, 30), 0)).toEqual([]);
    expect(due(account({}, { gonderilen: { '2027-03-18-daily-0840': 'x' } }), at('2027-03-18', 9, 0), 0)).toEqual([]);
  });
  test('o gün işaretlendiyse gönderilmez, eksik alanlı kayıt bozmaz', () => {
    expect(due(account({ days: mark('2027-03-17', '2027-03-18') }), at('2027-03-18', 9, 0), 0)).toEqual([]);
    expect(due({ chains: { a: { id: 'a', name: 'x', start: '2027-03-15' }, b: { days: {} } } }, at('2027-03-18', 20, 30), 0)).toHaveLength(1);
  });
  test('uzun süredir işaret yoksa yalnızca pazartesi', () => {
    const c = [chain({ days: mark('2027-02-01') })];
    expect(planReminders(c, at('2027-03-18'), toDay('2027-03-18')).map((r) => r.day)).toEqual(['2027-03-22', '2027-03-29']);
  });
  test('bildirimdeki düğmeler doğru günü işaretler', () => {
    const p = payloadOf(due(account(), at('2027-03-18', 9, 0), 0)[0], 'https://x/gunebakan/');
    expect(p.url).toBe('https://x/gunebakan/?ac=a');
    expect(p.actions.map((a) => a.url)).toEqual(['https://x/gunebakan/?isaret=a~2027-03-18~1']);
  });
  test('eski gönderim kaydı temizlenir', () => expect(stale({ gonderilen: { eski: '2027-01-01T00:00:00Z', yeni: '2027-03-17T00:00:00Z' } }, at('2027-03-18'))).toEqual(['eski']));
});

test('bırakma zinciri kendi diliyle hatırlatılır', () => {
  const c = chain({ name: 'Sigara', quit: true, goal: 7, time: '21:30', days: mark('2027-03-15', '2027-03-16', '2027-03-17') });
  const all = planReminders([c], at('2027-03-18'), toDay('2027-03-18'));
  expect(all[0]).toMatchObject({ kind: 'day', quit: true, title: 'Sigara', body: '3 gün direndin, bugün dördüncüsü olur.' });
  expect(payloadOf(all[0], '/').actions[0].title).toBe('Direndim');
  expect(JSON.stringify(all)).not.toMatch(/yaptın|kahve|yemek|azı/i);
  expect(planReminders([chain({ goal: 1 })], at('2027-03-18', 7), toDay('2027-03-18')).find((x) => x.kind === 'day')).toMatchObject({ title: '10 sayfa kitap', body: 'Yeni halka bugün başlıyor.' });
});
