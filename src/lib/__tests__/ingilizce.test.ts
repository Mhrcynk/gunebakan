/** İngilizce uygulamasının içeriğini denetler: cümlelerde öğretilmemiş kelime geçmez, eksik ya da yinelenen kayıt olmaz. */
const { readFileSync, existsSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; existsSync: (f: string) => boolean };
type Cumle = { en: string; tr: string };
type Hafta = { konusma: Cumle[]; gunler: { adim: string; kelime: string[] }[]; yedek: string[]; kur: Cumle[]; soyle: Cumle[]; konus: { soru: number; cevap: number; ipucu: string }[]; degistir: { boy: string[][]; icecek: string[][]; ek: string[][]; hedef: string[][] } };
const c = JSON.parse(readFileSync('public/ingilizce/icerik.json', 'utf8')) as { temel: string[]; kelimeler: Record<string, { tr: string; en: string; trc: string }>; haftalar: Hafta[] };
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
