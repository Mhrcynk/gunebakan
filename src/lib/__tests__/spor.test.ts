/** Spor Yap: hesaplar, hazır liste ve birleştirme */
import { dilIle } from '../../../ortak/dil';

/* eslint-disable @typescript-eslint/no-require-imports */
const K = require('../../../public/spor/kayit.js');
const H = require('../../../public/spor/hareketler.js');
const V = require('../../../public/spor/vucut.js');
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
const zincir = (hafta: number) => ({ zincir: { id: 'x', hafta, bas: '2027-01-04' } });
const no = (x: { no: number }) => x.no;
test('program zincirdeki gün sayısı kadardır, azalınca gün silinmez', () => {
  const s = kur();
  expect(K.program(s).map((p: { id: string | null }) => p.id)).toEqual(['p1', 'p2', null]);
  expect([1, 4, 7, 9].map((n) => K.program({ ...s, tek: zincir(n) }).length)).toEqual([1, 4, 7, 7]);
  const bir = { ...s, tek: zincir(1) };
  expect([K.program(bir).map(no), K.kenarda(bir).map(no)]).toEqual([[1], [2]]);
  expect(K.kenarda({ ...s, tek: zincir(4) })).toEqual([]);
  // Üçüncü gün boşken dördüncü kurulursa sırası kaymaz, eski kimlik yeniden kullanılmaz
  const ac = K.acilacak({ ...s, plan: { ...s.plan, g1: { sil: true, s: 9 } } }, 4);
  expect(ac).toEqual([{ id: 'g2', s: 3 }, { id: 'g3', s: 4 }]);
  expect(K.acilacak(s, 2)).toEqual([]);
});
test('günler sırayla gider: kaçan gün bekler, boş günün de sırası gelir, öne alınan öne geçer', () => {
  const s = kur();
  // Son yapılan 2. gündü, 3. gün daha boş
  expect(K.siradaki(s)).toMatchObject({ no: 3, id: null });
  expect(K.siradaki({ ...s, tek: zincir(2) })).toMatchObject({ no: 1, id: 'p1' });
  expect(K.siradaki({ ...s, tek: { secili: { id: 'p1' } } }).no).toBe(1);
  expect(K.siradaki(K.bos())).toMatchObject({ no: 1, id: null });
  // Programda olmayan spor sırayı değiştirmez, programdaki değiştirir
  const t = { ...s, tek: zincir(3), plan: { ...s.plan, p3: { h: '', spor: 'hali', s: 3 } } };
  expect(K.siradaki({ ...t, seans: { ...t.seans, e: { g: '2027-04-07', spor: 'kosu', dk: 60 } } }).no).toBe(3);
  expect(K.sporGunu(t, { g: T, spor: 'hali' })).toBe('p3');
  expect(K.sporGunu(t, { g: T, spor: 'kosu' })).toBeNull();
  const u = { ...t, seans: { ...t.seans, e: { g: '2027-04-07', spor: 'hali', dk: 60, p: 'p3' } } };
  expect([K.siradaki(u).no, K.sporGunu(u, { g: T, spor: 'hali' })]).toEqual([1, null]);
  expect(K.haftaProgrami(u, T).map((p: { yapilan: string | null }) => p.yapilan)).toEqual([null, '2027-04-05', '2027-04-07']);
  // Programın dışında kalan günün yapılması sırayı bozmaz
  expect(K.siradaki({ ...s, tek: zincir(1) }).no).toBe(1);
  expect([K.planAdi(s, 'p2'), K.planAdi({ ...s, plan: { p2: { ad: 'İtiş', h: '', s: 1 } } }, 'p2')]).toEqual(['2. gün', 'İtiş']);
});
test('her hazır hareketin çalıştırdığı yer bellidir ve vücutta çizilir', () => {
  expect(Object.keys(H.KAS).sort()).toEqual(Object.keys(H.L).sort());
  const cizilen = new Set([...Object.keys(V.YUZ.on), ...Object.keys(V.YUZ.arka)]);
  expect([...cizilen].sort()).toEqual([...H.KASLAR].sort());
  for (const k of Object.keys(H.L)) {
    const { ana, yan } = H.kas(k);
    expect([k, ana.length > 0, [...ana, ...yan].length]).toEqual([k, true, H.KAS[k].split(/[ |]/).length]);
  }
  for (const d of ['tr', 'en'] as const) expect(new Set(dilIle(d, () => H.KASLAR.map(H.kasAdi))).size).toBe(H.KASLAR.length);
  for (const sp of K.SPORLAR) expect(H.sporKas(sp).length).toBeGreaterThan(0);
  expect(H.sporKas('baska')).toEqual([]);
});
test('vücut güç artışını gösterir: çalıştı, güçlendi, çok güçlendi', () => {
  const s = kur({ seans: { a: seans('2027-03-01', 'squat:40x8;bench:40x8;kurek:30x10;ozel:20x8'), b: seans('2027-04-05', 'squat:60x8;bench:42.5x8;kurek:30x10;ozel:25x8') }, hareket: { ozel: { ad: 'Topla sıkma', tur: 'a', kas: 'karin' } } });
  expect(K.gucKaslari(s)).toMatchObject({ onbacak: 3, kalca: 3, gogus: 2, sirt: 1, omuz: 1, arkabacak: 1, karin: 3 });
  expect(K.gucKaslari(s).baldir).toBeUndefined();
  expect([K.onde(s, K.gucKaslari(s)), K.kasSatirlari(s, 'onbacak')]).toEqual(['onbacak', [['Squat', '40 kg’dan 60 kg’a']]]);
  // Hafif geçen bir gün çizimi soldurmaz; ağırlığı artırıp tekrarı yarıya indirmek "çok" sayılmaz
  const hafif = { ...s, seans: { ...s.seans, c: seans('2027-04-07', 'squat:30x8') } };
  expect(K.artis(hafif, 'squat').duzey).toBe(3);
  expect(K.artis({ ...s, seans: { a: seans('2027-03-01', 'bench:40x12'), b: seans('2027-04-05', 'bench:52x5') } }, 'bench').duzey).toBe(2);
  // Ağırlık aynı kalıp tekrar arttıysa tekrar yazar
  const t = { ...s, seans: { a: seans('2027-03-01', 'bench:40x8'), b: seans('2027-04-05', 'bench:40x10') } };
  expect([K.artis(t, 'bench').duzey, K.artisYazi(t, 'bench')]).toEqual([2, '8 tekrardan 10 tekrara']);
});
test('haftada iki gün: asıl çalıştığı gün bir, yardımcı olduğu gün yarım sayılır, aynı gün iki kez sayılmaz', () => {
  const s = kur({ seans: { a: seans('2027-04-01', 'baldir:20x15'), b: seans('2027-04-06', 'bench:40x8,40x8,40x8;egikdambil:12x10,12x10,12x10'), c: { g: '2027-04-07', spor: 'yuzme', dk: 40 } } });
  const t = K.haftaSikligi(s, T);
  expect(t).toMatchObject({ gogus: 1, omuz: 1, arkakol: 1, sirt: 0.5 });
  expect(t.baldir).toBeUndefined();
  expect(K.sikDuzey({ gogus: 2, omuz: 1.5, sirt: 1, pazi: 0.5 })).toEqual({ gogus: 3, omuz: 2, sirt: 2, pazi: 1 });
  expect(K.eksikler({ ...Object.fromEntries(H.BUYUK.map((k: string) => [k, 2])), pazi: 1, baldir: 0.5 })).toEqual(['baldir', 'pazi']);
  expect(K.kasSatirlari(s, 'gogus', T)).toEqual([['Bench press', '3 set'], [H.ad('egikdambil'), '3 set']]);
  expect(K.kasSatirlari(s, 'sirt', T)).toEqual([['Yüzme', '1 kez']]);
  expect([K.onde(s, K.sikDuzey(t), T), K.onde(K.bos(), {})]).toEqual(['gogus', null]);
  const d = { ...s, seans: { ...s.seans, d: seans(T, 'bench:42.5x8;plank:0x30') } };
  expect(K.seansKaslari(d, 'd')).toMatchObject({ gogus: 3, omuz: 1, karin: 2 });
});
test('vücuda dokununca altındaki ya da en yakın yer bulunur', () => {
  expect([V.bul('on', 120, 95), V.bul('on', 80, 95), V.bul('arka', 120, 215), V.bul('on', 100, 20), V.bul('on', 4, 400)]).toEqual(['gogus', 'gogus', 'kalca', null, null]);
  const svg = V.ciz('on', { gogus: 3, omuz: 1 }, { sec: 'gogus', etiket: (k: string) => k });
  expect(svg.match(/role="button"/g)).toHaveLength(Object.keys(V.YUZ.on).length);
  expect(svg).not.toContain('NaN');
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
  expect(['squat', 'plank', 'kurek'].map((k) => K.artisYazi(s, k))).toEqual(['55 kg’dan 57,5 kg’a', '30 saniyeden 1 dakikaya', '45 kg']);
  expect(dilIle('en', () => ['squat', 'plank'].map((k) => K.artisYazi(s, k)))).toEqual(['55 kg to 57.5 kg', '30 seconds to 1 minute']);
  const t = { ...s, seans: { a: seans('2027-04-01', 'sinav:0x8,0x6;plank:0x60'), b: seans('2027-04-02', 'sinav:0x12;plank:0x75') } };
  expect([K.artisYazi(t, 'sinav'), K.artisYazi(t, 'plank')]).toEqual(['8 tekrardan 12 tekrara', '1 dakikadan 75 saniyeye']);
  const lb = { ...s, tek: { ayar: { birim: 'lb' } }, seans: { a: seans('2027-04-01', `squat:${K.kiloYap(45, 'lb')}x8`), b: seans('2027-04-02', `squat:${K.kiloYap(95, 'lb')}x8`) } };
  expect(K.artisYazi(lb, 'squat')).toBe('45 lb’den 95 lb’ye');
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
test('hazır liste yazdıkça bulur, adlar İngilizce ve tektir, Türkçe sözle de bulunur, kimlikler kayda uygundur', () => {
  const bul = (q: string) => H.ara(q).map((x: { ad: string }) => x.ad);
  expect(bul('çekiş').slice(0, 1)).toEqual(['Seated row']);
  expect(bul('cekis')).toEqual(bul('ÇEKİŞ'));
  expect(bul('bench press')).toContain('Bench press');
  expect(bul('sinav')[0]).toBe('Push-up');
  expect(bul('zzz')).toEqual([]);
  expect(dilIle('en', () => bul('row')[0])).toBe('Seated row');
  const ids = Object.keys(H.L);
  expect(ids.filter((i) => !/^[a-z]+$/.test(i))).toEqual([]);
  expect(dilIle('tr', () => ids.map((i) => H.ad(i)))).toEqual(dilIle('en', () => ids.map((i) => H.ad(i))));
  expect(new Set(ids.map((i) => H.ad(i))).size).toBe(ids.length);
  expect(H.BUYUK.filter((k: string) => H.kasinkiler(k).length < 2)).toEqual([]);
  expect(ids.filter((i) => !['a', 't', 's'].includes(H.L[i][0]))).toEqual([]);
});
