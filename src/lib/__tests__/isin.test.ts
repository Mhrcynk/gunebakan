/** Işın gönderme: kime çıkar, kimde görünür, eşitlemede ve kuralda ne olur */
import { DAY, toDay, WEEK } from '../calendar';
import { BLANK, type Chain } from '../chains';
import { type GroupDoc, groupIn, mySide, onlyWork, rayLine, raySent, rayWeek, sameSide, type Side, sideOf, withRay } from '../together';
import { allows } from '../testing/rules';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const RULES = readFileSync('firestore.rules', 'utf8');

const MON = toDay('2027-04-05');
const on = (...d: string[]) => Object.fromEntries(d.map((k) => [`2027-${k}`, 1 as const]));
const chain = (days: Chain['days'], over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap', goal: 3, start: '2027-01-04', days, ...over });
const card = (ad: string) => ({ ad, resim: '' });
const FULL = on('04-05', '04-06', '04-07');
const LAST = on('03-29', '03-30', '04-04');
const doc = (ben: Chain, elif: Chain, more: Partial<Side> = {}, mine: Partial<Side> = {}): GroupDoc => ({
  kisiler: ['ben', 'elif'], acan: 'ben', bitis: 0, ilk: '2027-01-04', cagrilan: [],
  k: { ben: { ...sideOf(ben, card('Can Er'), '2027-01-04'), ...mine }, elif: { ...sideOf(elif, card('Elif Demir'), '2027-01-04'), ...more } },
});
const seen = (p: GroupDoc, uid = 'ben') => groupIn('kod', p, uid)!;

describe('ışın gönderme', () => {
  test('yalnızca halkasını kapatana çıkar', () => {
    const g = seen(doc(chain({}), chain(on('04-05', '04-06'))));
    expect(rayWeek(g.mates[0], g, MON + 3 * DAY)).toBeNull();
    const h = seen(doc(chain({}), chain(FULL)));
    expect(rayWeek(h.mates[0], h, MON + 3 * DAY)).toBe(MON);
    expect(raySent(h.mates[0], h, MON)).toBe(false);
  });
  test('pazar gecesi kapanan halkaya pazartesi ve salı gönderilir, sonra düğme kalkar', () => {
    const g = seen(doc(chain({}), chain(LAST)));
    expect([0, 1, 2, 3].map((d) => rayWeek(g.mates[0], g, MON + d * DAY))).toEqual([MON - WEEK, MON - WEEK, null, null]);
  });
  test('birlikte yürümeden önceki haftaya ve izinli haftaya gitmez', () => {
    const p = doc(chain({}), chain(LAST));
    p.k.ben.gir = '2027-04-05';
    const g = seen(p);
    expect(rayWeek(g.mates[0], g, MON)).toBeNull();
  });
  test('gönderilince düğme gider, liste yalnızca yeni haftaları ve duran arkadaşları tutar', () => {
    const p = doc(chain({}), chain(FULL), {}, { isin: { elif: '2027-03-08', gitti: '2027-04-05' } });
    const g = seen(p);
    expect(raySent(g.mates[0], g, MON)).toBe(false);
    const isin = withRay(g, 'elif', MON);
    expect(isin).toEqual({ elif: '2027-04-05' });
    p.k.ben.isin = isin;
    const h = seen(p);
    expect(raySent(h.mates[0], h, MON)).toBe(true);
    // Geçen haftaya ayrıca sorulmaz
    expect(raySent(h.mates[0], h, MON - WEEK)).toBe(true);
  });
});

describe('gelen ışın', () => {
  test('halka kapalıyken yazar, işaret kalkarsa yazmaz', () => {
    const c = chain(FULL);
    const g = seen(doc(c, chain({}), { isin: { ben: '2027-04-05' } }));
    expect(rayLine(c, g, MON, MON + 3 * DAY)).toBe('Elif Demir sana ışın gönderdi');
    expect(rayLine(chain(on('04-05')), g, MON, MON + 3 * DAY)).toBe('');
    // Haftası geçince geçen haftanın kutusunda durur, yeni haftaya taşınmaz
    expect(rayLine(c, g, MON, MON + WEEK + 4 * DAY)).toBe('Elif Demir sana ışın gönderdi');
    expect(rayLine(c, g, MON + WEEK, MON + WEEK + 4 * DAY)).toBe('');
  });
  test('geçen haftanınki çarşambaya kadar bu haftada da görünür', () => {
    const c = chain(LAST);
    const g = seen(doc(c, chain({}), { isin: { ben: '2027-03-29' } }));
    expect(rayLine(c, g, MON, MON + 2 * DAY)).toBe('Elif Demir geçen haftana ışın gönderdi');
    expect(rayLine(c, g, MON, MON + 3 * DAY)).toBe('');
  });
  test('iki kişiden gelirse ikisi de yazar', () => {
    const c = chain(FULL);
    const p = doc(c, chain({}), { isin: { ben: '2027-04-05' } });
    p.kisiler.push('can');
    p.k.can = { ...p.k.elif, ad: 'Deniz Kaya' };
    expect(rayLine(c, seen(p), MON, MON)).toBe('Elif ve Deniz sana ışın gönderdi');
  });
  test('tek başına ya da bozuk kayıtta bir şey yazmaz', () => {
    const c = chain(FULL);
    expect(rayLine(c, null, MON, MON)).toBe('');
    expect(rayLine(c, seen(doc(c, chain({}), { isin: { ben: 5 } as never })), MON, MON)).toBe('');
    expect(rayLine(c, seen(doc(c, chain({}), { isin: 'x' as never })), MON, MON)).toBe('');
  });
});

describe('eşitleme', () => {
  test('gün yazmak ışını silmez, ışın yüzünden yeniden yazılmaz', () => {
    const c = chain(FULL);
    const p = doc(c, chain({}), {}, { isin: { elif: '2027-04-05' } });
    expect(sameSide(mySide(c, card('Can Er'), p, 'ben'), p.k.ben)).toBe(true);
    expect(mySide(chain({}), card('Can Er'), p, 'ben').isin).toEqual({ elif: '2027-04-05' });
    expect(mySide(c, card('Can Er'), doc(c, chain({})), 'ben')).not.toHaveProperty('isin');
    const work = { ...c, is: { '2000-01-03': 1 as const } };
    expect(onlyWork(mySide(work, card('Can Er'), p, 'ben'), p.k.ben)).toBe(true);
  });
});

describe('firestore.rules', () => {
  const now = Date.parse('2027-04-08T10:00:00Z');
  const change = (uid: string, edit: (p: GroupDoc) => void) => {
    const before = doc(chain({}), chain(FULL));
    const after = JSON.parse(JSON.stringify(before)) as GroupDoc;
    edit(after);
    return allows(RULES, { op: 'update', path: 'birlikte/kod', uid, before: before as never, after: after as never, now });
  };
  test('herkes ışını yalnızca kendi tarafına yazar', () => {
    expect(change('ben', (p) => { p.k.ben.isin = { elif: '2027-04-05' }; })).toBe(true);
    expect(change('ben', (p) => { p.k.elif.isin = { ben: '2027-04-05' }; })).toBe(false);
    expect(change('yabanci', (p) => { p.k.ben.isin = { elif: '2027-04-05' }; })).toBe(false);
  });
  test('liste büyüyemez, metin olamaz', () => {
    expect(change('ben', (p) => { p.k.ben.isin = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`u${i}`, '2027-04-05'])); })).toBe(false);
    expect(change('ben', (p) => { p.k.ben.isin = 'x' as never; })).toBe(false);
  });
  test('ışını olan taraf gününü de yazabilir', () => {
    expect(change('ben', (p) => { p.k.ben.isin = { elif: '2027-04-05' }; p.k.ben.gunler = FULL; })).toBe(true);
  });
});
