/** Arkadaşla yap: kim neyi görür, davetin hâlleri, birlikte kapanan haftalar ve Firebase kuralları */
import { CIZIMLER, kimlik, resimSec, VARSAYILAN } from '../../../ortak/profil';
import { emptyState, reduce, restore } from '@/state/model';
import { DAY, toDay, toISO, WEEK } from '../calendar';
import type { Chain } from '../chains';
import { diff, fromTree, ownPart, toTree } from '../cloudDoc';
import { allows, Ask } from '../testing/rules';
import { chainOf, freeChains, friendIn, friendLine, inviteState, newInvite, Pair, sameSide, sharedWeeks, sideOf, toCelebrate } from '../together';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const RULES = readFileSync('firestore.rules', 'utf8');

const today = toDay('2027-03-10');
const now = Date.UTC(2027, 2, 10, 12);
const days = (...d: string[]) => Object.fromEntries(d.map((x) => [x, 1])) as Chain['days'];
const chain = (o: Partial<Chain> = {}): Chain => ({ id: 'a', name: 'Kitap', time: '20:00', why: 'telefona bakmamak', titles: {}, goal: 3, start: '2027-01-04', weeks: null, days: {}, notes: { '2027-03-08': 'gizli' }, next: { '2027-03-09': 'gizli' }, lines: { '2027-03-01': 'gizli' }, archived: false, ...o });
const me = { ad: 'Deniz Kaya', resim: 'cizim:dag' };
const her = { ad: 'Elif Demir', resim: 'cizim:ay' };
const mine = chain({ days: days('2027-02-02', '2027-03-08', '2027-03-09', '2027-03-10') });
const theirs = chain({ name: 'Akşam okuması', goal: 2, days: days('2027-03-09', '2027-03-10') });
const invite = () => newInvite('ben', sideOf(mine, me, '2027-03-08'), today, now);
const joined = (): Pair => ({ ...invite(), kisiler: ['ben', 'elif'], k: { ...invite().k, elif: sideOf(theirs, her, '2027-03-08') } });

test('arkadaşa not, neden, saat ve birlikte başlamadan önceki günler gitmez', () => {
  const s = sideOf(chain({ days: mine.days, past: { '2027-02-01': 5 } }), me, '2027-03-08');
  expect(JSON.stringify(s)).not.toMatch(/gizli|telefona|20:00|2027-0[12]/);
  expect(Object.keys(s.gunler)).toEqual(['2027-03-08', '2027-03-09', '2027-03-10']);
  expect(s.bas).toBe('2027-03-08');
});

test('arkadaş ancak katılınca görünür, bozuk kayıt ekranı bozmaz', () => {
  expect(friendIn(invite(), 'ben')).toBeNull();
  expect(friendIn(joined(), 'ben')?.ad).toBe('Elif Demir');
  expect(friendIn(joined(), 'baskasi')).toBeNull();
  expect(chainOf({} as never)).toBeNull();
  const broken = joined();
  broken.k.elif = { ...broken.k.elif, hedef: 99 as never, resim: 'javascript:alert(1)', gunler: { bozuk: 1 } as never };
  expect(friendIn(broken, 'ben')).toMatchObject({ resim: VARSAYILAN, chain: { goal: 4, days: {} } });
});

test('davetin hâlleri', () => {
  expect(inviteState(invite(), 'ben', now)).toBe('mine');
  expect(inviteState(invite(), 'elif', now)).toBe('open');
  expect(inviteState(invite(), 'elif', now + 8 * 864e5)).toBe('late');
  expect(inviteState(joined(), 'elif', now)).toBe('joined');
  expect(inviteState(joined(), 'baskasi', now)).toBe('used');
});

test('ikisi de kapatınca hafta ortak sayılır ve bir kez kutlanır', () => {
  const f = friendIn(joined(), 'ben')!;
  expect(sharedWeeks(mine, f, today).map(toISO)).toEqual(['2027-03-08']);
  expect(toCelebrate({ ...mine, ortak: { kod: 'k' } }, f, today)).toBe(toDay('2027-03-08'));
  expect(toCelebrate({ ...mine, ortak: { kod: 'k', hafta: '2027-03-08' } }, f, today)).toBeNull();
  // Pazar gecesi kapanan hafta pazartesi de kutlanır, daha eskisi kutlanmaz
  expect(toCelebrate(mine, f, today + WEEK)).toBe(toDay('2027-03-08'));
  expect(toCelebrate(mine, f, today + 2 * WEEK)).toBeNull();
  expect(sharedWeeks({ ...mine, days: {} }, f, today)).toEqual([]);
});

test('arkadaşın satırı', () => {
  const w = toDay('2027-03-08');
  expect(friendLine(theirs, w, today)).toBe('halkasını kapattı');
  expect(friendLine({ ...theirs, goal: 3 }, w, today)).toBe('bugün yaptı, 1\u00A0günü\u00A0kaldı');
  expect(friendLine({ ...theirs, goal: 7, quit: true }, w, today)).toBe('bugün uzak durdu, 5\u00A0günü\u00A0kaldı');
  expect(friendLine({ ...theirs, goal: 4 }, w, today + DAY)).toBe('2 gün oldu, 2\u00A0kaldı');
  expect(friendLine({ ...theirs, days: {} }, w, today)).toBe('haftada 2 gün');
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
  s = reduce(s, { type: 'together', id: 'a', tie: { kod: 'k1' } });
  s = reduce(s, { type: 'profile', profile: { ad: 'Deniz' } });
  expect(restore(JSON.stringify(s), today)).toEqual(s);
  const tree = toTree(s);
  expect(ownPart(tree)).toEqual(tree);
  expect(fromTree(tree, emptyState(today), today)).toMatchObject({ profile: { ad: 'Deniz' }, chains: [{ ortak: { kod: 'k1' } }] });
  const cut = reduce(s, { type: 'together', id: 'a', tie: null });
  expect(cut.chains[0]).not.toHaveProperty('ortak');
  expect(diff(tree, toTree(cut))).toHaveProperty('chains.a.ortak');
  expect(freeChains(s.chains, today)).toEqual([]);
  expect(freeChains(cut.chains, today)).toHaveLength(1);
});

