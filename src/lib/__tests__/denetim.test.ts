/** 2 Ocak 2027 denetimi: kayıt kaybı, hesap karışması ve çelişen davranışlar. Her test o gün gerçekten bozuk olan bir şeyi tutar */
import { yedekAl } from '../../../ortak/kayit';
import * as K from '../../../public/kitap/kayit.js';
import { emptyState, reduce, restore, type AppState } from '@/state/model';
import { pending, reduceSynced, type Synced } from '@/state/sync';
import { aimWeek, firstCounted, mostFor } from '../aim';
import { makeBackup, mergeChains, readBackup } from '../backup';
import { leaveSisters } from '../backupFile.web';
import { DAY, mondayOf, toDay, toISO } from '../calendar';
import { type Chain, endOf, weekLine } from '../chains';
import { toTree } from '../cloudDoc';
import { eraseTies, type Ties } from '../eraseTies';
import { planAll } from '../reminders';

const Kayit = ((K as { default?: unknown }).default ?? K) as { bos: () => Record<string, never>; onar: (x: unknown) => never; birlestir: (a: unknown, b: unknown) => never };
const bugun = toDay('2027-01-14');
const zincir = (o: Partial<Chain> = {}): Chain => ({ id: 'k', name: 'Kitap', time: '20:00', why: '', titles: {}, goal: 4, start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...o }) as Chain;
const kayit = new Map<string, string>();
const depo = { getItem: (k: string) => kayit.get(k) ?? null, setItem: (k: string, v: string) => void kayit.set(k, v), removeItem: (k: string) => void kayit.delete(k) } as unknown as Storage;
beforeEach(() => {
  kayit.clear();
  Object.defineProperty(globalThis, 'localStorage', { value: depo, configurable: true, writable: true });
});

