/** Zincirin ucunda: sayma, tek başına ve birlikte, günü, bildirimi ve Firebase kuralları */
import { emptyState, reduce, restore } from '@/state/model';
import { type Aim, aimLine, aimState, aimWeek, carry, closedFor, doneList, firstCounted, isNewlyReady, kept, mostFor, readAim, seenKey } from '../aim';
import { toDay, toISO } from '../calendar';
import type { Chain } from '../chains';
import { diff, fromTree, toTree } from '../cloudDoc';
import { due, keyOf, payloadOf } from '../dispatch';
import { newsFor, topicOf } from '../friendNews';
import { allows, Ask } from '../testing/rules';
import { type Bond, type GroupDoc, groupIn, newGroup, sideOf } from '../together';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const RULES = readFileSync('firestore.rules', 'utf8');
const today = toDay('2027-03-10');
const now = Date.UTC(2027, 2, 10, 12);
const week = (mon: string, n: number) => Array.from({ length: n }, (_, i) => toISO(toDay(mon) + i * 864e5));
const days = (...d: string[][]) => Object.fromEntries(d.flat().map((x) => [x, 1])) as Chain['days'];
const chain = (o: Partial<Chain> = {}): Chain => ({ id: 'a', name: 'Kitap', time: '20:00', why: '', titles: {}, goal: 3, start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...o });
const aim = (o: Partial<Aim> = {}): Aim => ({ id: 'u1', ad: 'Sapanca’da kahvaltı', n: 3, bas: '2027-02-15', ...o });

describe('tek başına', () => {
  const c = chain({ days: days(week('2027-02-08', 3), week('2027-02-15', 3), week('2027-02-22', 1), week('2027-03-01', 4), week('2027-03-08', 2)) });
  test('yazıldığı haftadan sonra kapanan halkalar sayılır, kaçan hafta sıfırlamaz', () => {
    const s = aimState({ ...c, uc: aim() }, null, today)!;
    expect(s).toMatchObject({ done: 2, left: 1, kind: 'going' });
    expect(aimLine(s)).toBe('1 halka kaldı');
    expect(toISO(aimWeek(aim(), c, null, today))).toBe('2027-03-08');
  });
  test('son halka kapanınca zamanı gelir, bir kez gösterilir', () => {
    const d = { ...c, uc: aim(), days: { ...c.days, '2027-03-10': 1 as const } };
    const s = aimState(d, null, today)!;
    expect(s.kind).toBe('ready');
    expect(isNewlyReady(d, s)).toBe(true);
    expect(isNewlyReady({ ...d, ucGordu: seenKey(s.aim) }, s)).toBe(false);
  });
  test('gün seçilince işaret kalksa da kazanılmıştır', () => {
    const at = (gun: string) => aimState({ ...c, uc: aim({ gun }) }, null, today)!;
    expect([at('2027-03-28'), at('2027-03-10'), at('2027-03-07')].map((s) => [s.kind, aimLine(s)])).toEqual([['set', '28 Mart Pazar'], ['today', 'bugün'], ['past', '7 Mart günüydü']]);
  });
  test('bu hafta kapandıysa yeni hedef sıradaki haftadan sayılır', () => {
    expect(toISO(firstCounted(c, null, today))).toBe('2027-03-08');
    expect(toISO(firstCounted({ ...c, days: days(week('2027-03-08', 3)) }, null, today))).toBe('2027-03-15');
  });
  test('yetişmeyecek hafta tahmine girmez', () => {
    // Pazar günü, 2 gün eksik: bu halka kapanamaz
    const sunday = toDay('2027-03-14');
    expect(toISO(aimWeek(aim({ bas: '2027-03-08', n: 1 }), chain({ days: days(week('2027-03-08', 1)) }), null, sunday))).toBe('2027-03-15');
  });
  test('başlamamış zincirde ilk haftadan sayılır', () => {
    const later = chain({ start: '2027-04-05' });
    expect(toISO(firstCounted(later, null, today))).toBe('2027-04-05');
    expect(toISO(aimWeek(aim({ bas: '2027-04-05', n: 2 }), later, null, today))).toBe('2027-04-12');
  });
  test('süreli zincirde hedef zincirden uzun olamaz', () => {
    expect(mostFor(chain({ start: '2027-03-01', weeks: 4 }), null, today)).toBe(3);
    expect(mostFor(chain(), null, today)).toBe(52);
  });
  test('bozuk kayıt yok sayılır', () => {
    for (const bad of [null, {}, 'x', { ...aim(), n: 0 }, { ...aim(), ad: ' ' }, { ...aim(), bas: 'dün' }]) expect(readAim(bad)).toBeNull();
    expect(readAim({ ...aim(), gun: 'x', on: -2 })).toEqual(aim());
  });
});

