import { simge, SIMGELER } from '../../../ortak/simge';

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
    for (const m of kod.matchAll(/'serit(?: renk| acikRenk)?', '([a-z]+)'/g)) adlar.add(m[1]);
  }
  expect(adlar.size).toBeGreaterThan(12);
  expect([...adlar].filter((ad) => !(ad in SIMGELER))).toEqual([]);
  expect(simge('zil')).toContain('stroke="currentColor"');
});
test('Ben ekranındaki her satırın simgesi var', () => {
  const satir = oku('src/app/(tabs)/settings.tsx').match(/<Row [^>]*?title/g) ?? [];
  expect(satir.length).toBeGreaterThan(5);
  expect(satir.filter((s) => !s.includes('icon='))).toEqual([]);
});
test('geri oku olan her ekranın başlığı büyüktür', () => {
  for (const a of YAN) expect(oku(`public/${a}/stil.css`)).toContain('.ust > .yuvarlak:first-child ~ h1, .altBas { font-size: calc(37px * var(--g-y2, 1)); line-height: calc(45px * var(--g-y2, 1));');
});
test('arkadaş ekleme ve paylaşma yalnızca Günebakan’da durur', () => {
  expect(oku('src/app/(tabs)/friends.tsx')).toContain('Arkadaş ekle');
  expect(oku('src/app/(tabs)/settings.tsx')).toContain('title="Uygulamayı paylaş"');
  for (const a of YAN) expect(oku(`public/${a}/uygulama.js`)).not.toMatch(/baslik: '(Arkadaş ekle|Uygulamayı paylaş)'/);
});
