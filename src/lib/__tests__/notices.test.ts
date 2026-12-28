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
    expect(r).toMatchObject({ day: '2027-03-21', kind: 'weekly', title: 'Hafta batıyor', body: '2 zincirden 1 tanesinin halkası kapandı. Yarın yeni halkalar.' });
    expect(r.at.getHours()).toBe(20);
  });
  test('ayın son günü aylık özet, o ay kapanan halkaları sayar', () => {
    const r = plan([chain({ days: { ...week, ...mark('2027-02-27', '2027-02-28') } })]).find((x) => x.kind === 'monthly');
    expect(r).toMatchObject({ day: '2027-03-31', title: 'Mart böyle geçti', body: '4 gün işaretledin, 1 halka kapandı.' });
  });
  test('yıl biterken ve yeni yıl başlarken', () => {
    const y = planSummaries([chain({ days: week })], at('2027-12-20'), toDay('2027-12-20')).filter((r) => r.kind === 'yearly');
    expect(y.map((r) => [r.day, r.title])).toEqual([['2028-01-02', '2027 zinciri tamamlandı'], ['2028-01-03', '2028 zinciri hazır']]);
    expect(y[0].body).toBe('1 halka kapandı, 4 gün emek verdin.');
  });
  test('biten zincir haftalık özetin önüne geçer', () => {
    const r = plan([chain({ start: '2027-03-01', weeks: 3 })])[0];
    expect(r).toMatchObject({ day: '2027-03-21', kind: 'finish', chainId: 'a' });
  });
  test('kapatılan tür gelmez, günde en çok bir özet', () => {
    expect(plan([chain()], { weekly: false, monthly: false, yearly: false, finish: false })).toEqual([]);
    const all = plan([chain(), chain({ id: 'b', weeks: 4, start: '2027-03-15' })]);
    expect(new Set(all.map((r) => r.day)).size).toBe(all.length);
  });
  test('zincir yoksa hiç bildirim yok', () => expect(planAll([], at('2027-03-18'), today)).toEqual([]));
});

describe('gönderici', () => {
  const account = (c: Partial<Chain> = {}, over = {}) => ({ chains: { a: chain({ days: mark('2027-03-17'), ...c }) }, ...over });
  test('yalnızca saati yaklaşan gönderilir', () => {
    expect(due(account(), at('2027-03-18', 8, 0), 20 * 60_000)).toEqual([]);
    expect(due(account(), at('2027-03-18', 8, 25), 20 * 60_000).map(keyOf)).toEqual(['2027-03-18-daily']);
    expect(due(account(), at('2027-03-18', 8, 25), 0)).toEqual([]);
  });
  test('gecikince yakalar, çok gecikince bırakır, ikinci kez göndermez', () => {
    expect(due(account(), at('2027-03-18', 9, 30), 0)).toHaveLength(1);
    expect(due(account(), at('2027-03-18', 10, 30), 0)).toEqual([]);
    expect(due(account({}, { gonderilen: { '2027-03-18-daily': 'x' } }), at('2027-03-18', 9, 0), 0)).toEqual([]);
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
    const p = payloadOf(due(account(), at('2027-03-18', 9, 0), 0)[0], 'https://x/zincir/');
    expect(p.url).toBe('https://x/zincir/?ac=a');
    expect(p.actions.map((a) => a.url)).toEqual(['https://x/zincir/?isaret=a~2027-03-18~1']);
  });
  test('eski gönderim kaydı temizlenir', () => expect(stale({ gonderilen: { eski: '2027-01-01T00:00:00Z', yeni: '2027-03-17T00:00:00Z' } }, at('2027-03-18'))).toEqual(['eski']));
});

test('bırakma zinciri kendi diliyle hatırlatılır', () => {
  const c = chain({ name: 'Sigara', quit: true, goal: 7, time: '21:30', days: mark('2027-03-15', '2027-03-16', '2027-03-17') });
  const all = planReminders([c], at('2027-03-18'), toDay('2027-03-18'));
  expect(all[0]).toMatchObject({ kind: 'day', quit: true, title: 'Bugün uzak durabildin mi?', body: 'Sigara. İşaretle, halkana bir parça eklensin.' });
  expect(payloadOf(all[0], '/').actions[0].title).toBe('Uzak durdum');
  expect(JSON.stringify(all)).not.toMatch(/yaptın|kahve|yemek|azı/i);
  expect(planReminders([chain({ goal: 1 })], at('2027-03-18', 7), toDay('2027-03-18')).find((x) => x.kind === 'day')).toMatchObject({ title: 'Bugün yaptın mı?' });
});
