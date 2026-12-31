/** Sayfa Arası: hesaplar ve birleştirme */
import { haftaHedefi } from '../../../ortak/bag';
import { toDay } from '../calendar';
import { Chain, goalOf } from '../chains';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const K = require('../../../public/kitap/kayit.js');

const T = '2027-01-14';
const okuma = (l: [string, number, number?, string?][], k = 'm') => Object.fromEntries(l.map(([g, s, dk, satir], i) => [`o${k}${i}`, { k, g, s, dk: dk ?? 0, satir: satir ?? '', z: i }]));
const kitap = (over = {}) => ({ ad: 'Kürk Mantolu Madonna', yazar: 'Sabahattin Ali', sayfa: 176, durum: 'okuyorum', ilk: 0, bas: '2027-01-08', z: 1, ...over });
const kur = (over = {}) => ({ ...K.bos(), kitap: { m: kitap() }, okuma: okuma([['2027-01-08', 16], ['2027-01-10', 33], ['2027-01-11', 51, 30], ['2027-01-12', 73, 33, 'Defteri okumaya başladı']]), ...over });
const bugunde = () => { const s = kur(); return { ...s, okuma: { ...s.okuma, o9: { k: 'm', g: T, s: 94, dk: 32, z: 9 } } }; };

test('yalnızca sayfa numarası girilir, okunan sayfa hesaplanır', () => {
  expect(K.okumalar(kur(), 'm').map((o: { n: number }) => o.n)).toEqual([16, 17, 18, 22]);
  expect([K.yer(kur(), 'm'), K.kalan(kur(), 'm'), K.dakika(kur(), 'm')]).toEqual([73, 103, 63]);
  // Ortasından başlanan kitap ve geriye dönülen sayfa
  const s = { ...kur(), kitap: { m: kitap({ ilk: 40 }) }, okuma: okuma([['2027-01-08', 50], ['2027-01-09', 45], ['2027-01-10', 60]]) };
  expect(K.okumalar(s, 'm').map((o: { n: number }) => o.n)).toEqual([10, 0, 15]);
  expect(K.yer({ ...kur(), kitap: { m: kitap({ ilk: 40 }) }, okuma: {} }, 'm')).toBe(40);
});
test('silinen okuma sayılmaz, dün için sonradan girilen kayıt sırasını bulur', () => {
  const s = kur();
  s.okuma.om3 = { ...s.okuma.om3, sil: true } as never;
  expect(K.yer(s, 'm')).toBe(51);
  const d = { ...K.bos(), kitap: { m: kitap() }, okuma: { a: { k: 'm', g: T, s: 90 }, b: { k: 'm', g: '2027-01-13', s: 60 } } };
  expect(K.okumalar(d, 'm').map((o: { n: number }) => o.n)).toEqual([60, 30]);
});
test('bu hızla bitiş günü: bugün okunmadan ve okunduktan sonra', () => {
  expect(K.bitis(kur(), 'm', T)).toBe('2027-01-22');
  expect(K.bitis(bugunde(), 'm', T)).toBe('2027-01-21');
  expect(K.bitis({ ...kur(), okuma: okuma([['2027-01-08', 16]]) }, 'm', T)).toBeNull();
  // Uzun aradan sonra yalnızca son üç hafta sayılır, hiç okunmadıysa gün söylenmez
  expect(K.bitis(kur(), 'm', '2027-03-20')).toBeNull();
  expect(K.bitis({ ...kur(), okuma: okuma([['2027-01-08', 100], ['2027-01-09', 176]]) }, 'm', T)).toBeNull();
});
test('şu gün bitsin denirse günlük sayfa, haftalık hedefe göre', () => {
  expect(K.gunluk(bugunde(), 'm', '2027-01-24', T)).toEqual({ her: 9, hafta: 12, kac: 5 });
  expect(K.gunluk(bugunde(), 'm', T, T)).toBeNull();
  expect(K.gunluk(kur(), 'm', T, T)).toEqual({ her: 103, hafta: 103, kac: 5 });
});
test('halka Günebakan’ın haftasıyla aynıdır, elle yapılan değişiklik sayılır', () => {
  expect(K.halka(kur(), T)).toEqual({ hedef: 5, n: 2, sayilan: 2, dolu: 2 });
  expect(K.halka({ ...kur(), tek: { zincir: { id: 'x', hafta: 3, bas: '2027-01-04' } } }, T)).toEqual({ hedef: 3, n: 2, sayilan: 2, dolu: 2 });
  expect(K.halka({ ...kur(), tek: { zincir: { id: 'x', hafta: 5, bas: '2027-01-15' } } }, T).hedef).toBe(3);
  const s = kur({ gun: { '2027-01-11': { d: 0 }, '2027-01-13': { d: 1 } } });
  expect([K.gunDurumu(s, '2027-01-11'), K.gunDurumu(s, '2027-01-13'), K.gunDurumu(s, T)]).toEqual([0, 1, null]);
  expect(K.isaretliGunler(s)).toEqual(['2027-01-08', '2027-01-10', '2027-01-12', '2027-01-13']);
});
test('halkaya o haftanın sayfası ve süresi yazılır', () => {
  expect(K.haftalar(bugunde())).toEqual({ '2027-01-04': '33 sayfa', '2027-01-11': '61 sayfa, 1 sa 35 dk' });
  expect([K.sureYazi(59), K.sureYazi(60), K.sureYazi(0)]).toEqual(['59 dk', '1 sa', '0 dk']);
});
test('zincirin haftalık hedefi Günebakan ile aynı hesaplanır', () => {
  const c = { goal: 4, past: { '2027-01-18': 6 }, start: '2027-01-07', days: {} } as unknown as Chain;
  ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'].forEach((p) => expect(haftaHedefi(c, p)).toBe(goalOf(c, toDay(p))));
});
test('açılan kitap seçilen ya da en son okunandır', () => {
  const s = { ...kur(), kitap: { m: kitap(), t: kitap({ ad: 'Tutunamayanlar', sayfa: 724 }) } };
  expect(K.secili(s)).toBe('m');
  expect(K.secili({ ...s, tek: { secili: { id: 't' } } })).toBe('t');
  expect(K.secili({ ...s, tek: { secili: { id: 'yok' } } })).toBe('m');
  expect(K.secili(K.bos())).toBeNull();
  expect(K.gecenSatir(s, 'm')).toBe('Defteri okumaya başladı');
  expect(K.gecenSatir(s, 't')).toBe('');
});
test('alıntı kitap bitince bir hafta ve bir ay sonra birer kez döner', () => {
  const s = { ...kur(), kitap: { m: kitap({ durum: 'bitti', son: '2027-01-21' }) }, alinti: { a: { k: 'm', m: 'cümle', s: 12, g: T } } };
  const don = (b: string, over = {}) => K.donen({ ...s, alinti: { a: { ...s.alinti.a, ...over } } }, b)?.kez ?? null;
  expect([don('2027-01-27'), don('2027-01-28'), don('2027-01-28', { goz: 1 }), don('2027-02-20', { goz: 1 }), don('2027-03-20', { goz: 2 })]).toEqual([null, 1, null, 2, null]);
  expect(K.donen({ ...s, kitap: { m: kitap() } }, '2027-03-20')).toBeNull();
});
test('arama: Türkçe baskının adı seçilir, aynı kitap bir kez çıkar', () => {
  const docs = [
    { title: 'Tutunamayanlar', author_name: ['Oğuz Atay'] },
    { title: 'Tutunamayanlar', author_name: ['Oguz Atay'], number_of_pages_median: 671 },
    { title: 'Atomic Habits', author_name: ['James Clear'], number_of_pages_median: 322, editions: { docs: [{ title: 'Atomik Alışkanlıklar' }] } },
  ];
  expect(K.sonuclar({ docs }, 'tutunamayanlar').slice(0, 1)).toEqual([{ ad: 'Tutunamayanlar', yazar: 'Oğuz Atay', sayfa: 671 }]);
  expect(K.sonuclar({ docs: [docs[2]] }, 'atomik alışkanlıklar')).toEqual([{ ad: 'Atomik Alışkanlıklar', yazar: 'James Clear', sayfa: 322 }]);
  expect(K.sonuclar({ docs: [docs[2]] }, 'atomic habits')[0].ad).toBe('Atomic Habits');
  const rus = { title: 'Suç ve Ceza', author_name: ['Фёдор Михайлович Достоевский'], author_alternative_name: ['Ф. Достоевский', 'Dostoevsky, Fyodor', 'Fiodor . . . [et al. ] Dostoevskiï', 'Fyodor Mikhailovich Dostoyevsky', 'Fiodor Dostoievski'], number_of_pages_median: 521 };
  expect(K.sonuclar({ docs: [rus] }, 'suç ve ceza')[0].yazar).toBe('Fyodor Mikhailovich Dostoyevsky');
  expect(K.sonuclar({ docs: [{ ...rus, author_alternative_name: undefined }] }, 'suç')[0].yazar).toBe(rus.author_name[0]);
  expect(K.sonuclar(null, 'x')).toEqual([]);
  expect([K.isbn('978-975-363-802-9'), K.isbn('kürk'), K.isbn('080442957x')]).toEqual(['9789753638029', null, '080442957X']);
});
test('iki cihazın kaydı sıraya bağlı olmadan birleşir, bozuk kayıt açılır', () => {
  const a = K.agac(kur());
  const b = K.agac({ ...kur(), okuma: okuma([['2027-01-13', 80]], 'n'), kitap: { m: kitap({ hedef: '2027-01-24', z: 5 }) } });
  expect(K.ayni(K.birlestir(a, b), K.birlestir(b, a))).toBe(true);
  expect(Object.keys(K.birlestir(a, b).okuma)).toHaveLength(5);
  expect(K.birlestir(a, b).kitap.m.hedef).toBe('2027-01-24');
  expect(K.onar({ kitap: 3, okuma: { a: 1 }, sure: 'x' })).toEqual(K.bos());
});
