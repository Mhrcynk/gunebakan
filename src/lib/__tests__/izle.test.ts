/** Devamı Var: bölümler, iki zincir türü, bitiş hesabı, arkadaşla izleme ve aramalar */
import { haftaHedefi } from '../../../ortak/bag';
import { toDay } from '../calendar';
import { Chain, goalOf } from '../chains';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const K = require('../../../public/izle/kayit.js');

const T = '2027-01-14';
const AN = Date.parse(`${T}T09:00:00Z`);
const dizi = (over = {}) => ({ ad: 'Kuzey Feneri', tur: 'dizi', durum: 'izliyorum', yer: 9, sez: [5, 10], gelen: { 15: '2027-03-18T17:00:00+00:00' }, sonu: false, tv: 7, z: 1, ...over });
const izleme = (l: [string, number, string?][], y = 'd') => Object.fromEntries(l.map(([g, b, satir], i) => [`o${y}${i}`, { y, g, b, satir: satir ?? '', z: i }]));
const kur = (over = {}) => ({ ...K.bos(), tek: { tur: { d: 'izle', hafta: 3, bas: '2027-01-01', z: 1 } }, yapim: { d: dizi() }, izleme: izleme([['2027-01-08', 6], ['2027-01-10', 7], ['2027-01-12', 8], ['2027-01-12', 9, 'Mektubu kimin yazdığı belli değil']]), ...over });
const sinir = (kac = 2, over = {}) => kur({ tek: { tur: { d: 'sinir', kac, hafta: 5, bas: '2027-01-11', z: 1 } }, ...over });

