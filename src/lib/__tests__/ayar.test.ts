import { BOYALI, simge, SIMGELER } from '../../../ortak/simge';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };

const oku = (y: string) => readFileSync(y, 'utf8');
const YAN = ['gecer', 'ingilizce', 'kitap'];

test('üç yan uygulamanın ayarları aynı parçalarla kurulur', () => {
  for (const a of YAN) {
    const kod = oku(`public/${a}/uygulama.js`);
    for (const p of ['Dock.ayarBasi(', 'Dock.ayarKarti(', 'Dock.ayarSatiri(']) expect([a, p, kod.includes(p)]).toEqual([a, p, true]);
  }
});
test('kullanılan her simge ortak takımda var', () => {
  const adlar = new Set<string>();
  for (const a of YAN) {
    const kod = oku(`public/${a}/uygulama.js`);
    for (const m of kod.matchAll(/Dock\.(?:im|simge)\('([a-z]+)'/g)) adlar.add(m[1]);
    for (const m of kod.matchAll(/ayarSatiri\(\{ ad: '([a-z]+)'/g)) adlar.add(m[1]);
    for (const m of kod.matchAll(/\byol\('([a-z]+)'/g)) adlar.add(m[1]);
    for (const m of kod.matchAll(/'serit(?: renk| acikRenk)?', '([a-z]+)'/g)) adlar.add(m[1]);
  }
  expect(adlar.size).toBeGreaterThan(12);
  expect([...adlar].filter((ad) => !(ad in BOYALI) && !(ad in SIMGELER))).toEqual([]);
  expect(simge('zil')).toContain('stroke="currentColor"');
});
test('anlamı olan simge boyalıdır, yalın kalan yalnızca işaretlerdir', () => {
  // Boyalı simgenin üç katı vardır: boya, tarama ve kalın çizgi
  for (const [ad, b] of Object.entries(BOYALI)) expect([ad, !!b.boya && !!b.tara && !!b.cizgi]).toEqual([ad, true]);
  expect(Object.keys(SIMGELER).filter((ad) => ad in BOYALI)).toEqual([]);
  // Yan uygulamaların kendi çizimi yalnızca geri, kapat, artı, oynat gibi işaretlerdir. Boyalı takımdaki bir ad orada ikinci kez çizilmez (mikrofon yuvarlak kayıt düğmesinde yalındır)
  for (const a of YAN) {
    const kendi = /const IKON = \{([\s\S]*?)\n  \};/.exec(oku(`public/${a}/uygulama.js`))![1].match(/^ {4}([a-z]+):/gm)!.map((m) => m.trim().slice(0, -1));
    expect([a, kendi.filter((ad) => ad in BOYALI && ad !== 'mik')]).toEqual([a, []]);
  }
});
test('Ben ekranından ayarlara ulaşılır ve iki ekrandaki her satırın simgesi vardır', () => {
  expect(oku('src/app/(tabs)/settings.tsx')).toContain("router.push('/preferences')");
  expect(oku('src/app/preferences.tsx')).toContain('icon="zil"');
  const satir = (oku('src/app/(tabs)/settings.tsx') + oku('src/app/preferences.tsx')).match(/<Row [^>]*?title/g) ?? [];
  expect(satir.length).toBeGreaterThan(5);
  expect(satir.filter((s) => !s.includes('icon='))).toEqual([]);
});
test('geri oku olan her ekranın başlığı büyüktür', () => {
  for (const a of YAN) expect(oku(`public/${a}/stil.css`)).toContain('.ust > .yuvarlak:first-child ~ h1, .altBas { font-size: calc(37px * var(--g-y2, 1)); line-height: calc(45px * var(--g-y2, 1));');
});
test('arkadaş ekleme ve paylaşma yalnızca Günebakan’da durur', () => {
  expect(oku('src/app/(tabs)/friends.tsx')).toContain('Arkadaş ekle');
  expect(oku('src/app/preferences.tsx')).toContain("title={iki('Uygulamayı paylaş'");
  for (const a of YAN) expect(oku(`public/${a}/uygulama.js`)).not.toMatch(/baslik: '(Arkadaş ekle|Uygulamayı paylaş)'/);
});
