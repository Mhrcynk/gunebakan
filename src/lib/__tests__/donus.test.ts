/** Dönüş halkası: uzun aradan sonra hafta ortasında dönene kapanabilecek bir halka */
import { zincirBilgisi } from '../../../ortak/bag';
import { donusFarki, donusle, isaretle } from '../../../ortak/donus';
import { emptyState, reduce, restore } from '@/state/model';
import { mergeChains } from '../backup';
import { DAY, type Day, toDay, toISO, WEEK } from '../calendar';
import { BLANK, type Chain, countIn, daysIn, goalOf, isClosed, isReturn, slips, statusText, weekLine, withReturn } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { planReminders } from '../reminders';
import { chainOf, closedIn, type GroupDoc, mySide, onlyWork, sideOf } from '../together';
import { widgetTimeline } from '../widgetData';

const kitap = jest.requireActual('../../../public/kitap/kayit.js');
const dilegel = jest.requireActual('../../../public/ingilizce/kayit.js');
/** Son işaret 28 Mart, bu hafta 5 Nisan'da başlıyor */
const MON = toDay('2027-04-05');
const [FRI, SAT, SUN] = [MON + 4 * DAY, MON + 5 * DAY, MON + 6 * DAY];
const on = (...d: string[]) => Object.fromEntries(d.map((k) => [k, 1 as const]));
const chain = (over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap oku', time: '20:00', goal: 5, start: '2027-01-04', days: on('2027-03-22', '2027-03-23', '2027-03-28'), ...over });
const seen = (c: Chain, d: Day) => [goalOf(withReturn(c, d), MON), daysIn(withReturn(c, d), MON)];
const mark = (c: Chain, ...d: Day[]) => d.reduce((x, t) => isaretle(x, { [toISO(t)]: 1 }), c);
const me = { ad: 'Ben', resim: '' };

describe('halka ne zaman kısalır', () => {
  test('kalan gün hedefe yetmiyorsa kalan gün kadar olur, her gün yeniden hesaplanır', () => {
    expect([MON, MON + DAY, MON + 2 * DAY, FRI, SAT, SUN].map((d) => seen(chain(), d)[0])).toEqual([5, 5, 5, 3, 2, 5]);
    expect(seen(chain(), FRI)).toEqual([3, 3]);
  });
  test('ara verilmediyse, haftada işaret varsa ya da hedef hâlâ tutuyorsa değişmez', () => {
    expect(seen(chain({ days: on('2027-04-02') }), FRI)[0]).toBe(5);
    expect(seen(chain({ days: on('2027-03-22', '2027-04-06') }), FRI)[0]).toBe(5);
    expect(withReturn(chain({ goal: 3 }), FRI).donus).toBeUndefined();
    expect(seen(chain({ days: {} }), FRI)[0]).toBe(5);
  });
  test('biten ve arşivlenen zincirde olmaz, her gün hedefinde ve bırakmada olur', () => {
    expect(withReturn(chain({ archived: true }), FRI).donus).toBeUndefined();
    expect(withReturn(chain({ weeks: 13 }), FRI).donus).toBeUndefined();
    expect(seen(chain({ goal: 7, quit: true }), FRI)[0]).toBe(3);
  });
  test('iş günü zincirinde yalnızca iş günleri sayılır, hafta sonu olmaz', () => {
    const c = chain({ is: { '2000-01-03': 1 }, izin: {}, days: on('2027-03-22', '2027-03-23') });
    expect(seen(c, MON + 3 * DAY)).toEqual([2, 2]);
    expect([FRI, SAT].map((d) => withReturn(c, d).donus)).toEqual([undefined, undefined]);
  });
});

describe('işaretlenince', () => {
  test('kayda geçer, kalan günler yapılınca kapanır ve bir daha açılmaz', () => {
    const one = mark(chain(), FRI);
    expect(one.donus).toEqual({ '2027-04-05': 3 });
    expect([slips(one, MON, FRI), isClosed(one, MON), isReturn(one, MON)]).toEqual([false, false, true]);
    const all = mark(one, SAT, SUN);
    expect(isClosed(all, MON)).toBe(true);
    // Aradaki unutulan günler sonradan işaretlense de kazanılan ışın geri alınmaz
    expect(isClosed(mark(all, MON - 4 * DAY, MON - 3 * DAY), MON)).toBe(true);
  });
  test('tek işaret geri alınınca kısa halka da gider, ikinci işaret geri alınınca durur', () => {
    const two = mark(chain(), FRI, SAT);
    expect(isaretle(two, { '2027-04-10': null }).donus).toEqual({ '2027-04-05': 3 });
    expect(isaretle(two, { '2027-04-10': null, '2027-04-09': 0 }).donus).toBeUndefined();
  });
  test('aynı zincirde dört haftada bir kezden sık olmaz', () => {
    const once = mark(chain(), FRI, SAT, SUN);
    const later = (weeks: number) => withReturn(once, FRI + weeks * WEEK).donus?.[toISO(MON + weeks * WEEK)];
    expect([2, 3, 4, 5].map(later)).toEqual([undefined, undefined, 3, 3]);
  });
  test('eski haftaya sonradan konan işaret halkayı kısaltmaz, bu haftaninki kısaltır', () => {
    const s = { ...emptyState(FRI), chains: [chain()] };
    expect(reduce(s, { type: 'mark', id: 'k', day: toISO(FRI), mark: 1, today: MON + WEEK }).chains[0].donus).toBeUndefined();
    expect(reduce(s, { type: 'mark', id: 'k', day: toISO(FRI), mark: 1, today: SAT }).chains[0].donus).toEqual({ '2027-04-05': 3 });
    // Bildirimden, ana ekran kutusundan ve yan uygulamadan gelen işaret o gün konmuştur
    expect(reduce(s, { type: 'merge', marks: [{ id: 'k', day: toISO(FRI) }] }).chains[0].donus).toEqual({ '2027-04-05': 3 });
    expect(reduce(s, { type: 'sister', giden: { k: { [toISO(SAT)]: 1, [toISO(FRI)]: 1 } } }).chains[0].donus).toEqual({ '2027-04-05': 3 });
  });
});

describe('söylenen', () => {
  test('kutu ve zincir ekranı aynı sözü söyler', () => {
    const c = withReturn(chain(), FRI);
    expect([weekLine(c, MON, FRI), statusText(c, MON, FRI)]).toEqual(['3 gün yap, kapansın', '3 gün yap, kapansın']);
    expect(weekLine(withReturn(chain({ quit: true }), FRI), MON, FRI)).toBe('3 gün diren, kapansın');
    // Kalan günlerin hepsi zaten istenir, "hepsi gerek" diye sıkıştırmaz
    expect(weekLine(mark(chain(), FRI), MON, FRI)).toBe('1 gün oldu, 2 kaldı');
  });
  test('hatırlatma da kısa halkayı bilir', () => {
    const r = planReminders([mark(chain(), FRI, SAT)], new Date(2027, 3, 11, 9), SUN)[0];
    expect([r.kind, r.body]).toEqual(['day', '2 gün oldu, bugün yaparsan halka kapanır.']);
  });
  test('ana ekran kutusu her gün için kendi hesabını yapar', () => {
    expect(widgetTimeline([chain()], FRI).slice(0, 4).map((x) => x.props.rings[0].goal)).toEqual([3, 2, 5, 5]);
  });
});

describe('her yerde aynı', () => {
  test('arkadaş o haftanın halkasını kapanmış görür, ortak kayda yeni alan yazılmaz', () => {
    const c = mark(chain({ past: { '2027-02-01': 4 } }), FRI, SAT, SUN);
    const side = sideOf(c, me, '2027-01-04');
    expect(Object.keys(side).sort()).toEqual(['ad', 'bas', 'birakma', 'gecmis', 'gir', 'gunler', 'hedef', 'resim', 'zincir']);
    const his = chainOf(side)!;
    expect(closedIn(his, MON)).toBe(true);
    for (let w = toDay('2027-01-04'); w < MON + 4 * WEEK; w += WEEK) expect([toISO(w), goalOf(his, w)]).toEqual([toISO(w), goalOf(c, w)]);
  });
  test('eski sürüm kısa haftayı silerse yalnızca o fark tanınır', () => {
    const c = mark(chain(), FRI);
    const side = sideOf(c, me, '2027-01-04');
    const old = { ...side, gecmis: {} };
    expect([onlyWork(side, old, true), onlyWork(side, { ...old, gunler: {} }, true), onlyWork(side, old)]).toEqual([true, false, false]);
    expect(mySide(c, me, { kisiler: ['a'], k: { a: old }, ilk: '2027-01-04' } as unknown as GroupDoc, 'a').gecmis).toEqual({ '2027-04-05': 5, '2027-04-12': 3 });
  });
  test('yan uygulamanın halkası da kısalır, işareti hesaba kısa haftayla birlikte yazar', () => {
    const z = zincirBilgisi(chain(), toISO(FRI));
    expect([z.hafta, z.donus]).toEqual([5, { '2027-04-05': 3 }]);
    expect(kitap.halka({ ...kitap.bos(), tek: { zincir: z } }, toISO(FRI)).hedef).toBe(3);
    expect(dilegel.halka({ ...dilegel.bos(), ayar: { zincir: z } }, toISO(FRI)).hedef).toBe(3);
    // Sonraki hafta internet olmasa da halka eski boyuna döner
    expect(kitap.halka({ ...kitap.bos(), tek: { zincir: z } }, toISO(FRI + WEEK)).hedef).toBe(5);
    expect(donusFarki(chain(), { '2027-04-09': 1 })).toEqual({ '2027-04-05': 3 });
    expect(donusFarki(mark(chain(), FRI), { '2027-04-09': 0 })).toEqual({ '2027-04-05': 0 });
    expect(donusFarki(chain(), { '2027-04-05': 1 })).toBeNull();
  });
  test('hesap, cihaz ve yedek alanı korur; içinde işaret olmayan ya da bozuk satır atılır', () => {
    const c = mark(chain(), FRI);
    const s = { ...emptyState(FRI), chains: [c] };
    expect(fromTree(toTree(s), s, FRI).chains[0].donus).toEqual({ '2027-04-05': 3 });
    expect(restore(JSON.stringify({ ...s, chains: [{ ...c, donus: { ...c.donus, '2027-03-01': 3, x: 2, '2027-03-22': 9 } }] }), FRI).chains[0].donus).toEqual({ '2027-04-05': 3 });
    expect(mergeChains([chain()], [c])[0].donus).toEqual({ '2027-04-05': 3 });
  });
  test('gösterim kaydı değiştirmez: değişmeyen zincir aynı nesnedir', () => {
    const c = chain();
    expect(donusle(c, MON)).toBe(c);
    expect(c.donus).toBeUndefined();
    expect(countIn(withReturn(c, FRI), MON)).toBe(0);
  });
});