test('bölümün yeri: sezon, numara, yayında olanlar', () => {
  const y = dizi();
  expect([K.toplam(y), K.yayinda(y, AN), K.acik(y, AN)]).toEqual([15, 14, 5]);
  expect(K.yeri(y, 5)).toEqual({ i: 0, s: 1, n: 5 });
  expect(K.yeri(y, 10)).toEqual({ i: 1, s: 2, n: 5 });
  expect(K.yeri(dizi({ adno: true }), 10).n).toBe(10);
  expect(K.yeri(dizi({ sad: [2015, 2016] }), 6)).toEqual({ i: 1, s: 2016, n: 1 });
  expect(K.sezon(y, 1)).toEqual({ ilk: 6, son: 15, ad: 2 });
  expect(K.yeniBolum(y, AN)).toEqual({ b: 15, an: Date.parse('2027-03-18T17:00:00Z') });
  // Yayın anı gelince kendiliğinden açılır
  expect([K.yayinda(y, Date.parse('2027-03-18T18:00:00Z')), K.yeniBolum(y, Date.parse('2027-03-18T18:00:00Z'))]).toEqual([15, null]);
});
test('ana ekrana izlenecek bölümü olan dizi gelir', () => {
  const s = kur({ yapim: { d: dizi(), e: dizi({ ad: 'Sarı Vagon', yer: 14 }), f: { ad: 'Uzun Kış', tur: 'film', durum: 'sirada' } } });
  expect(K.secili(s, AN)).toBe('d');
  s.tek = { ...s.tek, secili: { id: 'e' } } as never;
  expect(K.secili(s, AN)).toBe('d');
  expect(K.secili({ ...s, yapim: { e: s.yapim.e } }, AN)).toBe('e');
  expect(K.secili(K.bos(), AN)).toBeNull();
});
test('kaldığın yer son bölümün satırıdır, atlanan bölümden sonra gösterilmez', () => {
  expect(K.kaldigi(kur(), 'd')).toBe('Mektubu kimin yazdığı belli değil');
  expect(K.kaldigi(kur({ yapim: { d: dizi({ yer: 11 }) } }), 'd')).toBe('');
});
test('izledikçe: izlenen gün parça olur', () => {
  const s = kur();
  expect(['2027-01-11', '2027-01-12', T].map((g) => K.gunDurumu(s, g))).toEqual([null, 1, null]);
  expect(K.halka(s, T)).toEqual({ hedef: 3, n: 1, dolu: 1 });
  expect(K.gunDurumu({ ...s, gun: { '2027-01-12': { d: 0 } } }, '2027-01-12')).toBe(0);
  expect(K.isaretliGunler(s)).toEqual(['2027-01-08', '2027-01-10', '2027-01-12']);
});
test('sınırda: gün kapatılınca parça olur, sınır geçilince olmaz, izlenmeyen gün de kapatılabilir', () => {
  const s = sinir();
  expect(K.gunDurumu(s, '2027-01-12')).toBeNull();
  const kapali = { ...s, gun: { '2027-01-12': { d: 1 }, '2027-01-13': { d: 1 } } };
  expect([K.gunDurumu(kapali, '2027-01-12'), K.gunDurumu(kapali, '2027-01-13')]).toEqual([1, 1]);
  expect(K.gunDurumu({ ...sinir(1), gun: kapali.gun }, '2027-01-12')).toBe(0);
  // Kapatılmamış son gün sorulur, geçilen gün sorulmaz
  expect(K.unutulan(s, T)).toBe('2027-01-13');
  expect(K.unutulan({ ...s, gun: { '2027-01-13': { d: 1 } } }, T)).toBe('2027-01-12');
  expect(K.unutulan(kapali, T)).toBeNull();
  expect(K.unutulan(kur(), T)).toBeNull();
});
test('tür değişince eski günlerin parçası değişmez', () => {
  const s = kur();
  const once = K.isaretliGunler(s);
  const y = { ...s, gun: K.sabitle(s, T, 9), tek: { tur: { d: 'sinir', kac: 1, hafta: 5, bas: T } } };
  expect(K.isaretliGunler(y)).toEqual(once);
  const s2 = { ...sinir(1), gun: { '2027-01-13': { d: 1, z: 1 } } };
  const y2 = { ...s2, gun: K.sabitle(s2, T, 9), tek: { tur: { d: 'izle', hafta: 3, bas: T } } };
  expect(['2027-01-12', '2027-01-13'].map((g) => K.gunDurumu(y2, g))).toEqual([0, 1]);
});
test('halka Günebakan ile aynı hedefi kullanır', () => {
  const zincir = { goal: 4, start: '2027-01-13', past: {} } as unknown as Chain;
  const hafta = haftaHedefi(zincir, '2027-01-11');
  expect(hafta).toBe(goalOf(zincir, toDay('2027-01-11')));
  expect(K.halka({ ...kur(), tek: { zincir: { id: 'x', hafta: 5, bas: '2027-01-13' } } }, T).hedef).toBe(5);
  expect(K.halka({ ...kur(), tek: { zincir: { id: 'x', hafta: 5, bas: '2027-01-15' } } }, T).hedef).toBe(3);
});
test('bitiş: son üç haftanın hızı, yayın gününden önce bitmez', () => {
  expect(K.bitis(kur(), 'd', T)).toEqual({ gun: '2027-03-18', hafta: 4, kalan: 6 });
  expect(K.bitis(kur({ yapim: { d: dizi({ gelen: {} }) } }), 'd', T)).toEqual({ gun: '2027-01-22', hafta: 4, kalan: 6 });
  expect(K.bitis(kur({ izleme: izleme([['2027-01-12', 9]]) }), 'd', T)).toBeNull();
  expect(K.bitis(kur({ yapim: { d: dizi({ yer: 15 }) } }), 'd', T)).toBeNull();
});
test('haftanın özeti ve silinen yapım', () => {
  const s = kur({ yapim: { d: dizi(), f: { ad: 'Uzun Kış', tur: 'film', durum: 'bitti', son: '2027-01-13' } } });
  s.izleme = { ...s.izleme, x: { y: 'f', g: '2027-01-13', b: 1 } } as never;
  expect(K.haftalar(s)).toEqual({ '2027-01-04': '2 bölüm', '2027-01-11': '2 bölüm, 1 film' });
  s.yapim.d = { ...s.yapim.d, sil: true } as never;
  expect(K.haftalar(s)).toEqual({ '2027-01-11': '1 film' });
  expect([45, 60, 112].map(K.sureYazi)).toEqual(['45 dakika', '1 saat', '1 saat 52 dakika']);
});
test('arkadaşa yalnızca birlikte izlenen gider, satır sen izleyince açılır', () => {
  expect(K.paylasim(kur())).toEqual({});
  const s = kur({ yapim: { d: dizi({ ortak: true }), g: dizi({ ad: 'Gizli', tv: 9 }) } });
  expect(K.paylasim(s)).toEqual({ tv7: { ad: 'Kuzey Feneri', tur: 'dizi', yer: 9, kac: 15, tv: 7, satir: { 9: 'Mektubu kimin yazdığı belli değil' } } });
  const onun = { yer: 11, kac: 15, satir: { 8: 'sekiz', 10: 'on', 11: 'on bir' } };
  expect(K.satirlari(dizi(), onun)).toEqual({ acik: [{ b: 8, m: 'sekiz' }], kapali: [{ b: 10, m: 'on' }] });
  expect(K.satirlari(dizi({ yer: 11 }), onun).acik.map((x: { b: number }) => x.b)).toEqual([11, 10, 8]);
  expect(K.anahtar({ tur: 'film', ad: 'Uzun Kış' })).toBe('film-uzun-kis');
});
test('iki cihaz: sonra yazılan kazanır, eşitleme sıraya bağlı değildir', () => {
  const a = K.agac(kur());
  const b = K.agac(kur({ yapim: { d: dizi({ yer: 10, z: 5 }) }, izleme: izleme([['2027-01-14', 10]], 'q') }));
  expect(K.ayni(K.birlestir(a, b), K.birlestir(b, a))).toBe(true);
  expect(K.birlestir(a, b).yapim.d.yer).toBe(10);
  expect(Object.keys(K.birlestir(a, b).izleme)).toHaveLength(5);
  expect(K.onar({ yapim: { d: 5, e: { ad: 'x' } }, izleme: null }).yapim).toEqual({ e: { ad: 'x' } });
});

