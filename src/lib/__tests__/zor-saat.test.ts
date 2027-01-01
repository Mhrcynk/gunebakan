/** Hatırlatma her gün aynı şeyi söylemez; Sigarayı Bırak zor saatten önce haber verir (hardHour.ts, reminders.ts) */
import { hardHour } from '../hardHour';
import { atLocalTime, DAY, toDay, toISO } from '../calendar';
import { BLANK, Chain } from '../chains';
import { planReminders } from '../reminders';

const MON = toDay('2027-03-15');
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yürüyüş', start: '2027-01-04', goal: 4, time: '20:00', ...o });
const run = (from: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * DAY), 1 as const]));
const say = (c: Chain, day: string) => {
  const r = planReminders([c], atLocalTime(toDay(day), '08:00'), toDay(day))[0];
  return [r.day, r.title, r.body];
};

test('sıradan günün başlığı zincirin adı, cümlesi haftanın neresinde olduğudur', () => {
  expect(say(chain({ days: run('2027-03-08', 4) }), '2027-03-15')).toEqual(['2027-03-15', 'Yürüyüş', 'Geçen hafta kapandı. Sıradaki bugün başlıyor.']);
  expect(say(chain({ days: run('2027-03-10', 2) }), '2027-03-15')).toEqual(['2027-03-15', 'Yürüyüş', 'Yeni halka bugün başlıyor.']);
  expect(say(chain({ days: run('2027-03-15', 1) }), '2027-03-16')[2]).toBe('1 gün oldu, bugün ikincisi olur.');
  expect(say(chain({ days: run('2027-03-15', 3) }), '2027-03-18')[2]).toBe('3 gün oldu, bugün yaparsan halka kapanır.');
  expect(say(chain({ goal: 2, days: run('2027-03-08', 2) }), '2027-03-17')[2]).toBe('Bu haftanın ilk parçası bugün olabilir.');
  expect(say(chain({ quit: true, goal: 7, days: run('2027-03-15', 2) }), '2027-03-17')[2]).toBe('2 gün direndin, bugün üçüncüsü olur.');
  expect(say(chain({ quit: true, goal: 7, days: run('2027-03-15', 6) }), '2027-03-21')[2]).toBe('6 gün direndin, bugün direnirsen halka kapanır.');
});
test('sıkışan günde kendi sözü, yoksa ne kaldığı söylenir', () => {
  const c = chain({ days: { ...run('2027-03-08', 4), ...run('2027-03-15', 1) } });
  expect(say(c, '2027-03-18')).toEqual(['2027-03-18', 'Halkana 3 gün kaldı', 'Yürüyüş. 1 boş günün var.']);
  expect(say({ ...c, why: 'Kafam açılsın' }, '2027-03-18')).toEqual(['2027-03-18', 'Halkana 3 gün kaldı', 'Yürüyüş. “Kafam açılsın”']);
});
test('yedi günün hiçbirinde bozuk cümle yok', () => {
  for (let goal = 1; goal <= 7; goal++) for (let n = 0; n < goal; n++) for (const quit of [true, false])
    for (let i = n; i < 7; i++) for (const r of planReminders([chain({ goal: goal as Chain['goal'], quit, days: run('2027-03-15', n) })], atLocalTime(MON + i * DAY, '08:00'), MON + i * DAY)) expect(r.title + r.body).not.toMatch(/undefined|null|NaN/);
});

const istek = (n: number, s = 19) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`i${i}`, { g: toISO(MON - i * DAY), s, n: 'yemek', son: 'gecti', z: 1 }]));
const gecer = (o: object = {}, tek: object = {}) => ({ tek: { birak: { g: '2027-02-01', z: 1 }, haber: { d: 1, z: 1 }, ...tek }, istek: istek(6), zor: { yemek: { sec: true, plan: 'Masadan kalkarım', z: 1 } }, ...o });
const hour = (g: unknown, time: string, sent?: Record<string, string>) => hardHour(g, sent, atLocalTime(MON, time), 'https://x/');

test('zor saatten on beş dakika önce, bir kez, kendi planıyla', () => {
  expect(hour(gecer(), '17:47')).toMatchObject({ key: '2027-03-15-zor', topic: 'zor', body: { title: 'Zor saatin yaklaşıyor', body: 'Yemek sonrası: Masadan kalkarım', url: 'https://x/gecer/' } });
  expect(hour(gecer(), '17:40')).toBeNull();
  expect(hour(gecer(), '18:05')).toBeNull();
  expect(hour(gecer(), '17:47', { '2027-03-15-zor': 'x' })).toBeNull();
  expect(hour(gecer({ zor: {} }), '17:47')?.body.body).toBe('Canın çekerse “Canım çekti”ye dokun.');
});
test('açılmadıysa, bırakma günü gelmediyse ya da hafta sakinse gelmez', () => {
  expect(hour(gecer({}, { haber: { d: 0, z: 2 } }), '17:47')).toBeNull();
  expect(hour(gecer({}, { haber: undefined }), '17:47')).toBeNull();
  expect(hour(gecer({}, { birak: { g: '2027-03-20', z: 1 } }), '17:47')).toBeNull();
  expect(hour(gecer({ istek: istek(3) }), '17:47')).toBeNull();
  for (const bozuk of [undefined, null, 'x', {}, { tek: 3 }]) expect(hour(bozuk, '17:47')).toBeNull();
});
