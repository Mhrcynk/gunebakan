/** İngilizce uygulamasının içeriğini denetler: cümlelerde öğretilmemiş kelime geçmez, eksik ya da yinelenen kayıt olmaz. */
const { readFileSync, existsSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; existsSync: (f: string) => boolean };
type Cumle = { en: string; tr: string };
type Soru = { soru: string; sik: string[] };
type Hafta = {
  ad: string;
  konusma: Cumle[];
  anlam: Soru;
  kalip: Cumle;
  gunler: { adim: string; kelime: string[]; ne: string }[];
  yedek: string[];
  kur: (Cumle & { baska?: string[] })[];
  soyle: Cumle[];
  yeni: Soru & { ad: string; metin: string; trc: string; isaret: string[] };
  kendi: { gorev: string; kalip: string; ornek: string };
  konus: { gorev: string; ipucu: string[]; sure: number[]; ornek: string };
  siparis?: { boy: string[][]; icecek: string[][]; ek: string[][] };
};
type Kelime = { tr: string; en: string; trc: string; b?: string; uyar?: string[]; yanlis?: string[] };
type Tur = 'kelime' | 'bosluk' | 'dinle';
const c = JSON.parse(readFileSync('public/ingilizce/icerik.json', 'utf8')) as { temel: string[]; kelimeler: Record<string, Kelime>; seviyeler: Record<string, { ad: string; ne: string; haftalar: Hafta[] }>; test: Record<string, Record<Tur, string[][]>> };
const parts = (s: string) => s.toLowerCase().match(/[a-z']+/g) ?? [];
const SEVIYELER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const haftalar = SEVIYELER.flatMap((s) => c.seviyeler[s].haftalar.map((h) => ({ s, h })));
const gunluk = (h: Hafta) => h.gunler.flatMap((g) => g.kelime);
const a1 = c.seviyeler.A1.haftalar[0];

test('altı seviye vardır, her birinin en az bir haftası doludur', () => {
  expect(Object.keys(c.seviyeler)).toEqual(SEVIYELER);
  haftalar.forEach(({ s, h }) => {
    expect([s, h.gunler.map((g) => g.adim)]).toEqual([s, ['Dinle', 'Kur', 'Söyle', 'Değiştir', 'Konuş']]);
    expect([s, h.gunler.map((g) => g.kelime.length)]).toEqual([s, [4, 4, 4, 4, 4]]);
    const hepsi = [...gunluk(h), ...h.yedek];
    expect([s, new Set(hepsi).size]).toEqual([s, hepsi.length]);
    hepsi.forEach((w) => expect([w, !!c.kelimeler[w]]).toEqual([w, true]));
    expect(h.yedek.length).toBeGreaterThanOrEqual(8);
    [h.anlam, h.yeni].forEach((q) => expect([q.soru, new Set(q.sik).size]).toEqual([q.soru, 3]));
    expect([h.soyle.length, h.konus.sure.length]).toEqual([3, 3]);
    [...h.konusma, ...h.kur, ...h.soyle, h.kalip].forEach((x) => expect([x.en, !!x.en && !!x.tr]).toEqual([x.en, true]));
    expect(h.konus.gorev && h.kendi.gorev && h.kendi.kalip.includes('___') && h.yeni.trc).toBeTruthy();
  });
});
test('örnek cümlede kelime ya da onun çekimi bir kez geçer', () => {
  Object.entries(c.kelimeler).forEach(([w, k]) => {
    const aranan = k.b ?? w;
    expect([w, k.en.toLowerCase().split(aranan.toLowerCase()).length - 1]).toEqual([w, 1]);
    expect(k.tr && k.trc).toBeTruthy();
  });
});
test('A1 cümleleri yalnızca öğretilen kelimelerden kurulur, sonraki günün kelimesi kullanılmaz', () => {
  const known = new Set(c.temel);
  a1.gunler.forEach((g) => {
    g.kelime.forEach((w) => known.add(w));
    g.kelime.forEach((w) => expect([w, parts(c.kelimeler[w].en).filter((x) => !known.has(x))]).toEqual([w, []]));
    if (g.adim === 'Kur') [...a1.konusma, ...a1.kur, ...a1.soyle, a1.kalip].forEach((s) => expect([s.en, parts(s.en).filter((x) => !known.has(x))]).toEqual([s.en, []]));
    if (g.adim === 'Değiştir') [a1.yeni.metin, a1.kendi.ornek, a1.konus.ornek].forEach((m) => expect([m, parts(m).filter((x) => !known.has(x))]).toEqual([m, []]));
  });
  a1.yedek.forEach((w) => expect([w, parts(c.kelimeler[w].en).filter((x) => x !== w && !known.has(x))]).toEqual([w, []]));
});
test('Türkçe anlamlar birbirinden ayrılır', () => {
  const tr = Object.values(c.kelimeler).map((k) => k.tr);
  expect(new Set(tr).size).toBe(tr.length);
});
test('haftanın kelimelerinin çoğu o haftanın konuşma ve metinlerinde de geçer', () => {
  const kok = (x: string) => x.toLowerCase().replace(/(ing|ed|es|s|d|e)$/, '').replace(/(.)\1$/, '$1').slice(0, 6);
  haftalar.forEach(({ s, h }) => {
    const m = new Set([...h.konusma, ...h.kur, ...h.soyle].map((x) => x.en).concat(h.yeni.metin, h.konus.ornek).flatMap(parts).map(kok));
    expect([s, gunluk(h).filter((w) => w.split(' ').every((x) => m.has(kok(x)) || x === 'leave')).length >= 12]).toEqual([s, true]);
    h.yeni.isaret.forEach((x) => expect(h.yeni.metin).toContain(x));
  });
});
test('uygulamada söylenen her metnin hazır sesi vardır, kullanılmayan ses durmaz', () => {
  const list = JSON.parse(readFileSync('public/ingilizce/ses/liste.json', 'utf8')) as Record<string, string>;
  const said = [
    ...Object.entries(c.kelimeler).flatMap(([w, k]) => [w, k.en]),
    ...Object.values(c.test).flatMap((t) => t.dinle.map((q) => q[0])),
    ...haftalar.flatMap(({ h }) => {
      const d = h.siparis;
      const orders = d ? d.boy.flatMap(([b]) => d.icecek.flatMap(([i]) => (i === 'water' ? [''] : ['', ...d.ek.map(([e]) => ` ${e}`)]).map((e) => `Can I have a ${b} ${i}${e}, please?`))) : [];
      return [...[...h.konusma, ...h.kur, ...h.soyle, h.kalip].map((x) => x.en), h.yeni.metin, h.kendi.ornek, h.konus.ornek, ...orders];
    }),
  ];
  expect(said.filter((t) => !existsSync(`public/ingilizce/ses/${list[parts(t).join(' ')]}`))).toEqual([]);
  // İki ayrı metin aynı dosyaya bağlanmaz
  expect(new Set(Object.values(list)).size).toBe(Object.keys(list).length);
});

type Hal = { kelime: Record<string, { d: number; t: string; z?: number }>; hafta: Record<string, { n: number; adim: string[]; once?: string[] }>; olcum: Record<string, unknown>; sinav: Record<string, { s: string; z: number }>; ayar: { zincir: unknown; yavas: boolean; seviye?: string | null; z: number } };
type Cevap = { s: number; t: Tur; i?: number; c: 'dogru' | 'yanlis' | 'bos' };
const Kayit = jest.requireActual('../../../public/ingilizce/kayit.js') as {
  bos: () => Hal; onar: (s: unknown) => Hal & { girdi: boolean; gun: unknown }; agac: (s: Hal) => Hal; birlestir: (a: Hal, b: unknown) => Hal; ayni: (a: unknown, b: unknown) => boolean;
  tahmin: (c: [number, string][], boy: number, soru: number) => number;
  yanlislar: (w: string, gun: string[], bildigi: string[], hepsi: string[], uyar: string[], karis: (l: string[]) => string[]) => string[];
  haftaAdi: (s: string, no?: number) => string; seviye: (s: Hal) => string | null; seviyeBul: (c: Cevap[]) => string; SINAV_EN_COK: number;
  siradaki: (c: Cevap[], havuz: unknown) => { s: number; t: Tur; i: number } | null; turPuani: (c: Cevap[]) => Record<Tur, number>;
  calisilan: (s: Hal) => string[]; halka: (s: Hal, gun: string) => { hedef: number; n: number; sayilan: number; dolu: number };
};
const hal = (x: Partial<Hal>): Hal => ({ ...Kayit.agac(Kayit.bos()), ...x });

test('seviyelerden önceki hafta A1 olarak sürer, yarım kalan ders kaybolmaz', () => {
  const s = Kayit.onar({ v: 2, girdi: true, kelime: { large: { d: 1, t: '2026-12-29', z: 1 } }, hafta: { 1: { n: 0, adim: ['2026-12-29', '2026-12-30'] } }, ayar: { zincir: { id: 'x' }, yavas: false, z: 3 }, gun: { n: 2, kelime: ['water'], i: 1, kelimeBitti: true, adimda: 2 } });
  expect(Kayit.seviye(s)).toBe('A1');
  expect(s.hafta[Kayit.haftaAdi('A1')].adim).toHaveLength(2);
  expect(s.gun).toMatchObject({ s: 'A1', n: 2, kelimeBitti: true, adimda: 0 });
  expect(Kayit.haftaAdi('B1')).toBe('B1-1');
  // Hiç başlamamış olana seviye sorulur, seçilen seviye geçerlidir
  expect(Kayit.seviye(Kayit.bos())).toBeNull();
  expect(Kayit.seviye(hal({ hafta: s.hafta, ayar: { ...s.ayar, seviye: 'B2' } }))).toBe('B2');
});
test('seviye değişikliği ve test sonucu cihazlar arasında taşınır', () => {
  const a = hal({ sinav: { '2026-12-30': { s: 'A2', z: 5 } }, ayar: { zincir: null, yavas: false, seviye: 'A2', z: 9 }, hafta: { 'A2-1': { n: 0, adim: ['2026-12-30'] } } });
  const b = hal({ sinav: { '2026-12-30': { s: 'B1', z: 8 } }, ayar: { zincir: null, yavas: false, seviye: 'A1', z: 4 }, hafta: { 1: { n: 0, adim: ['2026-12-29'] } } });
  const ab = Kayit.birlestir(a, b);
  expect(Kayit.ayni(ab, Kayit.birlestir(b, a))).toBe(true);
  expect([ab.ayar.seviye, ab.sinav['2026-12-30'].s, Object.keys(ab.hafta).sort()]).toEqual(['A2', 'B1', ['1', 'A2-1']]);
});
/** Verilen kurala göre cevaplayan biri testi bitirir */
const coz = (f: (q: { s: number; t: Tur }) => Cevap['c']) => {
  const l: Cevap[] = [];
  for (let q = Kayit.siradaki(l, c.test); q; q = Kayit.siradaki(l, c.test)) l.push({ ...q, c: f(q) });
  return l;
};
test('seviye testi bildiği yerde durur, emin olmadığında alttakini seçer', () => {
  SEVIYELER.forEach((s, i) => expect([s, Kayit.seviyeBul(coz((q) => (q.s <= i ? 'dogru' : 'bos')))]).toEqual([s, s]));
  expect(Kayit.seviyeBul(coz(() => 'bos'))).toBe('A1');
  expect(Kayit.seviyeBul(coz(() => 'yanlis'))).toBe('A1');
  // Üç sorudan birini şansla tutturan yukarı atanmaz
  let k = 0;
  expect(['A1', 'A2']).toContain(Kayit.seviyeBul(coz(() => (k++ % 3 ? 'yanlis' : 'dogru'))));
});
test('seviye testi kısa sürer, soru yinelenmez, üç tür de sorulur, iki seviye birden atlanmaz', () => {
  [() => 'dogru' as const, () => 'bos' as const, (q: { s: number }) => (q.s < 3 ? ('dogru' as const) : ('yanlis' as const))].forEach((f) => {
    const l = coz(f);
    expect(l.length).toBeLessThanOrEqual(Kayit.SINAV_EN_COK);
    expect(l.length).toBeGreaterThanOrEqual(12);
    expect(new Set(l.map((x) => `${x.s}${x.t}${x.i}`)).size).toBe(l.length);
    (['kelime', 'bosluk', 'dinle'] as Tur[]).forEach((t) => expect(l.filter((x) => x.t === t).length).toBeGreaterThanOrEqual(3));
    expect(l[0].s).toBe(1);
    l.slice(1).forEach((x, i) => expect(Math.abs(x.s - l[i].s)).toBeLessThanOrEqual(2));
  });
  Object.values(Kayit.turPuani([])).forEach((v) => expect(v).toBeLessThanOrEqual(1));
  // Sesi olmayan cihazda dinleme sorusu sorulmaz, test yine biter
  const sessiz = Object.fromEntries(SEVIYELER.map((s) => [s, { ...c.test[s], dinle: [] }]));
  const l: Cevap[] = [];
  for (let q = Kayit.siradaki(l, sessiz); q; q = Kayit.siradaki(l, sessiz)) l.push({ ...q, c: 'dogru' });
  expect([l.some((x) => x.t === 'dinle'), Kayit.seviyeBul(l)]).toEqual([false, 'C2']);
});
test('seviye testinin havuzu: her seviyede sekiz soru, şıklar birbirinden ayrı', () => {
  SEVIYELER.forEach((s) => {
    const t = c.test[s];
    expect([s, t.kelime.length, t.bosluk.length, t.dinle.length]).toEqual([s, 3, 3, 2]);
    [...t.kelime, ...t.bosluk, ...t.dinle].forEach((q) => expect([q[0], new Set(q).size]).toEqual([q[0], q.length]));
    t.bosluk.forEach((q) => expect(q[0].split('___')).toHaveLength(2));
  });
});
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
test('halka haftanın günlerini sayar: dersin adımlarını değil', () => {
  // 2027-01-04 pazartesi. Aynı gün iki adım tek gündür, seviyeler birlikte sayılır
  const s = hal({ hafta: { 1: { n: 0, adim: ['2027-01-03', '2027-01-04', '2027-01-04'] }, 'B1-1': { n: 0, adim: ['2027-01-06'] } } });
  expect(Kayit.halka(s, '2027-01-07')).toMatchObject({ hedef: 5, n: 2, sayilan: 2, dolu: 2 });
  // Pazartesi yenisi başlar
  expect(Kayit.halka(s, '2027-01-11')).toMatchObject({ hedef: 5, n: 0, sayilan: 0, dolu: 0 });
  // Hedef bağlı zincirinkidir, ortadan başlayan hafta kısadır, fazlası taşmaz
  const z = (hafta: number, bas: string): Hal => ({ ...s, ayar: { ...s.ayar, zincir: { id: 'x', hafta, bas } } });
  expect(Kayit.halka(z(1, '2026-12-01'), '2027-01-07')).toMatchObject({ hedef: 1, n: 2, sayilan: 2, dolu: 1 });
  expect(Kayit.halka(z(5, '2027-01-08'), '2027-01-08').hedef).toBe(3);
});
test('dersi baştan alan, o hafta çalıştığı günleri kaybetmez', () => {
  const s = hal({ hafta: { 1: { n: 1, adim: ['2027-01-07'], once: ['2027-01-05', '2027-01-06'] } } });
  expect(Kayit.calisilan(s)).toEqual(['2027-01-05', '2027-01-06', '2027-01-07']);
  expect(Kayit.halka(s, '2027-01-07').n).toBe(3);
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
  haftalar.forEach(({ h }) => {
    const hepsi = gunluk(h);
    const ayniSeviye = [...hepsi, ...h.yedek];
    const sor = (w: string, gun: string[]) => {
      const { uyar, yanlis } = c.kelimeler[w];
      // Elle seçilmiş üç yanlış şık varsa yalnızca onlar sorulur
      if (yanlis) return expect([w, new Set(yanlis).size, yanlis.filter((x) => x === w || !c.kelimeler[x])]).toEqual([w, 3, []]);
      if (!uyar) throw new Error(w);
      expect([w, uyar.filter((x) => x === w || !c.kelimeler[x])]).toEqual([w, []]);
      [(l: string[]) => l, ters].forEach((karis) => [[], h.yedek].forEach((bildigi) => {
        const y = Kayit.yanlislar(w, gun, bildigi.filter((x) => c.kelimeler[x].uyar), hepsi.filter((x) => c.kelimeler[x].uyar), uyar, karis);
        expect([w, new Set(y).size, y.filter((x) => x === w || uyar.includes(x) || !ayniSeviye.includes(x))]).toEqual([w, 3, []]);
      }));
    };
    h.gunler.forEach((g) => g.kelime.forEach((w) => sor(w, g.kelime)));
    if (h === a1) h.yedek.forEach((w) => sor(w, h.yedek.slice(0, 4)));
  });
  // "I want a large one" da doğru bir cümledir, "What size can I get you?" da
  const uyan: [string, string][] = [['need', 'want'], ['want', 'need'], ['large', 'small'], ['small', 'large'], ['else', 'size'], ['water', 'milk'], ['milk', 'water'], ['with', 'without'], ['without', 'with'], ['hot', 'cold'], ['cold', 'hot'], ['minute', 'table'], ['where', 'here']];
  uyan.forEach(([w, x]) => expect([w, c.kelimeler[w].uyar?.includes(x)]).toEqual([w, true]));
});
test('cümle kurmada doğru olan öbür sıralar aynı taşlardan kurulur', () => {
  const tas = (s: string) => parts(s).sort().join(' ');
  haftalar.forEach(({ h }) => h.kur.forEach((s) => (s.baska ?? []).forEach((b) => expect([b, tas(b)]).toEqual([b, tas(s.en)]))));
  expect(a1.kur.find((s) => s.en === 'Can I have a coffee, please?')?.baska).toContain('please can I have a coffee');
});
test('ana ekranda kelime listesi tekrar etmez, kelimeler üstteki düğmeden açılır', () => {
  const kod = readFileSync('public/ingilizce/uygulama.js', 'utf8');
  const ana = kod.slice(kod.indexOf('function ana('), kod.indexOf('function gunBasla('));
  expect(ana).not.toContain('parcaBoya(');
  expect(ana.match(/kelimelerim\(\)/g)).toHaveLength(1);
});