const bolum = (season: number, number: number, airstamp: string | null, name = '') => ({ season, number, airstamp, name });
test('TVmaze bölümleri: sezonlar, gelecek bölümler, sıfırlanmayan numara', () => {
  const l = [1, 2, 3, 4, 5].map((n) => bolum(n < 4 ? 1 : 2, n < 4 ? n : n - 3, n < 5 ? `2027-01-0${n}T17:00:00+00:00` : '2027-01-15T17:00:00+00:00', `${n}. Bölüm`));
  const d = { status: 'Running', averageRuntime: 120, _embedded: { episodes: l } };
  expect(K.bolumler(d, AN)).toEqual({ sez: [3, 2], gelen: { 5: '2027-01-15T17:00:00+00:00' }, sonu: false, adno: true, sure: 120 });
  expect(K.bolumler({ status: 'Ended', _embedded: { episodes: [bolum(1, 1, null), bolum(1, 2, null)] } }, AN)).toMatchObject({ sez: [2], sonu: true, gelen: { 1: expect.any(String), 2: expect.any(String) } });
  expect(K.bolumler({ _embedded: { episodes: [] } }, AN)).toBeNull();
  // Değişen yoksa kayda dokunulmaz, eksilen bölüm izleneni geri almaz
  const y = { ...dizi({ yer: 4 }), ...K.bolumler(d, AN) };
  expect(K.guncelle(y, K.bolumler(d, AN))).toBeNull();
  expect(K.guncelle(y, K.bolumler(d, Date.parse('2027-02-16')))).toMatchObject({ yer: 4, gelen: {} });
  // Yeni gelen bölüm bir hafta boyunca haber verilir
  expect(['2027-01-14', '2027-01-16', '2027-01-23'].map((g) => K.yeniGeldi(y, Date.parse(g)))).toEqual([false, true, false]);
  expect(K.yeniBolum(dizi({ gelen: { 15: '9999-12-31T00:00:00+00:00' } }), AN)).toBeNull();
  expect(K.guncelle(dizi({ yer: 9 }), K.bolumler(d, AN))).toBeNull();
});
test('Wikidata: Türkçe ad öne gelir, Türkçesi yoksa ötekisi yazılır', () => {
  const sayfa = (pageid: number, index: number, label?: string, description?: string) => ({ pageid, index, title: `Q${pageid}`, ...(label || description ? { entityterms: { ...(label && { label: [label] }), ...(description && { description: [description] }) } } : null) });
  const tr = { query: { pages: { 1: sayfa(1, 2, 'Kış Uykusu', "Nuri Bilge Ceylan'ın 2014 yapımı filmi"), 2: sayfa(2, 1), 3: sayfa(3, 3) } } };
  const en = { query: { pages: { 1: sayfa(1, 2, 'Winter Sleep', '2014 film'), 2: sayfa(2, 1, 'Winter Song', '1999 film') } } };
  expect(K.varliklar(tr, en, 'kış uykusu')).toEqual([{ wd: 'Q1', ad: 'Kış Uykusu', yil: '2014' }, { wd: 'Q2', ad: 'Winter Song', yil: '1999' }]);
  expect(K.varliklar(null, null, 'x')).toEqual([]);
  expect(K.filmSuresi({ claims: { P2047: [{ mainsnak: { datavalue: { value: { amount: '+196', unit: 'http://www.wikidata.org/entity/Q7727' } } } }] } })).toBe(196);
  expect([K.filmSuresi({}), K.tvKimligi({ claims: { P8600: [{ mainsnak: { datavalue: { value: '82' } } }] } }), K.tvKimligi({})]).toEqual([0, 82, 0]);
  expect(K.harman([{ ad: 'Kış' }, { ad: 'Kış Güneşi' }], [{ ad: 'Kış Uykusu' }], 'kış uykusu').map((x: { ad: string }) => x.ad)).toEqual(['Kış Uykusu', 'Kış', 'Kış Güneşi']);
});
