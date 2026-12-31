/** Arkadaşlar ve birlikte yürüyen zincirler: kim neyi görür, grup halkası, birlikte kapanan haftalar ve Firebase kuralları */
import { CIZIMLER, kimlik, resimSec, VARSAYILAN } from '../../../ortak/profil';
import { emptyState, reduce, restore } from '@/state/model';
import { DAY, mondayOf, toDay, toISO, WEEK } from '../calendar';
import { BLANK, statusText, type Chain } from '../chains';
import { diff, fromTree, ownPart, toTree } from '../cloudDoc';
import { allows, Ask } from '../testing/rules';
import { andList, Bond, chainOf, freeChains, friendLine, friendsFrom, GroupDoc, groupIn, groupLine, inviteState, isResting, linksFrom, MOST, mySide, newBond, newGroup, partsOf, roomIn, sameSide, seatsOf, sharedWeeks, shortNames, sideOf, sinceMonth, startsLine, toCelebrate, too, weeksOf, withNames } from '../together';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const RULES = readFileSync('firestore.rules', 'utf8');

const today = toDay('2027-03-10');
const MON = '2027-03-08';
const now = Date.UTC(2027, 2, 10, 12);
const late = now + 8 * 864e5;
const days = (...d: string[]) => Object.fromEntries(d.map((x) => [x, 1])) as Chain['days'];
const chain = (o: Partial<Chain> = {}): Chain => ({ id: 'a', name: 'Kitap', time: '20:00', why: 'telefona bakmamak', titles: {}, goal: 3, start: '2027-01-04', weeks: null, days: {}, notes: { '2027-03-08': 'gizli' }, next: { '2027-03-09': 'gizli' }, lines: { '2027-03-01': 'gizli' }, archived: false, ...o });
const me = { ad: 'Deniz Kaya', resim: 'cizim:dag' };
const her = { ad: 'Elif Demir', resim: 'cizim:ay' };
const him = { ad: 'Mert Aydın', resim: 'cizim:fincan' };
const mine = chain({ days: days('2027-02-02', '2027-03-08', '2027-03-09', '2027-03-10') });
const theirs = chain({ name: 'Akşam okuması', goal: 2, days: days('2027-03-09', '2027-03-10') });
const slow = chain({ goal: 4, days: days('2027-03-09') });
const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
type Raw = Record<string, unknown>;
const raw = (x: unknown) => x as Raw;

/** Deniz başlattı, Elif ve Mert çağrıldı */
const called = () => newGroup('ben', sideOf(mine, me, MON), ['elif', 'mert'], today, now);
const two = (): GroupDoc => ({ ...called(), kisiler: ['ben', 'elif'], cagrilan: ['mert'], k: { ...called().k, elif: sideOf(theirs, her, MON) } });
const three = (): GroupDoc => ({ ...two(), kisiler: ['ben', 'elif', 'mert'], cagrilan: [], k: { ...two().k, mert: sideOf(slow, him, MON) } });
/** Bir önceki sürümün iki kişilik kaydı: gir ve cagrilan yok */
const old = (): GroupDoc => {
  const { cagrilan: _c, ...d } = two();
  return { ...d, k: { ben: sideOf(mine, me, MON, false), elif: sideOf(theirs, her, MON, false) } };
};
const bond = () => newBond('ben', me, today, now);
const friends = (): Bond => ({ ...bond(), kisiler: ['ben', 'elif'], k: { ...bond().k, elif: her } });

test('arkadaşa not, neden, saat ve katılmadan önceki günler gitmez', () => {
  const s = sideOf(chain({ days: mine.days, past: { '2027-02-01': 5 } }), me, MON);
  expect(JSON.stringify(s)).not.toMatch(/gizli|telefona|20:00|2027-0[12]/);
  expect(Object.keys(s.gunler)).toEqual(['2027-03-08', '2027-03-09', '2027-03-10']);
  expect(s).toMatchObject({ bas: MON, gir: MON });
});

test('eski kayda yazarken yeni alan eklenmez, yenisinde katıldığı hafta korunur', () => {
  expect(mySide(mine, me, old(), 'ben')).not.toHaveProperty('gir');
  const p = three();
  p.k.ben.gir = '2027-02-01';
  expect(Object.keys(mySide(mine, me, p, 'ben').gunler)).toContain('2027-02-02');
});

