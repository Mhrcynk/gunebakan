/** İngilizce uygulamasının içeriğini denetler: cümlelerde öğretilmemiş kelime geçmez, eksik ya da yinelenen kayıt olmaz. */
const { readFileSync, existsSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; existsSync: (f: string) => boolean };
type Cumle = { en: string; tr: string };
type Hafta = { konusma: Cumle[]; gunler: { adim: string; kelime: string[] }[]; yedek: string[]; kur: (Cumle & { baska?: string[] })[]; soyle: Cumle[]; konus: { soru: number; cevap: number; ipucu: string }[]; degistir: { boy: string[][]; icecek: string[][]; ek: string[][]; hedef: string[][] } };
const c = JSON.parse(readFileSync('public/ingilizce/icerik.json', 'utf8')) as { temel: string[]; kelimeler: Record<string, { tr: string; en: string; trc: string; uyar: string[] }>; haftalar: Hafta[] };
const parts = (s: string) => s.toLowerCase().match(/[a-z']+/g) ?? [];

test('örnek cümle kelimenin kendisini bir kez içerir ve bilinen kelimelerden kurulur', () => {
  const known = new Set([...c.temel, ...c.haftalar.flatMap((h) => h.gunler.flatMap((g) => g.kelime))]);
  Object.entries(c.kelimeler).forEach(([w, k]) => {
    expect([w, parts(k.en).filter((x) => x === w).length]).toEqual([w, 1]);
    expect([w, parts(k.en).filter((x) => x !== w && !known.has(x))]).toEqual([w, []]);
    expect(k.tr && k.trc).toBeTruthy();
  });
});
test('günün cümlesi sonraki günlerin kelimesini kullanmaz', () => {
  c.haftalar.forEach((h) => {
    const known = new Set(c.temel);
    h.gunler.forEach((g) => {
      g.kelime.forEach((w) => known.add(w));
      g.kelime.forEach((w) => expect([w, parts(c.kelimeler[w].en).filter((x) => !known.has(x))]).toEqual([w, []]));
    });
  });
});
test('haftada beş gün, günde dört kelime vardır, hiçbiri yinelenmez', () => {
  const all = c.haftalar.flatMap((h) => [...h.gunler.flatMap((g) => g.kelime), ...h.yedek]);
  expect(new Set(all).size).toBe(all.length);
  all.forEach((w) => expect(c.kelimeler[w]).toBeTruthy());
  c.haftalar.forEach((h) => expect(h.gunler.map((g) => g.kelime.length)).toEqual([4, 4, 4, 4, 4]));
});
test('Türkçe anlamlar birbirinden ayrılır', () => {
  const tr = Object.values(c.kelimeler).map((k) => k.tr);
  expect(new Set(tr).size).toBe(tr.length);
});
test('konuşma, kurma ve söyleme cümleleri öğretilen kelimelerden kurulur', () => {
  c.haftalar.forEach((h) => {
    const known = new Set([...c.temel, ...h.gunler[0].kelime, ...h.gunler[1].kelime]);
    [...h.konusma, ...h.kur, ...h.soyle].forEach((s) => expect([s.en, parts(s.en).filter((x) => !known.has(x)), !!s.tr]).toEqual([s.en, [], true]));
    h.konus.forEach((k) => expect(h.konusma[k.soru] && h.konusma[k.cevap] && k.ipucu).toBeTruthy());
    const d = h.degistir;
    d.hedef.forEach(([b, i, e]) => expect([d.boy, d.icecek, d.ek].map((l, n) => l.some(([x]) => x === [b, i, e][n]))).toEqual([true, true, true]));
  });
});
test('uygulamada söylenen her metnin hazır sesi vardır', () => {
  const list = JSON.parse(readFileSync('public/ingilizce/ses/liste.json', 'utf8')) as Record<string, string>;
  const said = [...Object.entries(c.kelimeler).flatMap(([w, k]) => [w, k.en]), ...c.haftalar.flatMap((h) => {
    const d = h.degistir;
    const orders = d.boy.flatMap(([b]) => d.icecek.flatMap(([i]) => (i === 'water' ? [''] : ['', ...d.ek.map(([e]) => ` ${e}`)]).map((e) => `Can I have a ${b} ${i}${e}, please?`)));
    return [...[...h.konusma, ...h.kur, ...h.soyle].map((s) => s.en), ...orders];
  })];
  expect(said.filter((t) => !existsSync(`public/ingilizce/ses/${list[parts(t).join(' ')]}`))).toEqual([]);
});

type Hal = { kelime: Record<string, { d: number; t: string; z?: number }>; hafta: Record<string, { n: number; adim: string[] }>; olcum: Record<string, unknown>; ayar: { zincir: unknown; yavas: boolean; z: number } };
const Kayit = jest.requireActual('../../../public/ingilizce/kayit.js') as {
  bos: () => Hal; onar: (s: unknown) => Hal & { girdi: boolean; gun: unknown }; agac: (s: Hal) => Hal; birlestir: (a: Hal, b: unknown) => Hal; ayni: (a: unknown, b: unknown) => boolean;
  tahmin: (c: [number, string][], boy: number, soru: number) => number;
  yanlislar: (w: string, gun: string[], bildigi: string[], hepsi: string[], uyar: string[], karis: (l: string[]) => string[]) => string[];
};
const hal = (x: Partial<Hal>): Hal => ({ ...Kayit.agac(Kayit.bos()), ...x });
test('ilk sürümün kaydı kaybolmadan yeni biçime geçer', () => {
  const s = Kayit.onar({ v: 1, kelime: { large: { d: 2, t: '2026-12-29' } }, adim: ['2026-12-29', '2026-12-30'], gun: null });
  expect(s.kelime.large.d).toBe(2);
  expect(s.hafta['1'].adim).toHaveLength(2);
  expect(s.girdi).toBe(true);
  expect(Kayit.onar('bozuk')).toEqual(Kayit.bos());
  expect(Kayit.onar(null)).toEqual(Kayit.bos());
});
test('iki cihazın kaydı hangi sırayla birleşirse birleşsin aynı sonucu verir', () => {
  const a = hal({ kelime: { large: { d: 0, t: '2026-12-30', z: 20 }, small: { d: 1, t: '2026-12-29', z: 5 } }, hafta: { 1: { n: 0, adim: ['2026-12-29', '2026-12-30'] } }, ayar: { zincir: { id: 'x' }, yavas: false, z: 9 } });
  const b = hal({ kelime: { large: { d: 3, t: '2026-12-29', z: 10 }, milk: { d: 0, t: '2026-12-31', z: 30 } }, hafta: { 1: { n: 0, adim: ['2026-12-29'] } }, olcum: { '2026-12-29': { sayi: 900 } } });
  const ab = Kayit.birlestir(a, b);
  expect(Kayit.ayni(ab, Kayit.birlestir(b, a))).toBe(true);
  expect(Kayit.ayni(ab, Kayit.birlestir(ab, b))).toBe(true);
  // Unutulan kelime başa döner: son yazılan geçerlidir, yüksek olan değil
  expect(ab.kelime.large.d).toBe(0);
  expect(Object.keys(ab.kelime).sort()).toEqual(['large', 'milk', 'small']);
  expect(ab.hafta['1'].adim).toHaveLength(2);
  expect(ab.olcum).toEqual({ '2026-12-29': { sayi: 900 } });
  expect(ab.ayar.zincir).toEqual({ id: 'x' });
  expect(Kayit.birlestir(a, null)).toBe(a);
});
test('baştan alınan hafta öbür cihazdaki eski halkayla geri gelmez', () => {
  const eski = hal({ hafta: { 1: { n: 0, adim: ['a', 'b', 'c', 'd', 'e'] } } });
  const yeni = hal({ hafta: { 1: { n: 1, adim: [] } } });
  expect(Kayit.birlestir(eski, yeni).hafta['1']).toEqual({ n: 1, adim: [] });
  expect(Kayit.birlestir(yeni, eski).hafta['1']).toEqual({ n: 1, adim: [] });
});
test('kelime tahmini: hepsi doğru 3.000, rastgele cevap sıfıra yakın', () => {
  const l = (f: (i: number) => string): [number, string][] => Array.from({ length: 50 }, (_, i) => [Math.floor(i / 10), f(i)]);
  expect(Kayit.tahmin(l(() => 'dogru'), 600, 10)).toBe(3000);
  expect(Kayit.tahmin(l(() => 'bos'), 600, 10)).toBe(0);
  expect(Kayit.tahmin(l((i) => (i % 4 ? 'yanlis' : 'dogru')), 600, 10)).toBeLessThanOrEqual(150);
});
test('test soruları beş dilime eşit dağılır, aynı türden en az dört kelime vardır', () => {
  const o = (c as unknown as { olcum: [string, string, string, number][] }).olcum;
  expect(new Set(o.map((s) => s[0])).size).toBe(50);
  expect(new Set(o.map((s) => s[1])).size).toBe(50);
  [0, 1, 2, 3, 4].forEach((k) => expect(o.filter((s) => s[3] === k)).toHaveLength(10));
  ['n', 'v', 'a'].forEach((t) => expect(o.filter((s) => s[2] === t).length).toBeGreaterThan(4));
});
test('boşluk sorusunda cümleye uyan ikinci bir şık çıkmaz', () => {
  const ters = (l: string[]) => [...l].reverse();
  c.haftalar.forEach((h) => {
    const hepsi = h.gunler.flatMap((g) => g.kelime);
    const sor = (w: string, gun: string[]) => {
      const { uyar } = c.kelimeler[w];
      expect([w, uyar.filter((x) => x === w || !c.kelimeler[x])]).toEqual([w, []]);
      [(l: string[]) => l, ters].forEach((karis) => [[], h.yedek].forEach((bildigi) => {
        const y = Kayit.yanlislar(w, gun, bildigi, hepsi, uyar, karis);
        expect([w, new Set(y).size, y.filter((x) => x === w || uyar.includes(x))]).toEqual([w, 3, []]);
      }));
    };
    h.gunler.forEach((g) => g.kelime.forEach((w) => sor(w, g.kelime)));
    h.yedek.forEach((w) => sor(w, h.yedek.slice(0, 4)));
  });
  // "I want a large one" da doğru bir cümledir, "What size can I get you?" da
  const uyan: [string, string][] = [['need', 'want'], ['want', 'need'], ['large', 'small'], ['small', 'large'], ['else', 'size'], ['water', 'milk'], ['milk', 'water'], ['with', 'without'], ['without', 'with'], ['hot', 'cold'], ['cold', 'hot'], ['minute', 'table'], ['where', 'here']];
  uyan.forEach(([w, x]) => expect([w, c.kelimeler[w].uyar.includes(x)]).toEqual([w, true]));
});
test('cümle kurmada doğru olan öbür sıralar aynı taşlardan kurulur', () => {
  const tas = (s: string) => parts(s).sort().join(' ');
  c.haftalar.forEach((h) => h.kur.forEach((s) => (s.baska ?? []).forEach((b) => expect([b, tas(b)]).toEqual([b, tas(s.en)]))));
  expect(c.haftalar[0].kur.find((s) => s.en === 'Can I have a coffee, please?')?.baska).toContain('please can I have a coffee');
});
test('ana ekranda kelime listesi tekrar etmez, kelimeler üstteki düğmeden açılır', () => {
  const kod = readFileSync('public/ingilizce/uygulama.js', 'utf8');
  const ana = kod.slice(kod.indexOf('function ana('), kod.indexOf('function gunBasla('));
  expect(ana).not.toContain('parcaBoya(');
  expect(ana.match(/kelimelerim\(\)/g)).toHaveLength(1);
});
