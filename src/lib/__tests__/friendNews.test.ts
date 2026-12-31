/** Arkadaş haberleri: kime, ne zaman, kaç kez gider */
import { mondayOf, toDay, toISO } from '../calendar';
import { BLANK, type Chain } from '../chains';
import type { Account } from '../dispatch';
import { goneCalls, isQuiet, newsFor, newsPayload, topicOf } from '../friendNews';
import { type Bond, type GroupDoc, sideOf, type Tie } from '../together';

const now = new Date(2027, 2, 10, 12, 0);
const today = toDay('2027-03-10');
const MON = toISO(mondayOf(today));
const K = 'abcdefghijkmnpqrstuvwxyz';
const kart = (ad: string) => ({ ad, resim: '' });
const zincir = (gun: string[], ortak?: Tie): Chain => ({ ...BLANK, id: 'k', name: 'Kitap', goal: 2, start: '2027-01-04', days: Object.fromEntries(gun.map((g) => [g, 1])), ...(ortak ? { ortak } : null) });
const hesap = (c: Chain | null, ek: Partial<Account> = {}): Account => ({ chains: c ? { k: c } : {}, ...ek });
const bag = (gordu = false, ilk = '2027-03-10'): Bond => ({ kisiler: ['ben', 'elif'], acan: 'ben', bitis: 0, ilk, k: { ben: { ...kart('Ben'), ...(gordu ? { gordu: true } : null) }, elif: kart('Elif Demir') } });
const grup = (ben: string[], elif: string[], ek: Partial<GroupDoc> = {}): GroupDoc => ({ kisiler: ['ben', 'elif'], acan: 'ben', bitis: 0, ilk: MON, k: { ben: sideOf(zincir(ben), kart('Ben'), MON), elif: sideOf(zincir(elif), kart('Elif Demir'), MON) }, ...ek });
const G = ['2027-03-08', '2027-03-09'];
const basliklar = (uid: string, a: Account, b: Record<string, Bond> = {}, d: Record<string, GroupDoc> = {}, t = now) => newsFor(uid, a, b, d, t).map((n) => n.title);

test('bağlantıyı gönderene bir kez "arkadaşın oldu" gider, kabul edene gitmez', () => {
  const [n] = newsFor('ben', hesap(null), { [K]: bag() }, {}, now);
  expect(n).toMatchObject({ title: 'Elif Demir arkadaşın oldu', go: '?kisi=elif' });
  expect(basliklar('ben', hesap(null, { gonderilen: { [n.key]: 'x' } }), { [K]: bag() })).toEqual([]);
  expect(basliklar('elif', hesap(null), { [K]: bag() })).toEqual([]);
  // Uygulamada görüldüyse ya da günler geçtiyse gönderilmez
  expect(basliklar('ben', hesap(null), { [K]: bag(true) })).toEqual([]);
  expect(basliklar('ben', hesap(null), { [K]: bag(false, '2027-03-01') })).toEqual([]);
});
test('çağrı yalnızca arkadaştan gelirse gider, yanıtlanınca kaydı silinir', () => {
  const d = { [K]: { ...grup([], []), kisiler: ['elif'], acan: 'elif', cagrilan: ['ben'] } };
  const b = { baska: bag(true) };
  const [n] = newsFor('ben', hesap(null), b, d, now);
  expect(n).toMatchObject({ title: 'Elif Demir seni çağırıyor', body: 'Kitap zinciri, haftada 2 gün.', go: `?cagri=${K}` });
  expect(basliklar('ben', hesap(null), {}, d)).toEqual([]);
  const a = hesap(null, { gonderilen: { [n.key]: 'x', '2027-03-10-daily': 'x' } });
  expect(goneCalls('ben', a, d)).toEqual([]);
  expect(goneCalls('ben', a, { [K]: { ...d[K], cagrilan: [] } })).toEqual([n.key]);
});
test('zincire katılan için tek haber gider, ayrıca "arkadaşın oldu" denmez', () => {
  const a = hesap(zincir([], { kod: K, kisi: {} }));
  expect(basliklar('ben', a, { b: bag() }, { [K]: grup([], []) })).toEqual(['Elif Demir katıldı']);
  expect(basliklar('ben', hesap(zincir([], { kod: K, kisi: { elif: 'Elif Demir' } })), { b: bag(true) }, { [K]: grup([], []) })).toEqual([]);
});
test('halka kapanınca kutlamayı daha görmeyene gider, her hafta bir kez', () => {
  const tie = { kod: K, kisi: { elif: 'Elif Demir' } };
  const d = { [K]: grup(G, G) };
  const [n] = newsFor('ben', hesap(zincir(G, tie)), {}, d, now);
  expect(n).toMatchObject({ title: 'Halkanız kapandı', body: 'Kitap. Elif de haftasını kapattı.', go: '' });
  expect(basliklar('ben', hesap(zincir(G, { ...tie, hafta: MON })), {}, d)).toEqual([]);
  expect(basliklar('ben', hesap(zincir(G, tie)), {}, { [K]: grup(G, ['2027-03-08']) })).toEqual([]);
  // Pazar gecesi kapandıysa pazartesi sabahı gider, salı geçmiştir
  expect(basliklar('ben', hesap(zincir(G, tie)), {}, d, new Date(2027, 2, 15, 8, 5))).toEqual(['Halkanız kapandı']);
  expect(basliklar('ben', hesap(zincir(G, tie)), {}, d, new Date(2027, 2, 16, 8, 5))).toEqual([]);
});
test('kapatan hiç almaz, gece bekletilir', () => {
  expect(basliklar('ben', hesap(null, { notify: { friends: false } }), { [K]: bag() })).toEqual([]);
  expect([22, 23, 3, 7, 8].map((h) => isQuiet(new Date(2027, 2, 10, h)))).toEqual([false, true, true, true, false]);
});
test('konu adı 32 harfi geçmez, kişiye göre değişir', () => {
  const uid = (x: string) => `katildi-${K}-${x.repeat(28)}`;
  expect(topicOf(uid('a')).length).toBeLessThanOrEqual(32);
  expect(topicOf(uid('a'))).not.toBe(topicOf(uid('b')));
  expect(newsPayload({ key: 'k', title: 't', body: 'b', go: '?kisi=x' }, 'https://a/')).toEqual({ title: 't', body: 'b', tag: 'k', url: 'https://a/?kisi=x', lang: 'tr', actions: [] });
});