test('grup: katılanlar görünür, çağrılanlar ayrı durur, bozuk kayıt ekranı bozmaz', () => {
  expect(groupIn('k', called(), 'ben')).toMatchObject({ mates: [], called: ['elif', 'mert'], mine: true });
  expect(groupIn('k', three(), 'elif')?.mates.map((m) => m.ad)).toEqual(['Deniz Kaya', 'Mert Aydın']);
  expect(groupIn('k', three(), 'elif')?.mine).toBe(false);
  expect(groupIn('k', three(), 'baskasi')).toBeNull();
  expect(groupIn('k', old(), 'ben')?.mates[0]).toMatchObject({ ad: 'Elif Demir', since: toDay(MON) });
  expect(roomIn(groupIn('k', called(), 'ben')!)).toBe(MOST - 3);
  expect(chainOf({} as never)).toBeNull();
  const broken = three();
  broken.k.elif = { ...broken.k.elif, hedef: 99 as never, resim: 'javascript:alert(1)', gunler: { bozuk: 1 } as never };
  delete (broken.k as Raw).mert;
  expect(groupIn('k', broken, 'ben')?.mates).toMatchObject([{ resim: VARSAYILAN, chain: { goal: 4, days: {} } }]);
});

test('grup halkası: herkesin payı kendi günleriyle dolar', () => {
  const g = groupIn('k', three(), 'ben')!;
  expect(partsOf(mine, me, g, toDay(MON)).map((p) => [p.uid, p.q])).toEqual([['', 1], ['elif', 1], ['mert', 0.25]]);
  // Birlikte olunmayan haftada yalnızca ben varım... o da katılmadan önceyse yokum
  expect(partsOf(mine, me, g, toDay('2027-03-01'))).toEqual([]);
});

test('hafta ancak herkes kapatınca ortak sayılır ve bir kez kutlanır', () => {
  const g3 = groupIn('k', three(), 'ben')!;
  expect(sharedWeeks(mine, g3, today)).toEqual([]);
  const all = three();
  all.k.mert.gunler = days('2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11');
  const g = groupIn('k', all, 'ben')!;
  expect(sharedWeeks(mine, g, today).map(toISO)).toEqual([MON]);
  expect(toCelebrate({ ...mine, ortak: { kod: 'k' } }, g, today)).toBe(toDay(MON));
  expect(toCelebrate({ ...mine, ortak: { kod: 'k', hafta: MON } }, g, today)).toBeNull();
  // Pazar gecesi kapanan hafta pazartesi de kutlanır, daha eskisi kutlanmaz
  expect(toCelebrate(mine, g, today + WEEK)).toBe(toDay(MON));
  expect(toCelebrate(mine, g, today + 2 * WEEK)).toBeNull();
  expect(sharedWeeks(mine, groupIn('k', old(), 'ben')!, today).map(toISO)).toEqual([MON]);
});

test('sonradan katılan önceki haftaları bozmaz', () => {
  const p = three();
  for (const id of ['ben', 'elif']) p.k[id] = { ...p.k[id], gir: '2027-03-01', bas: '2027-03-01', gunler: days('2027-03-01', '2027-03-02', '2027-03-03') };
  const g = groupIn('k', p, 'ben')!;
  const c = { ...mine, days: p.k.ben.gunler };
  expect(weeksOf(c, g, today).map(toISO)).toEqual(['2027-03-01', MON]);
  expect(partsOf(c, me, g, toDay('2027-03-01'))).toHaveLength(2);
  expect(sharedWeeks(c, g, today).map(toISO)).toEqual(['2027-03-01']);
  expect(weeksOf(mine, groupIn('k', called(), 'ben')!, today)).toEqual([]);
});

test('iki hafta sessiz kalan ara verir, halka onsuz kapanır, dönünce payı geri gelir', () => {
  const p = three();
  for (const id of p.kisiler) p.k[id] = { ...p.k[id], gir: '2027-02-15', bas: '2027-02-15' };
  const quiet = (d: Chain['days']) => { p.k.mert.gunler = d; return groupIn('k', p, 'ben')!; };
  // Yalnızca geçen hafta boş: daha ara vermedi
  expect(isResting(quiet(days('2027-02-23')).mates[1].chain, toDay(MON))).toBe(false);
  const g = quiet(days('2027-02-16'));
  expect(friendLine(g.mates[1].chain, toDay(MON), today)).toBe('ara verdi');
  expect(partsOf(mine, me, g, toDay(MON)).map((x) => x.uid)).toEqual(['', 'elif']);
  expect(sharedWeeks(mine, g, today).map(toISO)).toEqual([MON]);
  expect(partsOf(mine, me, quiet(days('2027-02-16', '2027-03-10')), toDay(MON))).toHaveLength(3);
  // Zincire yeni katılan ara vermiş sayılmaz
  expect(isResting(chain({ start: '2027-03-01' }), toDay(MON))).toBe(false);
  p.k.elif.gunler = {};
  expect(sharedWeeks(mine, quiet({}), today)).toEqual([]);
  expect(groupLine(partsOf(mine, me, quiet({}), toDay(MON)), today)).toBe('ötekiler ara verdi');
});