const me = { ad: 'Deniz Kaya', resim: 'cizim:dag' };
const her = { ad: 'Elif Demir', resim: 'cizim:ay' };
const FEB = '2027-02-15';
const mine = chain({ days: days(week('2027-02-15', 3), week('2027-02-22', 3), week('2027-03-01', 3), week('2027-03-08', 3)) });
const theirs = chain({ goal: 2, days: days(week('2027-02-15', 2), week('2027-02-22', 1), week('2027-03-01', 2), week('2027-03-08', 1)) });
const doc = (o: Partial<GroupDoc> = {}): GroupDoc => ({ ...newGroup('ben', sideOf(mine, me, FEB), [], toDay(FEB), now), kisiler: ['ben', 'elif'], k: { ben: sideOf(mine, me, FEB), elif: sideOf(theirs, her, FEB) }, uc: aim(), ...o });

describe('birlikte', () => {
  const g = (o?: Partial<GroupDoc>, uid = 'ben') => groupIn('k', doc(o), uid)!;
  test('herkesin kapattığı haftalar sayılır, iki taraf da aynı sayıyı görür', () => {
    expect(closedFor(aim(), mine, g(), today)).toBe(2);
    expect(closedFor(aim(), theirs, g({}, 'elif'), today)).toBe(2);
    expect(aimState({ ...mine, uc: aim({ id: 'benim' }) }, g(), today)?.aim.id).toBe('u1');
  });
  test('ara veren saymayı durdurmaz, kendi gözünden de öyledir', () => {
    const quiet = chain({ goal: 2, days: days(week('2027-02-01', 2)) });
    const d = doc({ k: { ben: sideOf(mine, me, FEB), elif: sideOf(quiet, her, FEB) } });
    // İlk iki hafta beklenir, üçüncü sessiz haftada ara vermiş sayılır
    expect(closedFor(aim(), mine, groupIn('k', d, 'ben')!, today)).toBe(2);
    expect(closedFor(aim(), quiet, groupIn('k', d, 'elif')!, today)).toBe(2);
  });
  test('kayıt gelmeden hedef görünmez, kendi hedefi karışmaz', () => expect(aimState({ ...mine, uc: aim(), ortak: { kod: 'k' } }, null, today)).toBeNull());
  test('tek başınayken yazılan hedef taşınınca kapanan halkalar sayılı kalır', () => {
    const moved = carry(aim({ n: 6 }), mine, null, today);
    expect(moved).toMatchObject({ id: 'u1', n: 6, on: 4, bas: '2027-03-15' });
    const fresh = { ...newGroup('ben', sideOf(mine, me, '2027-03-08'), ['elif'], today, now), uc: moved };
    expect(closedFor(moved, mine, groupIn('k', fresh, 'ben')!, today)).toBe(4);
  });
  test('birliktelik bitince hedef kişide kalır: kazanılan olduğu gibi, yarım kalan sayımıyla', () => {
    const s = aimState(mine, g({ uc: aim({ n: 6 }) }), today)!;
    const left = kept(mine, g({ uc: aim({ n: 6 }) }), today)!;
    // Kapanan halkalar sayılı kalır; ötekini bekleyen bu hafta artık yalnız kendi günleriyle kapanır
    expect(aimState({ ...mine, uc: left }, null, today)).toMatchObject({ done: s.done + 1, left: s.left - 1, kind: 'going' });
    const ready = kept(mine, g({ uc: aim({ n: 2 }) }), today)!;
    expect(aimState({ ...mine, uc: ready }, null, today)?.kind).toBe('ready');
    expect(kept(mine, g({ uc: null }), today)).toBeNull();
  });
});

