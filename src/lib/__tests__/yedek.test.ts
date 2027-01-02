import { geceMi, kayipYazi, yedekAl } from '../../../ortak/kayit';
import { emptyState, reduce, restore } from '@/state/model';
import { gained, makeBackup, mergeChains, readBackup } from '../backup';
import { toDay } from '../calendar';
import { BLANK, Chain, NIGHT_ENDS } from '../chains';

/* eslint-disable @typescript-eslint/no-require-imports */
const GECER = require('../../../public/gecer/kayit.js');
const KITAP = require('../../../public/kitap/kayit.js');
const DILE = require('../../../public/ingilizce/kayit.js');
const T = toDay('2027-03-18');
const chain = (over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yürüyüş', time: '20:00', start: '2027-03-01', days: { '2027-03-02': 1 }, ...over });

test('dosyaya hesap kimliği ve arkadaş bağı yazılmaz', () => {
  const b = makeBackup([chain({ ortak: { kod: 'gizli', kisi: { u2: 'Elif' } } })], { gecer: JSON.stringify({ uid: 'kimlik', girdi: true, gun: { '2027-03-01': { d: 1 } } }), kitap: null, ingilizce: '{bozuk' }, T, {}, {}, 'kimlik');
  expect(JSON.stringify(b)).not.toMatch(/gizli|Elif|kimlik/);
  expect(Object.keys(b.yan)).toEqual(['gecer']);
});
test('dosya yazılıp okununca zincir aynen döner', () => {
  const c = chain({ lines: { '2027-03-01': 'İyi haftaydı' }, archived: true });
  expect(readBackup(JSON.stringify(makeBackup([c], {}, T)))?.zincirler).toEqual([c]);
});
test('başka dosya kabul edilmez', () => {
  for (const x of ['', '{}', '[]', 'null', '{"uygulama":"baska","zincirler":[]}', '{"uygulama":"gunebakan"}']) expect(readBackup(x)).toBeNull();
});
test('geri yükleme eksik olanı ekler, şimdiki hiçbir şeyi silmez ya da değiştirmez', () => {
  const mine = [chain({ name: 'Yeni ad', days: { '2027-03-03': 1 }, lines: { '2027-03-01': 'Benim cümlem' }, ortak: { kod: 'k' } }), chain({ id: 'y' })];
  const file = [chain({ days: { '2027-03-02': 1, '2027-03-03': 1 }, lines: { '2027-03-01': 'Eski', '2027-03-08': 'Öteki' } }), chain({ id: 'e', name: 'Eski zincir' })];
  const s = reduce({ ...emptyState(T), chains: mine }, { type: 'restore', chains: file });
  expect(s.entered).toBe(true);
  expect(s.chains.map((c) => c.id)).toEqual(['a', 'e', 'y']);
  expect(s.chains[0]).toMatchObject({ name: 'Yeni ad', days: { '2027-03-02': 1, '2027-03-03': 1 }, lines: { '2027-03-01': 'Benim cümlem', '2027-03-08': 'Öteki' }, ortak: { kod: 'k' } });
  expect(gained(mine, s.chains)).toEqual({ chains: 1, days: 2 });
  // İkinci kez yüklemek bir şey eklemez
  expect(gained(s.chains, mergeChains(s.chains, file))).toEqual({ chains: 0, days: 0 });
});
test('dosyadaki bozuk zincir uygulamayı bozmaz', () => {
  const got = restore(JSON.stringify({ version: 1, chains: [{ id: 'x' }, null, 5, { id: 'z', name: 'Kitap', start: 'yok', days: { bozuk: 1, '2027-03-02': 1 } }] }), T).chains;
  expect(got.map((c) => c.id)).toEqual(['x', 'z']);
  expect(got[1].days).toEqual({ '2027-03-02': 1 });
});

describe('yan uygulamalar yedeği kendileri birleştirir', () => {
  const store = (o: Record<string, string>) => ({ o, getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => void (o[k] = v), removeItem: (k: string) => void delete o[k] }) as unknown as Storage & { o: Record<string, string> };
  test('Sigarayı Bırak: şimdiki gün korunur, eksik gün gelir, bırakılan kayıt kalkar', () => {
    const S = { ...GECER.bos(), girdi: true, uid: 'ben', gun: { '2027-03-02': { d: 0, z: 9 } } };
    const d = store({ 'gecer/v1/yedek': JSON.stringify({ ...GECER.bos(), girdi: true, gun: { '2027-03-01': { d: 1, z: 1 }, '2027-03-02': { d: 1, z: 1 } } }) });
    expect(yedekAl('gecer/v1', S, GECER, d)).toBe(true);
    expect(S.uid).toBe('ben');
    expect([S.gun['2027-03-01'].d, S.gun['2027-03-02'].d]).toEqual([1, 0]);
    expect(Object.keys(d.o)).toEqual(['gecer/v1']);
  });
  test('Kitap Oku ve İngilizce Öğren boş cihazda bütünüyle geri gelir', () => {
    const kitap = { ...KITAP.bos(), girdi: true, kitap: { k1: { ad: 'Roman', sayfa: 200, durum: 'okuyorum', z: 5 } } };
    const S = KITAP.bos();
    yedekAl('kitap/v1', S, KITAP, store({ 'kitap/v1/yedek': JSON.stringify(kitap) }));
    expect(S).toMatchObject({ girdi: true, kitap: { k1: { ad: 'Roman' } } });
    const D = DILE.bos();
    yedekAl('ingilizce/v1', D, DILE, store({ 'ingilizce/v1/yedek': JSON.stringify({ ...DILE.bos(), girdi: true, kelime: { coffee: { d: 2, t: '2027-03-01', z: 1 } } }) }));
    expect(D).toMatchObject({ girdi: true, kelime: { coffee: { d: 2 } } });
  });
  test('bozuk yedek kaydı bozmaz', () => {
    const S = GECER.bos();
    expect(yedekAl('gecer/v1', S, GECER, store({ 'gecer/v1/yedek': '{' }))).toBe(false);
    expect(S).toEqual(GECER.bos());
  });
});
test('gece dört uygulamada aynı saatte biter', () => {
  expect(geceMi(new Date(2027, 2, 18, NIGHT_ENDS - 1, 59))).toBe(true);
  expect(geceMi(new Date(2027, 2, 18, NIGHT_ENDS))).toBe(false);
});
test('giriş yapmayana tarayıcısına göre doğru uyarı', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
  expect(kayipYazi(iphone, false)).toMatch(/^Safari/);
  expect(kayipYazi(iphone, true)).toMatch(/^Tarayıcının/);
  expect(kayipYazi('Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0 Mobile Safari/537.36', false)).toMatch(/^Tarayıcının/);
});