test('turuncu yalnızca bugün eklenen kısımdır, kapanan payda kalmaz', () => {
  const p = three();
  p.k.mert.gunler = days('2027-03-09', '2027-03-10');
  expect(partsOf(mine, me, groupIn('k', p, 'ben')!, toDay(MON), today).map((x) => x.hot)).toEqual([0, 0, 0.25]);
  expect(partsOf(mine, me, groupIn('k', p, 'ben')!, toDay(MON)).map((x) => x.hot)).toEqual([0, 0, 0]);
});

test('satırlar yapılanı söyler', () => {
  const w = toDay(MON);
  expect(friendLine(theirs, w, today)).toBe('halkasını kapattı');
  expect(friendLine({ ...theirs, goal: 3 }, w, today)).toBe('bugün yaptı, 1\u00A0günü\u00A0kaldı');
  expect(friendLine({ ...theirs, goal: 7, quit: true }, w, today)).toBe('bugün uzak durdu');
  expect(friendLine({ ...theirs, goal: 4 }, w, today + DAY)).toBe('2 gün oldu, 2\u00A0kaldı');
  expect(friendLine({ ...theirs, start: '2027-03-08', days: {} }, w, today)).toBe('haftada 2 gün yapıyor');
  expect(['Elif Demir', 'Can Er', 'Mert Aydın', 'Gül', 'Sıla', 'Onur'].map(too)).toEqual(['de', 'de', 'da', 'de', 'da', 'da']);
  const parts = partsOf(mine, me, groupIn('k', three(), 'ben')!, w);
  expect(groupLine(parts, today)).toBe('2’si halkasını kapattı');
  expect(groupLine(parts.slice(0, 2), today)).toBe('hepiniz kapattınız');
  expect(groupLine([parts[2], parts[2]], null)).toBe('yarım kaldı');
  expect(groupLine(parts, today, true)).toBe('o gün 2’si');
  expect(andList(shortNames(['Elif Demir', 'Deniz Kaya', 'Mert Ak']))).toBe('Elif, Deniz ve Mert');
  expect(andList(shortNames(['Elif Demir', 'Elif Ak']))).toBe('Elif Demir ve Elif Ak');
  expect(shortNames(['Elif Demir'])).toEqual(['Elif Demir']);
  expect(withNames({ kod: 'k', ad: 'Elif Demir' })).toBe('Elif Demir');
  expect(sinceMonth(today)).toBe('Mart 2027’den beri');
  expect(sinceMonth(toDay('2026-12-29'))).toBe('Aralık 2026’dan beri');
});

test('arkadaş listesi kişi kişidir, zincir bitse de durur', () => {
  const all = { b1: friends(), b2: bond(), b3: { ...friends(), kisiler: ['elif', 'ben'], acan: 'elif' } };
  const list = friendsFrom(all, [], 'ben');
  expect(list).toEqual([{ ...her, uid: 'elif', kod: 'b1', since: today, fresh: true }]);
  expect(friendsFrom({ b1: { ...friends(), k: { ben: { ...me, gordu: true }, elif: her } } }, [], 'ben')[0].fresh).toBe(false);
  expect(linksFrom(all, 'ben').map((l) => l.kod)).toEqual(['b2']);
  // Eskiden iki kişilik zincirle başlayan da listededir, kalabalıkta tanışılan kendiliğinden girmez
  expect(friendsFrom({}, [groupIn('k', old(), 'ben')!], 'ben').map((f) => [f.uid, f.kod])).toEqual([['elif', '']]);
  expect(friendsFrom({}, [groupIn('k', three(), 'ben')!], 'ben')).toEqual([]);
});