test('hedef, yapılanlar ve görülen an kaydedilir, hesaba gider ve geri gelir', () => {
  let s = { ...emptyState(today), chains: [chain()] };
  s = reduce(s, { type: 'aim', id: 'a', aim: aim({ gun: '2027-03-28' }) });
  s = reduce(s, { type: 'sawAim', id: 'a', key: 'u1' });
  expect(fromTree(toTree(s), s, today).chains[0]).toMatchObject({ uc: aim({ gun: '2027-03-28' }), ucGordu: 'u1' });
  // Yenisi yazılınca eskisinin günü kalmaz
  const next = reduce(s, { type: 'aim', id: 'a', aim: aim({ id: 'u2' }) });
  expect(JSON.stringify(Object.keys((diff(toTree(s), toTree(next))!.chains as Record<string, { uc: object }>).a.uc))).toContain('gun');
  const did = reduce(s, { type: 'did', id: 'a', key: 'u1', done: { ad: 'Sapanca’da kahvaltı', n: 3, gun: '2027-03-28' } });
  expect(did.chains[0].uc).toBeUndefined();
  expect(doneList(restore(JSON.stringify(did), today).chains[0])).toEqual([{ id: 'u1', ad: 'Sapanca’da kahvaltı', n: 3, gun: '2027-03-28' }]);
});

describe('bildirim', () => {
  const at = (iso: string, h: number, m = 0) => { const [y, mo, d] = iso.split('-').map(Number); return new Date(y, mo - 1, d, h, m); };
  test('tek başına: o sabah bir kez, biten zincirde de', () => {
    const a = { chains: { a: chain({ archived: true, uc: aim({ gun: '2027-03-28' }) }) } };
    expect(due(a, at('2027-03-28', 8, 55), 0)).toEqual([]);
    const [r] = due(a, at('2027-03-28', 9, 4), 0);
    expect(keyOf(r)).toBe('2027-03-28-aim-u1');
    expect(payloadOf(r, 'B/')).toMatchObject({ title: 'Bugün: Sapanca’da kahvaltı', url: 'B/?uc=a', actions: [] });
    expect(due({ ...a, gonderilen: { [keyOf(r)]: 'x' } }, at('2027-03-28', 9, 9), 0)).toEqual([]);
    // Birlikteyken buradan gitmez
    expect(due({ chains: { a: chain({ archived: true, uc: aim({ gun: '2027-03-28' }), ortak: { kod: 'k' } }) } }, at('2027-03-28', 9, 4), 0)).toEqual([]);
  });
  const account = (o: Partial<Chain> = {}) => ({ chains: { a: { ...mine, ortak: { kod: 'k', kisi: { elif: her.ad }, hafta: '2027-03-01' }, ...o } } });
  const friends = { f: { kisiler: ['ben', 'elif'], acan: 'elif', bitis: 0, ilk: FEB, k: { ben: me, elif: her } } as Bond };
  const news = (d: GroupDoc, when: Date, o?: Partial<Chain>) => newsFor('ben', account(o), friends, { k: d }, when).map((n) => [n.key, n.title]);
  test('birlikte: gün seçilince, o sabah ve zamanı gelince', () => {
    const set = doc({ uc: aim({ gun: '2027-03-28' }) });
    expect(news(set, at('2027-03-20', 12))).toEqual([['gun-u1-2027-03-28', 'Gün belli: 28 Mart Pazar']]);
    expect(news(set, at('2027-03-20', 12), { ucGordu: 'u1~2027-03-28' })).toEqual([]);
    expect(news(set, at('2027-03-28', 8, 30))).toEqual([]);
    expect(news(set, at('2027-03-28', 9, 1))).toEqual([['2027-03-28-aim-u1', 'Bugün: Sapanca’da kahvaltı']]);
    const all = doc({ uc: aim({ n: 3 }), k: { ben: sideOf(mine, me, FEB), elif: sideOf(chain({ goal: 2, days: { ...theirs.days, '2027-03-09': 1 } }), her, FEB) } });
    expect(news(all, at('2027-03-10', 12))).toEqual([['halka-k-2027-03-08', 'Zamanı geldi']]);
  });
  test('konu 32 harfi geçmez, arkadaş haberiyle karışmaz', () => {
    expect(topicOf('2027-03-28-aim-u1')).toBe('u-u1');
    expect(topicOf(`gun-${'x'.repeat(20)}-2027-03-28`).length).toBeLessThanOrEqual(32);
  });
});

