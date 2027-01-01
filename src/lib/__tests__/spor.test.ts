/** Spor Yap: hesaplar, hazır liste ve birleştirme */
import { dilIle } from '../../../ortak/dil';

/* eslint-disable @typescript-eslint/no-require-imports */
const K = require('../../../public/spor/kayit.js');
const H = require('../../../public/spor/hareketler.js');
/* eslint-enable @typescript-eslint/no-require-imports */

const T = '2027-04-08';
const seans = (g: string, h: string, over = {}) => ({ g, h, dk: 48, p: 'p1', z: 1, ...over });
const kur = (over = {}) => ({
  ...K.bos(),
  hareket: { squat: { hedef: 8 }, plank: {}, ozel: { ad: 'Ayakta kürek', tur: 'a' } },
  plan: { p1: { h: 'squat kurek plank', s: 1 }, p2: { h: 'bench', s: 2 } },
  seans: { a: seans('2027-03-25', 'squat:55x8,55x8,55x8;plank:0x30'), b: seans('2027-04-01', 'squat:57.5x8,57.5x8,57.5x7;kurek:45x9;plank:0x45'), c: seans('2027-04-05', 'squat:57.5x8,57.5x8,57.5x8;kurek:45x9;plank:0x60', { p: 'p2' }) },
  ...over,
});