test('bağlantının hâlleri', () => {
  expect(inviteState(bond(), 'ben', now)).toBe('mine');
  expect(inviteState(bond(), 'elif', now)).toBe('open');
  expect(inviteState(bond(), 'elif', late)).toBe('late');
  expect(inviteState(friends(), 'elif', now)).toBe('joined');
  expect(inviteState(friends(), 'baskasi', now)).toBe('used');
  expect(newBond('ben', me, today, now, { kod: 'k1', chain: mine })).toMatchObject({ grup: 'k1', zincir: { ad: 'Kitap', hedef: 3, birakma: false } });
});

test('ad ve resim: seçilen, yoksa Google, o da yoksa e-posta adı ve güneş', () => {
  const g = { ad: 'Deniz Kaya', resim: 'https://lh3.googleusercontent.com/a/x=s96-c', eposta: 'm@ornek.com' };
  expect(kimlik({}, g)).toEqual({ ad: g.ad, resim: g.resim });
  expect(kimlik({ ad: '  Deniz   K. ', resim: 'cizim:dag' }, g)).toEqual({ ad: 'Deniz K.', resim: 'cizim:dag' });
  expect(kimlik(null, { eposta: 'm@ornek.com' })).toEqual({ ad: 'm', resim: VARSAYILAN });
  for (const bad of ['https://kotu.com/x', 'https://lh3.googleusercontent.com.kotu.com/x', 'cizim:yok', "https://lh3.googleusercontent.com/'x", 5]) expect(resimSec(bad)).toBe(VARSAYILAN);
  expect(new Set(CIZIMLER.map((c) => c.id)).size).toBe(7);
});

test('bağ ve profil kaydedilir, hesaba gider ve geri gelir', () => {
  let s = { ...emptyState(today), chains: [chain()] };
  s = reduce(s, { type: 'together', id: 'a', tie: { kod: 'k1', kisi: { elif: 'Elif Demir', mert: 'Mert Aydın' } } });
  s = reduce(s, { type: 'profile', profile: { ad: 'Deniz' } });
  expect(restore(JSON.stringify(s), today)).toEqual(s);
  const tree = toTree(s);
  expect(ownPart(tree)).toEqual(tree);
  expect(fromTree(tree, emptyState(today), today)).toMatchObject({ profile: { ad: 'Deniz' }, chains: [{ ortak: { kod: 'k1', kisi: { elif: 'Elif Demir' } } }] });
  const cut = reduce(s, { type: 'together', id: 'a', tie: null });
  expect(cut.chains[0]).not.toHaveProperty('ortak');
  expect(diff(tree, toTree(cut))).toHaveProperty('chains.a.ortak');
  expect(freeChains(s.chains, today)).toEqual([]);
  expect(freeChains(cut.chains, today)).toHaveLength(1);
});

test('yazma sırası değişse de aynı taraf yeniden gönderilmez', () => {
  const s = sideOf(mine, me, MON);
  expect(sameSide(s, { ...Object.fromEntries(Object.entries(s).reverse()) })).toBe(true);
  expect(sameSide(s, { ...s, ad: 'Başka' })).toBe(false);
});

