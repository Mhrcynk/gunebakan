import { DAY, toDay, toISO, WEEK } from '../calendar';
import { BLANK, Chain, freeDays, isAway, isComeback, nextNudge, nightAsk, slips, statusText } from '../chains';
import { type Account, due, keyOf, payloadOf } from '../dispatch';
import { ALL_ON, planReminders, planSummaries } from '../reminders';
import { friendLine } from '../together';
import { homeTip } from '../tips';

const MON = toDay('2027-03-15');
const on = (...d: string[]) => Object.fromEntries(d.map((k) => [`2027-03-${k}`, 1 as const]));
const chain = (over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yürüyüş', time: '20:00', start: '2027-03-01', ...over });
const at = (iso: string, h = 6, m = 0) => { const [y, mo, d] = iso.split('-').map(Number); return new Date(y, mo - 1, d, h, m); };
const SEEN = { year: 2027, sunday: null, comeback: {} };

describe('kapanamayacak halka', () => {
  test('kalan gün yetmiyorsa sayı söz vermez', () => {
    const c = chain({ goal: 7, days: on('15', '16') });
    expect(slips(c, MON, MON + 2 * DAY)).toBe(false);
    expect(statusText(c, MON, MON + 2 * DAY)).toBe('2 gün oldu, 5 kaldı');
    expect(slips(c, MON, MON + 3 * DAY)).toBe(true);
    expect(statusText(c, MON, MON + 6 * DAY)).toBe('2 gün oldu, yarım kalacak');
    expect(statusText(chain({ goal: 5 }), MON, MON + 3 * DAY)).toBe('Bu halka yarım kalacak');
  });
  test('bugün işaretliyse bugün kalan sayılmaz, daha başlamamış günler de sayılmaz', () => {
    expect(freeDays(chain({ days: on('17') }), MON, MON + 2 * DAY)).toBe(4);
    expect(freeDays(chain({ start: '2027-03-19' }), MON, MON)).toBe(3);
    expect(freeDays(chain(), MON - WEEK, MON)).toBe(0);
    expect(slips(chain({ goal: 7, start: '2027-03-19' }), MON, MON)).toBe(false);
  });
  test('kapanan halka yarım kalmaz', () => expect(slips(chain({ goal: 2, days: on('15', '16') }), MON, MON + 6 * DAY)).toBe(false));
  test('arkadaşın satırı da söz vermez', () => {
    const c = chain({ goal: 7, days: on('15', '19') });
    expect(friendLine(c, MON, MON + 4 * DAY)).toBe('bugün yaptı');
    expect(friendLine(c, MON, MON + 5 * DAY)).toBe('2 gün oldu');
  });
  test('hatırlatma parça vaat etmez, günün sayıldığını söyler', () => {
    const r = planReminders([chain({ goal: 7, days: on('15', '16') })], at('2027-03-20'), MON + 5 * DAY)[0];
    expect(r).toMatchObject({ day: '2027-03-20', kind: 'day', title: 'Yürüyüş', body: 'Halka yarım kalsa da bugün sayılır.' });
  });
});

describe('ara vermek hedefe göre ölçülür', () => {
  test('halkasını her hafta kapatan hiçbir hedefte ara vermiş sayılmaz', () => {
    for (let goal = 1; goal <= 7; goal++) {
      // En uzun boşluk: bir hafta ilk günler, sonraki hafta son günler
      const days: Record<string, 1> = {};
      for (let i = 0; i < goal; i++) { days[toISO(MON + i * DAY)] = 1; days[toISO(MON + WEEK + (6 - i) * DAY)] = 1; }
      for (let d = MON + goal * DAY; d < MON + 2 * WEEK; d += DAY) expect(isAway(chain({ goal: goal as Chain['goal'], days: Object.fromEntries(Object.entries(days).filter(([k]) => toDay(k) < d)) }), d)).toBe(false);
    }
  });
  test('sık hedefte bir haftadan uzun boşluk aradır', () => {
    const c = chain({ goal: 4, days: on('10') });
    expect(isComeback(c, toDay('2027-03-17'))).toBe(false);
    expect(isComeback(c, toDay('2027-03-18'))).toBe(true);
  });
  test('haftada bir günlük zincire dönüş kartı çıkmaz, hatırlatma hafta boyunca gelir', () => {
    const c = chain({ goal: 1, days: on('01', '08') });
    expect(nextNudge([c], { ...SEEN, sunday: '2027-03-08' }, at('2027-03-16', 12), MON + DAY)).toBeNull();
    const plan = planReminders([c], at('2027-03-15'), MON);
    expect(plan.slice(0, 6).map((r) => r.day)).toEqual(['2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18', '2027-03-19', '2027-03-20']);
    expect(plan.slice(0, 6).every((r) => r.kind !== 'comeback')).toBe(true);
  });
  test('ara veren zincir yalnızca pazartesi çağırır, süren zincir her gün hatırlatır', () => {
    const plan = planReminders([chain({ id: 'x', time: '09:00', days: on('02') }), chain({ id: 'y', time: '21:00', goal: 7, days: on('17') })], at('2027-03-18'), MON + 3 * DAY);
    expect(plan.filter((r) => r.chainId === 'x').map((r) => [r.day, r.kind])).toEqual([['2027-03-22', 'comeback'], ['2027-03-29', 'comeback']]);
    expect(plan.filter((r) => r.chainId === 'y').length).toBeGreaterThan(7);
  });
});

describe('her zincir kendi saatinde', () => {
  const three = [chain({ id: 'a', name: 'Sabah yürüyüşü', time: '08:00', goal: 7 }), chain({ id: 'b', name: 'Öğle okuması', time: '13:00', goal: 7 }), chain({ id: 'c', name: 'Sigara', quit: true, time: '21:30', goal: 7 })].map((c) => ({ ...c, days: on('17') }));
  test('üç saat, üç hatırlatma', () => {
    const day = planReminders(three, at('2027-03-18'), MON + 3 * DAY).filter((r) => r.day === '2027-03-18');
    expect(day.map((r) => [r.chainId, r.at.getHours(), r.at.getMinutes()])).toEqual([['a', 8, 0], ['b', 13, 0], ['c', 21, 30]]);
    expect(new Set(day.map(keyOf)).size).toBe(3);
  });
  test('aynı saattekiler tek bildirimde birleşir, hangisi olduğu belli olmayan düğme konmaz', () => {
    const same = three.map((c) => ({ ...c, time: '20:00' }));
    const day = planReminders(same, at('2027-03-18'), MON + 3 * DAY).filter((r) => r.day === '2027-03-18');
    expect(day).toHaveLength(1);
    expect(day[0]).toMatchObject({ chainId: '', title: '3 zincirin bugünü bekliyor', body: 'Sabah yürüyüşü, Öğle okuması ve Sigara.' });
    expect(payloadOf(day[0], 'https://x/')).toMatchObject({ url: 'https://x/', actions: [] });
  });
  test('birleşen bildirimde kendine bırakılan satır kaybolmaz', () => {
    const [a, b] = three.map((c) => ({ ...c, time: '20:00' }));
    const r = planReminders([{ ...a, next: { '2027-03-17': 'Ayakkabı kapıda' } }, b], at('2027-03-18'), MON + 3 * DAY)[0];
    expect(r.body).toBe('Sabah yürüyüşü: Ayakkabı kapıda\nÖğle okuması');
  });
  test('gönderilen saat yeniden gitmez, öteki saat gider', () => {
    const now = at('2027-03-18', 13, 5);
    const a: Account = { chains: Object.fromEntries(three.map((c) => [c.id, c])), gonderilen: { '2027-03-18-daily-0800': '2027-03-18T08:00:00Z' } };
    expect(due(a, now, 0).map(keyOf)).toEqual(['2027-03-18-daily-1300']);
  });
});

describe('pazar özeti önce yapılanı söyler', () => {
  const sum = (cs: Chain[]) => planSummaries(cs, at('2027-03-18'), MON + 3 * DAY)[0];
  test('beş gün yapan beş gün okur', () => expect(sum([chain({ goal: 7, days: on('15', '16', '18', '19', '20') })])).toMatchObject({ title: 'Bu hafta 5 gün', body: 'Yürüyüş. Bugün de sayılır. Yarın yeni halka.' }));
  test('bugün yapınca kapanacaksa onu söyler', () => expect(sum([chain({ goal: 4, days: on('15', '16', '17') })])).toMatchObject({ title: 'Bu hafta 3 gün', body: 'Yürüyüş. Bugün de yaparsan halka kapanır.' }));
  test('boş hafta suçlamaz', () => expect(sum([chain()])).toMatchObject({ title: 'Yarın yeni halka', body: 'Yürüyüş bu hafta boş kaldı, öyle kalsın.' }));
  test('birkaç zincir', () => expect(sum([chain({ goal: 1, days: on('15') }), chain({ id: 'b', days: on('16', '17') })])).toMatchObject({ title: '1 halkan kapandı', body: '2 zincirde toplam 3 gün. Yarın yeni halkalar.' }));
  test('hepsi kapandıysa', () => expect(sum([chain({ goal: 1, days: on('15') })])).toMatchObject({ title: 'Bu haftanın halkası kapandı' }));
  test('kapatılınca gelmez', () => expect(planSummaries([chain()], at('2027-03-18'), MON, { ...ALL_ON, weekly: false })).toEqual([]));
});

describe('gece payı', () => {
  const now = (h: number, m = 0) => at('2027-03-18', h, m);
  const T = MON + 3 * DAY;
  test('dörde kadar dün boşsa sorulur', () => {
    expect(nightAsk(chain(), now(0, 30), T)).toBe(true);
    expect(nightAsk(chain(), now(3, 59), T)).toBe(true);
    expect(nightAsk(chain(), now(4), T)).toBe(false);
  });
  test('dün ya da bugün işaretliyse, zincir bugün başladıysa sorulmaz', () => {
    expect(nightAsk(chain({ days: on('17') }), now(1), T)).toBe(false);
    expect(nightAsk(chain({ days: on('18') }), now(1), T)).toBe(false);
    expect(nightAsk(chain({ start: '2027-03-18' }), now(1), T)).toBe(false);
  });
});

test('giriş yapmayana kaydın gidebileceği iki kez söylenir: ilk günden sonra ve ilk halka kapanınca', () => {
  const base = { seen: SEEN, today: MON, install: false, out: true };
  const first = [chain({ days: on('01') })];
  const closed = [chain({ days: on('01', '02', '03', '04') })];
  expect(homeTip({ ...base, chains: first })).toEqual({ id: 'giris' });
  expect(homeTip({ ...base, chains: first, seen: { ...SEEN, tips: { giris: 1 } } })).toBeNull();
  expect(homeTip({ ...base, chains: closed, seen: { ...SEEN, tips: { giris: 1 } } })).toEqual({ id: 'guven' });
  expect(homeTip({ ...base, chains: closed, seen: { ...SEEN, tips: { giris: 1, guven: 1 } } })).toMatchObject({ id: 'uc' });
  // Safari'de ana ekran ipucunu kapatan da uyarıyı görür
  expect(homeTip({ ...base, install: true, chains: first, seen: { ...SEEN, tips: { kur: 1 } } })).toEqual({ id: 'giris' });
});