test('geçen sefer ne yapıldıysa o hazır gelir, ilk kez yapılanda hedef yazar', () => {
  expect(K.hazirla(kur(), 'squat')).toEqual([8, 8, 8].map((n) => ({ kg: 57.5, n, y: 0 })));
  // Geçen sefer tek set yapıldıysa kalan setler onun gibidir
  expect(K.hazirla(kur(), 'kurek')).toEqual([9, 9, 9].map((n) => ({ kg: 45, n, y: 0 })));
  expect(K.hazirla(kur(), 'bench')).toEqual([8, 8, 8].map((n) => ({ kg: 0, n, y: 0 })));
  expect(K.hareket(kur(), 'ozel')).toMatchObject({ ad: 'Ayakta kürek', set: 3, hedef: 10, dinlen: 120, artis: 2.5 });
  expect(K.hareket(kur({ tek: { ayar: { dinlen: 90, birim: 'lb' } } }), 'squat').dinlen).toBe(90);
});
test('sıradaki antrenman son yapılandan sonrakidir, Düzenle’de seçilen öne geçer', () => {
  expect(K.siradaki(kur())).toBe('p1');
  const s = kur();
  s.seans = { ...s.seans, d: seans('2027-04-06', 'squat:60x8') } as never;
  expect(K.siradaki(s)).toBe('p2');
  expect(K.siradaki({ ...s, tek: { secili: { id: 'p1' } } })).toBe('p1');
  // Başka bir spor sırayı değiştirmez, silinen antrenman sırada olmaz
  s.seans = { ...s.seans, e: { g: '2027-04-07', spor: 'hali', dk: 60 } } as never;
  expect(K.siradaki(s)).toBe('p2');
  expect(K.siradaki({ ...s, plan: { ...s.plan, p2: { ...s.plan.p2, sil: true } } })).toBe('p1');
  expect(K.siradaki(K.bos())).toBeNull();
  // Daha hareket eklenmemiş antrenman sırayı tutmaz
  expect(K.siradaki({ ...s, plan: { ...s.plan, p3: { h: '', s: 0 } }, tek: { secili: { id: 'p3' } } })).toBe('p2');
  expect([K.planAdi(s, 'p2'), K.planAdi({ ...s, plan: { p2: { ad: 'İtiş', h: '', s: 1 } } }, 'p2')]).toEqual(['2. antrenman', 'İtiş']);
});
test('hedef iki kez üst üste, aynı ağırlıkla ve her sette tutunca söylenir', () => {
  const s = kur();
  expect(K.tutturdu(s, 'squat')).toBe(false);
  s.seans = { ...s.seans, d: seans('2027-04-07', 'squat:57.5x8,57.5x9,57.5x8') } as never;
  expect(K.tutturdu(s, 'squat')).toBe(true);
  s.seans = { ...s.seans, d: seans('2027-04-07', 'squat:60x8,60x8,60x8') } as never;
  expect(K.tutturdu(s, 'squat')).toBe(false);
  s.seans = { ...s.seans, d: seans('2027-04-07', 'squat:57.5x8,57.5x8') } as never;
  expect(K.tutturdu(s, 'squat')).toBe(false);
});
test('bitişte yalnızca artan yazar: önce ağırlık, ağırlık aynıysa tekrar', () => {
  const s = kur();
  s.seans = { ...s.seans, d: seans(T, 'squat:60x8,60x6;kurek:45x10;plank:0x40;bench:40x8') } as never;
  expect(K.artanlar(s, 'd')).toEqual([{ k: 'squat', tur: 'kg', a: 57.5, b: 60 }, { k: 'kurek', tur: 'n', a: 9, b: 10 }]);
  expect(K.artanlar(s, 'a')).toEqual([]);
});
test('gelişim satırı iki dilde doğru ekle yazılır', () => {
  const s = kur();
  expect(['squat', 'plank', 'kurek'].map((k) => K.gidisYazi(s, k))).toEqual(['55 kg’dan 57,5 kg’a', '30 saniyeden 1 dakikaya', '45 kg']);
  expect(dilIle('en', () => ['squat', 'plank'].map((k) => K.gidisYazi(s, k)))).toEqual(['55 kg to 57.5 kg', '30 seconds to 1 minute']);
  const t = { ...s, seans: { a: seans('2027-04-01', 'sinav:0x8,0x6;plank:0x60'), b: seans('2027-04-02', 'sinav:0x12;plank:0x75') } };
  expect([K.gidisYazi(t, 'sinav'), K.gidisYazi(t, 'plank')]).toEqual(['8 tekrardan 12 tekrara', '1 dakikadan 75 saniyeye']);
  const lb = { ...s, tek: { ayar: { birim: 'lb' } }, seans: { a: seans('2027-04-01', `squat:${K.kiloYap(45, 'lb')}x8`), b: seans('2027-04-02', `squat:${K.kiloYap(95, 'lb')}x8`) } };
  expect(K.gidisYazi(lb, 'squat')).toBe('45 lb’den 95 lb’ye');
  expect(K.yapilanHareketler(s)).toEqual(['squat', 'kurek', 'plank']);
});
test('libre kilograma çevrilip geri gelince aynı kalır', () => {
  for (let v = 0; v <= 600; v += 2.5) expect(K.goster(K.kiloYap(v, 'lb'), 'lb')).toBe(v);
  for (let v = 0; v <= 300; v += 1.25) expect(K.goster(K.kiloYap(v, 'kg'), 'kg')).toBe(v);
});
test('setler kısa yazılır ve aynen geri okunur, bozuk kayıt ekranı düşürmez', () => {
  const l = [{ k: 'squat', s: [{ kg: 57.5, n: 8 }, { kg: 20.412, n: 7 }] }, { k: 'plank', s: [{ kg: 0, n: 45 }] }];
  expect(K.yapilan(K.yapilanYaz(l))).toEqual(l);
  for (const h of [undefined, null, 5, '', ';;', 'squat', 'squat:', ':8x1']) expect(K.yapilan(h)).toEqual([]);
  expect(K.onar({ seans: 5, plan: { a: 3, b: { h: 4 } }, acik: { g: 'x' } })).toMatchObject({ seans: {}, acik: null });
  expect(K.planlar(K.onar({ plan: { b: { h: 4 } } }))[0].h).toEqual([]);
});
test('biten antrenmana yalnızca yapılan setler yazılır, unutulan sayaç süreyi uzatmaz', () => {
  const b = Date.parse('2027-04-08T17:00:00Z');
  const a = { p: 'p1', g: T, b, son: b + 40 * 6e4, h: [{ k: 'squat', s: [{ kg: 60, n: 8, y: 1 }, { kg: 60, n: 8, y: 0 }] }, { k: 'plank', s: [{ kg: 0, n: 30, y: 0 }] }] };
  expect(K.bitir(a, b + 48 * 6e4)).toEqual({ g: T, dk: 48, p: 'p1', h: 'squat:60x8' });
  expect(K.bitir(a, b + 600 * 6e4).dk).toBe(40);
  expect(K.acikSay(a)).toEqual({ n: 3, y: 1 });
});
test('halka zincirin hedefiyle, zincir yoksa üç günle çizilir', () => {
  const s = kur();
  s.seans = { ...s.seans, d: { g: '2027-04-07', spor: 'hali', dk: 60 } } as never;
  expect(K.halka(s, T)).toMatchObject({ hedef: 3, n: 2, sayilan: 2, dolu: 2 });
  expect(K.halka({ ...s, tek: { zincir: { id: 'x', hafta: 5, bas: '2027-04-07' } } }, T).hedef).toBe(5);
  expect([K.gunDurumu({ ...s, gun: { '2027-04-07': { d: 0 }, '2027-04-06': { d: 1 } } }, '2027-04-07'), K.gunDurumu(s, T)]).toEqual([0, null]);
});
test('Günebakan’a giden özet: hafta ve ay, iki dilde', () => {
  const s = kur();
  s.seans = { ...s.seans, d: { g: '2027-04-07', spor: 'hali', dk: 60 }, e: { g: '2027-04-08', spor: 'baska', ad: 'Pilates', dk: 45 } } as never;
  expect(K.haftalar(s)).toEqual({ '2027-03-22': '1 antrenman', '2027-03-29': '1 antrenman', '2027-04-05': '1 antrenman, 1 halı saha, 1 pilates' });
  expect(K.aylar(s)).toEqual({ '2027-03': '2 antrenman', '2027-04': '1 antrenman, 1 halı saha, 1 pilates' });
  expect(dilIle('en', () => K.haftalar(s)['2027-04-05'])).toBe('1 workout, 1 football session, 1 pilates session');
  expect(K.haftalar({ ...s, seans: { ...s.seans, a: { ...s.seans.a, sil: true } } })['2027-03-22']).toBe('');
  s.seans = { ...s.seans, f: { g: '2027-04-08', spor: 'kosu', dk: 30 } } as never;
  expect(K.haftalar(s)['2027-04-05']).toBe('1 antrenman, 3 başka spor');
  expect(K.sporlar(s).map((x: { ad: string; l: unknown[] }) => [x.ad, x.l.length])).toEqual([['Koşu', 1], ['Pilates', 1], ['Halı saha', 1]]);
});
test('iki cihaz hangi sırayla birleşirse birleşsin aynı kaydı bulur', () => {
  const a = kur({ hareket: { squat: { hedef: 8, z: 5 } } });
  const b = kur({ hareket: { squat: { hedef: 10, z: 7 } }, seans: { a: { ...seans('2027-03-25', 'squat:50x8'), sil: true, z: 9 } } });
  expect(K.birlestir(a, K.agac(b))).toEqual(K.birlestir(b, K.agac(a)));
  expect(K.birlestir(a, K.agac(b)).hareket.squat.hedef).toBe(10);
  expect(K.seanslar({ ...a, ...K.birlestir(a, K.agac(b)) }).map((x: { id: string }) => x.id)).toEqual(['b', 'c']);
});
test('hazır liste yazdıkça bulur, adlar iki dilde tek ve kimlikler kayda uygundur', () => {
  const bul = (q: string) => H.ara(q).map((x: { ad: string }) => x.ad);
  expect(bul('çekiş').slice(0, 1)).toEqual(['Kürek çekiş']);
  expect(bul('cekis')).toEqual(bul('ÇEKİŞ'));
  expect(bul('bench press')).toContain('Bench pres');
  expect(bul('sinav')[0]).toBe('Şınav');
  expect(bul('zzz')).toEqual([]);
  expect(dilIle('en', () => bul('row')[0])).toBe('Seated row');
  const ids = Object.keys(H.L);
  expect(ids.filter((i) => !/^[a-z]+$/.test(i))).toEqual([]);
  for (const d of ['tr', 'en'] as const) expect(new Set(dilIle(d, () => ids.map((i) => H.ad(i)))).size).toBe(ids.length);
  expect(ids.filter((i) => !['a', 't', 's'].includes(H.L[i][0]))).toEqual([]);
});