test('yazma sırası değişse de aynı taraf yeniden gönderilmez', () => {
  const s = sideOf(mine, me, '2027-03-08');
  expect(sameSide(s, { ...Object.fromEntries(Object.entries(s).reverse()) })).toBe(true);
  expect(sameSide(s, { ...s, ad: 'Başka' })).toBe(false);
});

describe('firestore.rules', () => {
  const ask = (o: Partial<Ask>) => allows(RULES, { op: 'get', path: 'birlikte/k1', uid: 'elif', before: null, now, ...o });
  const open = invite() as unknown as Record<string, unknown>;
  const both = joined() as unknown as Record<string, unknown>;
  const change = (p: (d: Pair) => void, from: () => Pair = joined) => {
    const d = JSON.parse(JSON.stringify(from())) as Pair;
    p(d);
    return d as unknown as Record<string, unknown>;
  };
  test('kendi kaydı yalnızca kendine açıktır', () => {
    expect(ask({ path: 'kullanicilar/elif' })).toBe(true);
    expect(ask({ path: 'kullanicilar/ben' })).toBe(false);
    expect(ask({ path: 'kullanicilar/ben', uid: null })).toBe(false);
  });
  test('davet bağlantısı açıkken okunur, dolunca ve süresi bitince yalnızca ikisine kalır', () => {
    expect(ask({ before: open, uid: null })).toBe(true);
    expect(ask({ before: open, now: now + 8 * 864e5 })).toBe(false);
    expect(ask({ before: open, uid: 'ben', now: now + 8 * 864e5 })).toBe(true);
    expect(ask({ before: both })).toBe(true);
    expect(ask({ before: both, uid: 'baskasi' })).toBe(false);
    expect(ask({ before: both, uid: null })).toBe(false);
    expect(ask({ before: null, uid: null })).toBe(true);
  });
  test('davet yalnızca kendi adına ve en çok bir haftalık açılır', () => {
    expect(ask({ op: 'create', uid: 'ben', after: open })).toBe(true);
    expect(ask({ op: 'create', uid: null, after: open })).toBe(false);
    expect(ask({ op: 'create', uid: 'elif', after: open })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: { ...open, bitis: now + 30 * 864e5 } })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: both })).toBe(false);
    expect(ask({ op: 'create', uid: 'ben', after: { ...open, fazla: 1 } })).toBe(false);
  });
  test('katılan yalnızca kendini ekler', () => {
    expect(ask({ op: 'update', before: open, after: both })).toBe(true);
    expect(ask({ op: 'update', before: open, after: both, now: now + 8 * 864e5 })).toBe(false);
    expect(ask({ op: 'update', before: open, after: change((d) => { d.k.ben.ad = 'Sahte'; }) })).toBe(false);
    expect(ask({ op: 'update', before: open, after: change((d) => { d.kisiler = ['elif', 'ben']; }) })).toBe(false);
    expect(ask({ op: 'update', before: open, after: change((d) => { d.kisiler = ['elif']; delete d.k.ben; }) })).toBe(false);
    expect(ask({ op: 'update', before: both, uid: 'ucuncu', after: change((d) => { d.kisiler.push('ucuncu'); d.k.ucuncu = d.k.elif; }) })).toBe(false);
  });
  test('birlikte izlenenler: yalnızca kendi tarafına, sınırlı sayıda', () => {
    const izle = (n: number, kim: 'ben' | 'elif' = 'elif') => change((d) => { d.k[kim].izle = Object.fromEntries(Array.from({ length: n }, (_, i) => [`tv${i}`, { ad: 'Dizi', yer: 1 }])); });
    expect(ask({ op: 'update', before: both, after: izle(20) })).toBe(true);
    expect(ask({ op: 'update', before: both, after: izle(31) })).toBe(false);
    expect(ask({ op: 'update', before: both, after: izle(1, 'ben') })).toBe(false);
    expect(ask({ op: 'update', before: both, after: change((d) => { d.k.elif.izle = 'x' as never; }) })).toBe(false);
  });
  test('herkes yalnızca kendi tarafını yazar', () => {
    const own = change((d) => { d.k.elif.gunler['2027-03-08'] = 1; });
    expect(ask({ op: 'update', before: both, after: own })).toBe(true);
    expect(ask({ op: 'update', before: both, uid: 'ben', after: own })).toBe(false);
    expect(ask({ op: 'update', before: both, uid: 'baskasi', after: own })).toBe(false);
    expect(ask({ op: 'update', before: both, after: change((d) => { d.kisiler = ['elif']; }) })).toBe(false);
    expect(ask({ op: 'update', before: both, after: change((d) => { d.k.elif.hedef = 9 as never; }) })).toBe(false);
    expect(ask({ op: 'update', before: both, after: change((d) => { (d.k.elif as unknown as Record<string, string>).not = 'x'; }) })).toBe(false);
    expect(ask({ op: 'delete', before: both })).toBe(true);
    expect(ask({ op: 'delete', before: both, uid: 'baskasi' })).toBe(false);
  });
});