test('yedek: başka hesabın yan uygulama kaydı dosyaya girmez', () => {
  const yanlar = { kitap: JSON.stringify({ v: 1, uid: 'A', kitap: { x: { ad: 'A nın kitabı' } } }), spor: JSON.stringify({ v: 1, uid: 'B', seans: {} }), gecer: JSON.stringify({ v: 1, uid: null, tek: {} }) };
  expect(Object.keys(makeBackup([], yanlar, bugun, {}, {}, 'B').yan).sort()).toEqual(['gecer', 'spor']);
  expect(Object.keys(makeBackup([], yanlar, bugun, {}, {}, null).yan)).toEqual(['gecer']);
});
test('yedek: bırakılan kayıt yalnızca sahibinin kaydına işlenir', () => {
  leaveSisters({ kitap: { ...Kayit.bos(), girdi: true } }, 'B');
  const A = { ...Kayit.bos(), uid: 'A' } as never;
  expect(yedekAl('kitap/v1', A, Kayit, depo)).toBe(false);
  const B = { ...Kayit.bos(), uid: 'B' } as never;
  expect(yedekAl('kitap/v1', B, Kayit, depo)).toBe(true);
  expect(kayit.has('kitap/v1/yedek')).toBe(false);
});
test('art arda iki yedek yüklenince ikisi de durur', () => {
  const bir = { ...Kayit.bos(), kitap: { a: { ad: 'Bir', sayfa: 100, z: 1 } } };
  const iki = { ...Kayit.bos(), kitap: { b: { ad: 'İki', sayfa: 200, z: 1 } } };
  leaveSisters({ kitap: bir }, null);
  leaveSisters({ kitap: iki }, null);
  const S = Kayit.bos() as unknown as { kitap: Record<string, unknown> };
  yedekAl('kitap/v1', S, Kayit, depo);
  expect(Object.keys(S.kitap).sort()).toEqual(['a', 'b']);
});
test('sunucu reddederse işaret kaybolmaz ve yeniden gönderilir', () => {
  const once: AppState = { ...emptyState(bugun), entered: true, chains: [zincir()] };
  const agac = toTree(once);
  for (const sira of ['anlik-once', 'hata-once']) {
    let s: Synced = { app: once, uid: 'u', base: agac };
    s = reduceSynced(s, { type: 'mark', id: 'k', day: '2027-01-14', mark: 1, today: bugun } as never);
    const yama = pending(s)!;
    s = reduceSynced(s, { type: 'sent', patch: yama });
    expect(pending(s)).toBeNull();
    // Firestore önce yerelde olmuş gibi gösterir, sonra geri alır
    s = reduceSynced(s, { type: 'remote', tree: toTree(s.app), today: bugun });
    const geri = () => (s = reduceSynced(s, { type: 'remote', tree: agac, today: bugun }));
    const hata = () => (s = reduceSynced(s, { type: 'rejected', patch: yama } as never));
    if (sira === 'anlik-once') { geri(); hata(); } else { hata(); geri(); }
    expect([sira, s.app.chains[0].days]).toEqual([sira, { '2027-01-14': 1 }]);
    expect([sira, !!pending(s)]).toEqual([sira, true]);
  }
});
test('ödül hedefi zincirin bitişinden sonraya konamaz', () => {
  // 17 Ocak Pazar biter, perşembe akşamı: bu haftanın halkası artık kapanamaz
  const c = zincir({ weeks: 2 });
  expect(toISO(endOf(c) - DAY)).toBe('2027-01-17');
  const cuma = toDay('2027-01-15');
  expect(mostFor(c, null, cuma)).toBe(0);
  for (let g = toDay('2027-01-04'); g < endOf(c); g += DAY) {
    const most = mostFor(c, null, g);
    if (most) expect([toISO(g), aimWeek({ id: 'a', ad: 'x', n: most, bas: toISO(firstCounted(c, null, g)) }, c, null, g) < endOf(c)]).toEqual([toISO(g), true]);
  }
});
test('yarına bir satır, yapılanlar ve uçtaki yedekten döner', () => {
  const dosya = zincir({ next: { '2027-01-14': 'Kaldığın yer: 40' }, yapilan: { y: { ad: 'Sinema', n: 4, gun: '2027-01-10' } }, uc: { id: 'u', ad: 'Tatil', n: 4, bas: '2027-01-11' } } as never);
  const [c] = mergeChains([zincir()], [dosya]);
  expect([c.next, c.yapilan, c.uc?.id]).toEqual([{ '2027-01-14': 'Kaldığın yer: 40' }, { y: { ad: 'Sinema', n: 4, gun: '2027-01-10' } }, 'u']);
  expect(mergeChains([zincir({ next: { '2027-01-15': 'Yeni' } })], [dosya])[0].next).toEqual({ '2027-01-15': 'Yeni' });
});
test('bozuk yedek ekranları bozmaz: yazı olması gereken yerde yazı durur', () => {
  const ham = { uygulama: 'gunebakan', surum: 1, tarih: '2027-01-01', zincirler: [{ id: 'x', name: 7, start: 'dün', goal: 3.5, time: '99:99', why: null, weeks: 2.5, days: { '2027-01-05': 1, yarin: 1 }, lines: { '2027-01-04': { a: 1 }, '2027-01-11': 'Sağlam' }, notes: 'yok', next: { '2027-01-05': 5 }, titles: { 2027: ['ad'] }, past: { '2027-01-04': 12 }, uc: 'bozuk', yapilan: [3] }, null, 4, { id: 5 }], cumleler: { '2027-01-04': { x: 1 } }, izin: 'yok', yan: 3 };
  const b = readBackup(JSON.stringify(ham))!;
  const { chains } = restore(JSON.stringify({ version: 1, chains: b.zincirler }), bugun);
  const s = reduce(emptyState(bugun), { type: 'restore', chains, izin: b.izin, cumleler: b.cumleler });
  expect(s.chains).toHaveLength(1);
  const c = s.chains[0];
  expect([typeof c.name, c.start, Number.isInteger(c.goal), /^([01]\d|2[0-3]):[0-5]\d$/.test(c.time), typeof c.why, c.weeks === null || Number.isInteger(c.weeks)]).toEqual(['string', '2027-01-05', true, true, 'string', true]);
  expect([c.lines, c.notes, c.next, c.titles]).toEqual([{ '2027-01-11': 'Sağlam' }, {}, {}, {}]);
  expect(Object.values(c.past ?? {}).every((n) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 7)).toBe(true);
  expect(s.cumleler).toEqual({});
  expect(() => planAll(s.chains, new Date(2027, 0, 14, 9), bugun)).not.toThrow();
});
test('pazar 20.00: hatırlatma ile özet tek bildirimdir', () => {
  const pazar = new Date(2027, 0, 17, 12);
  const l = [zincir({ days: { '2027-01-11': 1, '2027-01-12': 1, '2027-01-13': 1 } }), zincir({ id: 's', name: 'Spor', goal: 3, days: { '2027-01-11': 1, '2027-01-12': 1, '2027-01-14': 1 } })];
  const o = planAll(l, pazar, toDay('2027-01-17')).filter((r) => r.day === '2027-01-17');
  expect(o.map((r) => r.slot)).toEqual(['summary']);
  expect(o[0].body).toContain('Kitap');
  // Özet kapalıysa günlük hatırlatma gelir
  expect(planAll(l, pazar, toDay('2027-01-17'), { daily: true, weekly: false, friends: true }).filter((r) => r.day === '2027-01-17').map((r) => r.slot)).toEqual(['daily']);
});
test('hesap silme: bir arkadaşlık kaydı silinemezse hesap durur, hepsi silinince biter', async () => {
  const bulut = { arkadas: new Set(['a1', 'a2']), cagri: new Set(['c1']), grup: new Map([['g1', { kisiler: ['u', 'x'], acan: 'u' }], ['g2', { kisiler: ['u', 'x', 'y'], acan: 'u' }]]) };
  let bozuk = true;
  const t: Ties = {
    bonds: async () => [...bulut.arkadas],
    calls: async () => [...bulut.cagri],
    removeBond: async (k) => { if (k === 'a2' && bozuk) throw { code: 'resource-exhausted' }; bulut.arkadas.delete(k); },
    refuse: async (k) => void bulut.cagri.delete(k),
    group: async (k) => { if (k === 'kapali') throw { code: 'permission-denied' }; return bulut.grup.get(k) ?? null; },
    leave: async (k, next) => void bulut.grup.set(k, { kisiler: bulut.grup.get(k)!.kisiler.filter((x) => x !== 'u'), acan: next ?? bulut.grup.get(k)!.acan }),
    removeGroup: async (k) => void bulut.grup.delete(k),
  };
  await expect(eraseTies('u', ['g1', 'g2', 'yok', 'kapali'], t)).rejects.toMatchObject({ code: 'silme/yarim' });
  expect([...bulut.arkadas]).toEqual(['a2']);
  bozuk = false;
  await eraseTies('u', ['g1', 'g2', 'yok', 'kapali'], t);
  expect([bulut.arkadas.size, bulut.cagri.size, [...bulut.grup]]).toEqual([0, 0, [['g2', { kisiler: ['x', 'y'], acan: 'x' }]]]);
  await expect(eraseTies('u', [], { ...t, bonds: async () => { throw { code: 'unavailable' }; } })).rejects.toMatchObject({ code: 'unavailable' });
});
test('ilk haftada gün kaçtıysa kutu tutulamayacak söz vermez', () => {
  const c = zincir({ start: '2027-01-15' });
  const de = (g: string) => weekLine(c, mondayOf(toDay(g)), toDay(g), true);
  expect(de('2027-01-15')).toBe('3 gün dolunca halka kapanır');
  expect(de('2027-01-16')).not.toContain('dolunca');
});