describe('firestore.rules', () => {
  const ask = (o: Partial<Ask>) => allows(RULES, { op: 'get', path: 'birlikte/k1', uid: 'elif', before: null, now, ...o });
  const upd = (uid: string, before: unknown, after: unknown, t = now, path = 'birlikte/k1') => ask({ op: 'update', uid, before: raw(before), after: raw(after), now: t, path });
  const change = <T,>(from: T, p: (d: T) => void): T => {
    const d = copy(from);
    p(d);
    return d;
  };
  test('kendi kaydı yalnızca kendine açıktır', () => {
    expect(ask({ path: 'kullanicilar/elif' })).toBe(true);
    expect(ask({ path: 'kullanicilar/ben' })).toBe(false);
    expect(ask({ path: 'kullanicilar/ben', uid: null })).toBe(false);
  });
  describe('arkadaşlık', () => {
    const at = (o: Partial<Ask>) => ask({ path: 'arkadaslik/b1', ...o });
    const linked = newBond('ben', me, today, now, { kod: 'k1', chain: mine });
    test('bağlantı açıkken okunur, kabul edilince ya da süresi bitince yalnızca ikisine kalır', () => {
      expect(at({ before: raw(bond()), uid: null })).toBe(true);
      expect(at({ before: raw(bond()), now: late })).toBe(false);
      expect(at({ before: raw(friends()) })).toBe(true);
      expect(at({ before: raw(friends()), uid: 'baskasi' })).toBe(false);
      expect(at({ before: null, uid: null })).toBe(true);
      expect(at({ op: 'list', before: raw(friends()) })).toBe(true);
      expect(at({ op: 'list', before: raw(bond()) })).toBe(false);
    });
    test('yalnızca kendi adına açılır, tek kişi kabul eder', () => {
      expect(at({ op: 'create', uid: 'ben', after: raw(linked) })).toBe(true);
      expect(at({ op: 'create', uid: 'elif', after: raw(bond()) })).toBe(false);
      expect(at({ op: 'create', uid: 'ben', after: raw(friends()) })).toBe(false);
      expect(at({ op: 'create', uid: 'ben', after: raw({ ...bond(), bitis: now + 30 * 864e5 }) })).toBe(false);
      const u = (uid: string, a: Bond, b: Bond, t = now) => upd(uid, a, b, t, 'arkadaslik/b1');
      expect(u('elif', bond(), friends())).toBe(true);
      expect(u('elif', bond(), friends(), late)).toBe(false);
      expect(u('elif', bond(), change(friends(), (d) => { d.k.ben.ad = 'Sahte'; }))).toBe(false);
      expect(u('mert', friends(), change(friends(), (d) => { d.kisiler.push('mert'); d.k.mert = him; }))).toBe(false);
      expect(u('ben', friends(), change(friends(), (d) => { d.k.ben.gordu = true; }))).toBe(true);
      expect(u('ben', friends(), change(friends(), (d) => { d.k.elif.ad = 'x'; }))).toBe(false);
      expect(at({ op: 'delete', before: raw(friends()) })).toBe(true);
      expect(at({ op: 'delete', before: raw(friends()), uid: 'mert' })).toBe(false);
    });
  });
  test('zinciri içindekiler ve çağrılanlar görür', () => {
    expect(ask({ before: raw(called()), uid: 'elif' })).toBe(true);
    expect(ask({ before: raw(called()), uid: 'baskasi' })).toBe(false);
    expect(ask({ before: raw(called()), uid: null })).toBe(false);
    expect(ask({ before: raw(three()), uid: 'mert' })).toBe(true);
    expect(ask({ op: 'list', before: raw(called()), uid: 'elif' })).toBe(true);
    expect(ask({ op: 'list', before: raw(three()), uid: 'elif' })).toBe(false);
    expect(ask({ before: raw(old()) })).toBe(true);
  });
  test('zincir yalnızca kendi adına açılır', () => {
    expect(ask({ op: 'create', uid: 'ben', after: raw(called()) })).toBe(true);
    expect(ask({ op: 'create', uid: 'elif', after: raw(called()) })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: raw(two()) })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: raw({ ...called(), fazla: 1 }) })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: raw({ ...called(), cagrilan: ['1', '2', '3', '4', '5', '6'] }) })).toBe(false);
  });
  test('yalnızca başlatan çağırır, dört kişiyi geçemez', () => {
    const more = change(two(), (d) => { d.cagrilan!.push('can'); });
    expect(upd('ben', two(), more)).toBe(true);
    expect(upd('elif', two(), more)).toBe(false);
    expect(upd('ben', two(), change(two(), (d) => { d.cagrilan = ['1', '2', '3', '4', '5']; }))).toBe(false);
    expect(upd('ben', old(), change(old(), (d) => { d.cagrilan = ['can']; }))).toBe(true);
    expect(upd('ben', two(), change(two(), (d) => { d.bitis = now + 7 * 864e5; }))).toBe(true);
    expect(upd('ben', two(), change(two(), (d) => { d.bitis = now + 30 * 864e5; }))).toBe(false);
  });
  test('çağrılan katılır ya da hayır der, çağrılmayan katılamaz', () => {
    expect(upd('elif', called(), two())).toBe(true);
    expect(upd('mert', two(), three())).toBe(true);
    // Listeye yalnızca kendini ekler, başkasının çağrısını silemez
    expect(upd('elif', called(), change(two(), (d) => { d.cagrilan = []; }))).toBe(false);
    expect(upd('elif', called(), change(two(), (d) => { d.k.ben.ad = 'Sahte'; }))).toBe(false);
    expect(upd('elif', called(), change(two(), (d) => { d.acan = 'elif'; }))).toBe(false);
    const stranger = change(two(), (d) => { d.kisiler.push('can'); d.k.can = d.k.elif; });
    expect(upd('can', two(), stranger, now + 1000)).toBe(false);
    // Bağlantı açıksa kodu bilen katılır
    expect(upd('can', { ...two(), bitis: now + 864e5 }, { ...stranger, bitis: now + 864e5 })).toBe(true);
    expect(upd('elif', called(), { ...called(), cagrilan: ['mert'] })).toBe(true);
    expect(upd('elif', called(), { ...called(), cagrilan: ['elif'] })).toBe(false);
  });
  test('bir önceki sürümün daveti de çalışır', () => {
    const open = change(old(), (d) => { d.kisiler = ['ben']; delete (d.k as Raw).elif; d.bitis = now + 864e5; });
    expect(ask({ before: raw(open), uid: null })).toBe(true);
    expect(upd('elif', open, { ...old(), bitis: open.bitis, ilk: '2027-03-15' })).toBe(true);
    expect(upd('elif', open, { ...old(), bitis: open.bitis, cagrilan: [] })).toBe(true);
  });
  test('herkes yalnızca kendi tarafını yazar', () => {
    const own = change(three(), (d) => { d.k.elif.gunler['2027-03-08'] = 1; });
    expect(upd('elif', three(), own)).toBe(true);
    expect(upd('ben', three(), own)).toBe(false);
    expect(upd('baskasi', three(), own)).toBe(false);
    expect(upd('elif', three(), change(three(), (d) => { d.k.elif.hedef = 9 as never; }))).toBe(false);
    expect(upd('elif', three(), change(three(), (d) => { raw(d.k.elif).not = 'x'; }))).toBe(false);
  });
  test('ayrılan yalnızca kendini çıkarır, başlatan ayrılınca yeri dolar', () => {
    const without = (id: string, more: Partial<GroupDoc> = {}) => change({ ...three(), ...more }, (d) => { d.kisiler = d.kisiler.filter((x) => x !== id); delete (d.k as Raw)[id]; });
    expect(upd('elif', three(), without('elif'))).toBe(true);
    expect(upd('elif', three(), without('elif', { acan: 'elif' }))).toBe(false);
    expect(upd('elif', three(), without('elif', { acan: 'mert' }))).toBe(false);
    expect(upd('elif', three(), without('mert'))).toBe(false);
    expect(upd('ben', three(), without('ben', { acan: 'elif' }))).toBe(true);
    expect(upd('ben', three(), without('ben'))).toBe(false);
    // Başlatan birini çıkarabilir
    expect(upd('ben', three(), without('mert'))).toBe(true);
    expect(upd('ben', three(), change(without('mert'), (d) => { d.k.elif.ad = 'x'; }))).toBe(false);
    expect(ask({ op: 'delete', before: raw(three()) })).toBe(false);
    expect(ask({ op: 'delete', before: raw(two()) })).toBe(true);
    expect(ask({ op: 'delete', before: raw(two()), uid: 'mert' })).toBe(false);
  });
});