describe('kurallar', () => {
  const ask = (a: Partial<Ask>) => allows(RULES, { op: 'update', path: 'birlikte/k', uid: 'elif', before: doc({ yapilan: { eski: { ad: 'Sinema', n: 4, gun: '2027-01-31' } } }) as never, now, ...a } as Ask);
  const base = doc({ yapilan: { eski: { ad: 'Sinema', n: 4, gun: '2027-01-31' } } });
  const to = (o: Partial<GroupDoc>) => ({ after: { ...base, ...o } as never });
  test('zincirin ucunu içindekilerin hepsi yazar, dışarıdan kimse yazamaz', () => {
    expect(ask(to({ uc: aim({ ad: 'Piknik' }) }))).toBe(true);
    expect(ask(to({ uc: aim({ gun: '2027-03-28', on: 2 }) }))).toBe(true);
    expect(ask(to({ uc: null }))).toBe(true);
    expect(ask({ uid: 'baskasi', ...to({ uc: null }) })).toBe(false);
    expect(ask({ uid: null, ...to({ uc: null }) })).toBe(false);
  });
  test('hiç yazılmamış kayda da yazılır', () => {
    const { uc: _u, yapilan: _y, ...bare } = base;
    expect(ask({ before: bare as never, after: { ...bare, uc: aim() } as never })).toBe(true);
    expect(ask({ before: bare as never, after: { ...bare, uc: null, yapilan: { u1: { ad: 'x', n: 1, gun: '2027-03-28' } } } as never })).toBe(true);
  });
  test('bozuk hedef, silinen yapılan ve başkasının tarafı geçmez', () => {
    for (const bad of [{ ad: '' }, { ad: 'x'.repeat(61) }, { n: 0 }, { n: 99 }, { bas: 'x' }, { fazla: 1 } as never]) expect(ask(to({ uc: { ...aim(), ...bad } }))).toBe(false);
    expect(ask(to({ uc: null, yapilan: { ...base.yapilan, u1: { ad: 'x', n: 1, gun: '2027-03-28' } } }))).toBe(true);
    expect(ask(to({ yapilan: {} }))).toBe(false);
    expect(ask(to({ uc: null, k: { ...base.k, ben: { ...base.k.ben, ad: 'Başka' } } }))).toBe(false);
  });
  test('hedef varken kendi günlerini yazmak sürer', () => expect(ask(to({ k: { ...base.k, elif: { ...base.k.elif, gunler: {} } } }))).toBe(true));
  test('en çok dört kişi, eski kalabalık grup sürer ama büyüyemez', () => {
    const five = { ...base, kisiler: ['ben', 'elif', 'c', 'd', 'e'], cagrilan: ['f'] };
    expect(ask({ before: five as never, after: { ...five, k: { ...five.k, elif: { ...five.k.elif, ad: 'Elif' } } } as never })).toBe(true);
    expect(ask({ uid: 'ben', before: five as never, after: { ...five, cagrilan: [] } as never })).toBe(true);
    expect(ask({ uid: 'ben', before: five as never, after: { ...five, cagrilan: ['f', 'g'] } as never })).toBe(false);
    expect(ask({ uid: 'ben', ...to({ cagrilan: ['c', 'd'] }) })).toBe(true);
    expect(ask({ uid: 'ben', ...to({ cagrilan: ['c', 'd', 'e'] }) })).toBe(false);
  });
});
