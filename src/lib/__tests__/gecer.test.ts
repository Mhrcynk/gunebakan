/** Sigarayı Bırak: para, gün, harita hesapları ve iki cihazın kaydını birleştirme. */
const { readFileSync, existsSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; existsSync: (f: string) => boolean };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const K = require('../../../public/gecer/kayit.js');

const kur = (gun: Record<string, 0 | 1> = {}, ek: object = {}) => ({
  ...K.bos(),
  tek: { birak: { g: '2027-01-04', z: 1 } },
  sigara: { '2026-12-29': { tl: 130, adet: 20, paket: 20, z: 1 } },
  gun: Object.fromEntries(Object.entries(gun).map(([g, d]) => [g, { d, z: 1 }])),
  ...ek,
});
const dort = { '2027-01-04': 1, '2027-01-05': 1, '2027-01-06': 1, '2027-01-07': 1 } as const;

test('kumbara yalnızca içilmeyen günleri sayar', () => {
  expect(K.biriken(kur(dort))).toBe(520);
  expect(K.icilmeyen(kur(dort))).toBe(80);
  expect(K.biriken(kur({ ...dort, '2027-01-06': 0 }))).toBe(390);
  expect(K.biriken(kur())).toBe(0);
});
test('zam eski günlerin hesabını değiştirmez', () => {
  const s = kur(dort);
  (s.sigara as Record<string, object>)['2027-01-07'] = { tl: 150, adet: 20, paket: 20, z: 2 };
  expect(K.biriken(s)).toBe(3 * 130 + 150);
  expect(K.gunluk(s, '2027-01-06')).toBe(130);
});
test('günde yarım paket yarım fiyattır', () => {
  const s = kur(dort, { sigara: { '2026-12-29': { tl: 130, adet: 10, paket: 20, z: 1 } } });
  expect(K.biriken(s)).toBe(260);
});
test('hedefe varış günü', () => {
  const h = { hedef: { ad: 'Gezi', tl: 6500, z: 1 }, birak: { g: '2027-01-04', z: 1 } };
  expect(K.varis(kur(dort, { tek: h }), '2027-01-07')).toBe('2027-02-22');
  // Bugün henüz işaretlenmediyse bugün de sayılır, varış aynı kalır
  expect(K.varis(kur({ '2027-01-04': 1, '2027-01-05': 1, '2027-01-06': 1 }, { tek: h }), '2027-01-07')).toBe('2027-02-22');
  // Hazırlık haftasında bırakma gününden başlar
  expect(K.varis(kur({}, { tek: h }), '2026-12-30')).toBe('2027-02-22');
  expect(K.varis(kur(dort, { tek: { ...h, hedef: { ad: 'Kitap', tl: 500, z: 1 } } }), '2027-01-07')).toBe('2027-01-07');
  expect(K.varis(kur(dort), '2027-01-07')).toBeNull();
});
test('alınan hedef kumbaradan düşer', () => {
  expect(K.biriken(kur(dort, { harcama: { a: { ad: 'Kitap', tl: 500, g: '2027-01-07', z: 1 } } }))).toBe(20);
});
test('gün sayısı ve halka', () => {
  const s = kur({ '2027-01-04': 1, '2027-01-05': 0 });
  expect([K.kacinci(s, '2026-12-30'), K.kacinci(s, '2027-01-03'), K.kacinci(s, '2027-01-04'), K.kacinci(s, '2027-01-07')]).toEqual([-5, -1, 1, 4]);
  expect(K.halka(s, '2026-12-30')).toEqual([1, 1, null, null, null, null, null]);
  expect(K.halka(s, '2026-12-20')).toEqual(Array(7).fill(null));
  expect(K.halka(s, '2027-01-06')).toEqual([1, 0, null, null, null, null, null]);
  expect(K.halka(s, '2027-01-11')).toEqual(Array(7).fill(null));
  // Sıradaki parça: bugün işaretlenmediyse bugününki, işaretlendiyse yarınınki, haftanın son günü de bittiyse yok
  expect(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-10'].map((g) => K.siradaki(s, g))).toEqual([2, 2, 2, 6]);
  expect(K.siradaki(kur({ '2027-01-10': 1 }), '2027-01-10')).toBe(-1);
});
test('uygulama günlerce açılmadıysa boş günler birlikte sorulur, bırakma gününden öncesi sorulmaz', () => {
  expect(K.bosGunler(kur(), '2027-01-04')).toEqual([]);
  expect(K.bosGunler(kur({ '2027-01-04': 1, '2027-01-07': 0 }), '2027-01-09')).toEqual(['2027-01-05', '2027-01-06', '2027-01-08']);
  expect(K.bosGunler(kur(), '2027-03-30')).toHaveLength(14);
});
test('unutulan gün en yakın geçmişten sorulur, bırakma gününden öncesi sorulmaz', () => {
  expect(K.unutulan(kur(), '2027-01-04')).toBeNull();
  expect(K.unutulan(kur({ '2027-01-04': 1 }), '2027-01-06')).toBe('2027-01-05');
  expect(K.unutulan(kur({ '2027-01-04': 1, '2027-01-05': 1 }), '2027-01-06')).toBeNull();
});
test('sağlık süreleri son sigaradan sayılır', () => {
  expect(K.sonSigara(kur(dort), '2027-01-07')).toBe('2027-01-04');
  expect(K.sonSigara(kur({ ...dort, '2027-01-06': 0 }), '2027-01-07')).toBe('2027-01-06');
});
test('tek sigara geri dönüş değildir, üç gün üst üste öyledir', () => {
  expect(K.geriDondu(kur({ '2027-01-04': 1, '2027-01-05': 0 }), '2027-01-05')).toBe(false);
  expect(K.geriDondu(kur({ '2027-01-04': 0, '2027-01-05': 0, '2027-01-06': 0 }), '2027-01-06')).toBe(true);
  expect(K.geriDondu(kur({ '2027-01-04': 0, '2027-01-05': 0, '2027-01-06': 0 }), '2027-01-07')).toBe(true);
});
test('harita saatleri doğru yere koyar, gece yarısından sonrası önceki gecedir', () => {
  const istek = {
    a: { g: '2027-01-10', s: 18, n: 'kahve', son: 'gecti', z: 1 },
    b: { g: '2027-01-10', s: 20, n: 'kahve', son: 'gecti', z: 1 },
    c: { g: '2027-01-10', s: 1, n: 'stres', son: 'icti', z: 1 },
    d: { g: '2027-01-08', s: 6, n: 'stres', son: 'gecti', z: 1 },
    eski: { g: '2026-12-31', s: 18, n: 'stres', son: 'gecti', z: 1 },
  };
  const h = K.harita(kur({}, { istek }), '2027-01-10');
  expect(h.gunler[0]).toBe('2027-01-04');
  expect(h.kare[6]).toEqual([0, 0, 0, 0, 2, 0]);
  expect(h.kare[5]).toEqual([0, 0, 0, 0, 0, 1]);
  expect(h.kare[4]).toEqual([1, 0, 0, 0, 0, 0]);
  expect([h.toplam, h.gecti, h.en, h.tetik]).toEqual([4, 3, 4, 'kahve']);
  expect(K.harita(kur(), '2027-01-10').en).toBeNull();
});
test('birleştirme sırayla değişmez, tekrarlanınca aynı kalır, son yazılan kazanır', () => {
  const a = K.agac(kur({ '2027-01-04': 1, '2027-01-05': 1 }));
  const b = K.agac(kur({ '2027-01-05': 0, '2027-01-06': 1 }));
  b.gun['2027-01-05'].z = 9;
  const ab = K.birlestir(a, b);
  expect(K.ayni(ab, K.birlestir(b, a))).toBe(true);
  expect(K.ayni(K.birlestir(ab, b), ab)).toBe(true);
  expect(ab.gun['2027-01-05'].d).toBe(0);
  expect(Object.keys(ab.gun)).toHaveLength(3);
  // Aynı anda yazılmış iki farklı değer de her iki cihazda aynı sonucu verir
  const x = K.agac(kur({ '2027-01-04': 1 }));
  const y = K.agac(kur({ '2027-01-04': 0 }));
  expect(K.ayni(K.birlestir(x, y), K.birlestir(y, x))).toBe(true);
});
test('bozuk kayıt uygulamayı durdurmaz, cihaza özel alanlar hesaba gitmez', () => {
  for (const s of [null, 'x', [], { gun: 5, istek: { a: 3 } }]) expect(K.onar(s).gun).toEqual({});
  expect(Object.keys(K.agac(K.bos())).sort()).toEqual(['gun', 'harcama', 'istek', 'neden', 'sigara', 'tek', 'zor']);
});
test('takvim hatırlatmaları her dilim için vardır', () => {
  K.DILIM.forEach((s: number) => {
    const f = `public/gecer/hatirlat/${s}.ics`;
    expect([f, existsSync(f)]).toEqual([f, true]);
    const m = readFileSync(f, 'utf8');
    expect(m).toContain(`T${String(s - 1).padStart(2, '0')}4500`);
    expect(m.split('\n').every((l) => l === '' || l.endsWith('\r'))).toBe(true);
  });
});
test('Günebakan bu klasöre karışmaz', () => {
  const sw = readFileSync('public/sw.js', 'utf8');
  for (const p of ['/gunebakan/gecer/', '/gunebakan/ingilizce/', '/gunebakan/kitap/', '/gunebakan/spor/', '/gunebakan/giris/']) expect(sw).toContain(`'${p}'`);
});
