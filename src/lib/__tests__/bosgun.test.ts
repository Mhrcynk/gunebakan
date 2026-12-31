/** Boş günün: halka kaçmadan önce haber veren söz */
import { bosGun, haftaSozu } from '../../../ortak/bosgun';
import { dilIle } from '../../../ortak/dil';
import { DAY, toDay, toISO } from '../calendar';
import { BLANK, type Chain, needsAll, statusText, weekLine } from '../chains';
import { planReminders } from '../reminders';

const kitap = jest.requireActual('../../../public/kitap/kayit.js');
const dilegel = jest.requireActual('../../../public/ingilizce/kayit.js');
const MON = toDay('2027-04-05');
const day = (i: number) => MON + i * DAY;
/** Haftanın hangi günleri yapıldı, 0 pazartesi */
const did = (...i: number[]) => Object.fromEntries(i.map((k) => [toISO(day(k)), 1 as const]));
const chain = (days: Chain['days'], over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap oku', time: '20:00', goal: 4, start: '2027-01-04', days: { '2027-04-01': 1, '2027-04-03': 1, ...days }, ...over });
const both = (c: Chain, i: number, short = false) => [weekLine(c, MON, day(i), false, short), statusText(c, MON, day(i), short)];

describe('ne zaman söylenir', () => {
  test('bir boş gün kalınca ve hiç kalmayınca, kutuda ve zincir ekranında aynı', () => {
    // Pazartesi ve salı yapıldı, cuma: üç gün var, ikisi gerek
    expect(both(chain(did(0, 1)), 4)).toEqual(['2 gün kaldı, 1 boş günün var', '2 gün kaldı, 1 boş günün var']);
    expect(both(chain(did(0, 1)), 5)).toEqual(['2 gün kaldı, ikisi de gerek', '2 gün kaldı, ikisi de gerek']);
    expect(both(chain(did(0)), 4)).toEqual(['3 gün kaldı, hepsi gerek', '3 gün kaldı, hepsi gerek']);
    expect(both(chain(did(0, 1, 2)), 6)).toEqual(['Bugün yaparsan kapanır', 'Bugün yaparsan kapanır']);
    expect(both(chain(did(0, 1, 5)), 5)).toEqual(['Yarın yaparsan kapanır', 'Yarın yaparsan kapanır']);
    expect(both(chain(did(0, 1, 2), { quit: true }), 6)[0]).toBe('Bugün direnirsen kapanır');
  });
  test('iki ve daha çok boş gün varken eski cümle durur', () => {
    expect(both(chain(did(0, 1)), 3)[0]).toBe('2 gün oldu, 2 kaldı');
    expect(both(chain({}), 0)[0]).toBe('4 gün yap, kapansın');
  });
  test('kapanan, kaçan, geçen, her günlük ve yarıda başlayan haftada söylenmez', () => {
    expect(both(chain(did(0, 1, 2, 3)), 5)[0]).toBe('Halka kapandı');
    expect(both(chain(did(0, 1)), 6)[0]).toBe('2 gün oldu, bugün de sayılır');
    expect(statusText(chain(did(0, 1)), MON, day(7))).toBe('2 günde yarım kaldı');
    expect(both(chain(did(0, 1, 2, 3, 4), { goal: 7 }), 5)[0]).toBe('5 gün oldu, 2 kaldı');
    expect(both(chain({}, { start: '2027-04-09', days: did(4) }), 5)[0]).toBe('1 gün oldu, 2 kaldı');
  });
  test('iş günü zincirinde hafta sonu ve tatil boş gün sayılmaz', () => {
    const c = chain(did(0, 1), { is: { '2000-01-03': 1 }, izin: {} });
    expect([2, 3].map((i) => both(c, i)[0])).toEqual(['2 gün kaldı, 1 boş günün var', '2 gün kaldı, ikisi de gerek']);
    // İzinle kısalan hafta bütün günlerini ister, boş gün zaten yoktur
    expect(both(chain(did(0, 1), { is: { '2000-01-03': 1 }, izin: { '2027-04-08': 1 } }), 2)[0]).toBe('2 gün oldu, 2 kaldı');
  });
  test('kalan günlerin hepsi gerekince günler belirginleşir', () => {
    expect([4, 5, 6].map((i) => needsAll(chain(did(0, 1)), MON, day(i)))).toEqual([false, true, false]);
  });
});

test('dar yerde kısası, iki dilde', () => {
  const l = [{ kaldi: 2, bos: 1 }, { kaldi: 2, bos: 0 }, { kaldi: 3, bos: 0 }, { kaldi: 1, bos: 0, bugun: true }];
  expect(l.map((o) => bosGun({ ...o, kisa: true }))).toEqual(['1 boş günün var', 'İki gün de gerek', '3 günün hepsi gerek', 'Bugün yaparsan kapanır']);
  expect(dilIle('en', () => l.map((o) => bosGun(o)))).toEqual(['2 days to go, 1 to spare', '2 days to go, you need both', '3 days to go, you need all', 'Do it today to close it']);
  expect(dilIle('en', () => l.map((o) => bosGun({ ...o, kisa: true })))).toEqual(['1 day to spare', 'You need both days', 'You need all 3 days', 'Do it today to close it']);
});

test('bildirim ekranla aynı sözü söyler', () => {
  const say = (c: Chain, i: number) => { const r = planReminders([c], new Date(2027, 3, 5 + i, 9), day(i))[0]; return [r.title, r.body]; };
  expect(say(chain(did(0, 1)), 4)).toEqual(['Halkana 2 gün kaldı', 'Kitap oku. 1 boş günün var.']);
  expect(say(chain(did(0, 1)), 5)).toEqual(['Halkana 2 gün kaldı', 'Kitap oku. İki gün de gerek.']);
  expect(say(chain(did(0, 1, 2)), 6)).toEqual(['Halkana 1 gün kaldı', 'Kitap oku. Bugün yaparsan kapanır.']);
});

test('yan uygulamaların halkası da aynı sözü söyler', () => {
  const zincir = { id: 'k', ad: 'Kitap', hafta: 4, bas: '2027-01-04' };
  const gun = Object.fromEntries([0, 1].map((i) => [toISO(day(i)), { d: 1, z: 1 }]));
  const say = (h: { hedef: number; gunler: (number | null)[] }, i: number) => haftaSozu({ ...h, bugun: i });
  for (const i of [3, 4, 5, 6]) {
    const mine = weekLine(chain(did(0, 1)), MON, day(i));
    const said = [say(kitap.halka({ ...kitap.bos(), tek: { zincir }, gun }, toISO(day(i))), i), say(dilegel.halka({ ...dilegel.bos(), hafta: { 1: { n: 0, adim: Object.keys(gun) } }, ayar: { zincir } }, toISO(day(i))), i)];
    expect([i, ...said]).toEqual(i === 4 || i === 5 ? [i, mine, mine] : [i, '', '']);
  }
  const kapali = { '2027-04-10': 1, '2027-04-11': 1, '2027-04-08': 1 };
  expect(say(kitap.halka({ ...kitap.bos(), tek: { zincir: { ...zincir, hafta: 3, kapali } }, gun }, toISO(day(2))), 2)).toBe('1 gün kaldı, 1 boş günün var');
});
