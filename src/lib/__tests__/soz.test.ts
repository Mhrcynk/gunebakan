/** Defterden gelen: kapanan halkada arada bir kendi eski sözü. Aynı hafta her uygulamada aynı söz, yılı dolmadan ikinci kez çıkmaz. */
import { cikarMi, eskiSoz, SOZ_BOY, sozListesi, sozYeri } from '../../../ortak/soz';
import { dilIle } from '../../../ortak/dil';
import { DAY, type Day, toDay, toISO, WEEK } from '../calendar';

const PZT = toDay('2027-01-04');
const hafta = (i: number) => toISO(PZT + i * WEEK);
const cumleler = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [hafta(i), `cümle ${i}`]));
const cikanlar = (zincir: string, n = 104) =>
  Array.from({ length: n }, (_, i) => ({ i, s: eskiSoz({ zincir, hafta: hafta(i), liste: sozListesi([{ lines: cumleler(n) }]) }) }));

describe('defterden gelen', () => {
  test('beş kapanışta bire yakın çıkar', () => {
    const say = ['a', 'spor', 'yan-kitap', 'k3x9'].map((z) => Array.from({ length: 520 }, (_, i) => i).filter((i) => cikarMi(z, hafta(i))).length / 520);
    for (const oran of say) { expect(oran).toBeGreaterThan(0.12); expect(oran).toBeLessThan(0.28); }
  });
  test('dört haftadan yeni söz çıkmaz, hiç söz yoksa hiçbir şey çıkmaz', () => {
    for (const { i, s } of cikanlar('a')) if (s) expect(PZT + i * WEEK - toDay(s.g as `${number}-${number}-${number}`)).toBeGreaterThanOrEqual(28 * DAY);
    for (let i = 0; i < 104; i++) expect(eskiSoz({ zincir: 'a', hafta: hafta(i), liste: [] })).toBeNull();
  });
  test('aynı söz bir yıl içinde yeniden çıkmaz, az söz varken de', () => {
    for (const z of ['a', 'b', 'spor']) {
      const c = cikanlar(z).filter((x) => x.s && x.i < 52);
      expect(new Set(c.map((x) => x.s!.m)).size).toBe(c.length);
    }
    const tek = Array.from({ length: 52 }, (_, i) => eskiSoz({ zincir: 'a', hafta: hafta(i), liste: sozListesi([{ lines: cumleler(1) }]) })).filter(Boolean);
    expect(tek.length).toBe(1);
  });
  test('sonradan yazılan söz o haftanın seçimini değiştirmez, listenin sırası da', () => {
    const liste = sozListesi([{ lines: cumleler(30) }]);
    const i = cikanlar('a').find((x) => x.s && x.i > 12 && x.i < 30)!.i;
    const once = eskiSoz({ zincir: 'a', hafta: hafta(i), liste });
    expect(eskiSoz({ zincir: 'a', hafta: hafta(i), liste: [...liste].reverse() })).toEqual(once);
    expect(eskiSoz({ zincir: 'a', hafta: hafta(i), liste: [...liste, { g: hafta(i), m: 'yeni', tur: 'hafta' }] })).toEqual(once);
  });
  test('zincirlerin cümleleri ve Sayfa Arası alıntıları toplanır, bozuk kayıt atlanır', () => {
    const l = sozListesi([{ lines: { '2027-01-04': ' iyi geçti ', '2027-01-11': '  ' } }, {}], { kitap: { sozler: [{ g: '2027-02-01', m: 'bir cümle', ad: 'Kürk Mantolu Madonna' }, { m: 3 }, null] }, gecer: undefined, ingilizce: { sozler: 5 } });
    expect(l).toEqual([{ g: '2027-01-04', m: 'iyi geçti', tur: 'hafta' }, { g: '2027-02-01', m: 'bir cümle', ad: 'Kürk Mantolu Madonna', tur: 'alinti' }]);
    expect(dilIle('tr', () => l.map(sozYeri))).toEqual(['4 – 10 Ocak haftasında yazmıştın', 'Altını çizmiştin: Kürk Mantolu Madonna']);
    expect(dilIle('en', () => l.map(sozYeri))).toEqual(['You wrote this the week of January 4 – 10', 'You underlined this: Kürk Mantolu Madonna']);
    expect(SOZ_BOY).toBe(160);
  });
  test('bırakma zincirine yazılan söz yalnızca kendi halkasında çıkar', () => {
    const l = [{ id: 'k', lines: { '2027-01-04': 'kitap' } }, { id: 's', quit: true, lines: { '2027-01-04': 'sigara' } }];
    expect(sozListesi(l, null, 'k').map((x) => x.m)).toEqual(['kitap']);
    expect(sozListesi(l, null, 's').map((x) => x.m)).toEqual(['kitap', 'sigara']);
  });
});