describe('daha başlamamış ortak zincir', () => {
  const now = toDay('2026-12-30');
  const week = mondayOf(now);
  const mine = { ...BLANK, id: 'k', name: '10 Sayfa Kitap', goal: 4 as const, start: '2027-01-04' };
  const kart = { ad: 'Ben', resim: '' };
  const kayit: GroupDoc = { kisiler: ['ben', 'elif'], acan: 'ben', bitis: 0, ilk: '2026-12-28', k: { ben: sideOf(mine, kart, '2026-12-28', false), elif: sideOf(mine, { ad: 'Elif', resim: '' }, '2026-12-28', false) } };
  const g = groupIn('kod', kayit, 'ben')!;
  test('halkada iki yer de çizilir', () => expect(seatsOf(mine, kart, g, week, now).map((p) => [p.uid, p.q])).toEqual([['', 0], ['elif', 0]]));
  test('ne zaman başlayacağı söylenir', () => {
    expect(startsLine(mine, g, week)).toBe('halkanız 4 Ocak haftasında başlıyor');
    expect(startsLine(mine, g, toDay('2027-01-04'))).toBe('');
    expect(friendLine(g.mates[0].chain, week, now)).toBe('4 Ocak günü başlıyor');
    expect(statusText(mine, week, now)).toBe('4 Ocak günü başlıyor');
  });
  test('arkadaşlık zincirin başına değil katıldığı haftaya yazılır', () => expect(toISO(friendsFrom({}, [g], 'ben')[0].since!)).toBe('2026-12-28'));
});
