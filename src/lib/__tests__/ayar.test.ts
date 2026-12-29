import { PAYLAS } from '../../../ortak/paylas';
import { simge, SIMGELER } from '../../../ortak/simge';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };

const oku = (y: string) => readFileSync(y, 'utf8');
const YAN = ['gecer', 'ingilizce', 'kitap', 'izle'];

test('dört yan uygulamanın ayarları aynı parçalarla kurulur', () => {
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
test('ayarlardaki her satırın simgesi var', () => {
  const satir = oku('src/app/settings.tsx').match(/<Row [^>]*?title/g) ?? [];
  expect(satir.length).toBeGreaterThan(5);
  expect(satir.filter((s) => !s.includes('icon='))).toEqual([]);
});
test('dock kapalı açılır, güneş uygulamanın kendi logosudur', () => {
  expect(oku('src/components/Dock.tsx')).toContain('useState(false)');
  expect(oku('ortak/dock.js')).toContain("sozle('gunebakan'");
});
test('geri oku olan her ekranın başlığı büyüktür', () => {
  for (const a of YAN) expect(oku(`public/${a}/stil.css`)).toContain('.ust > .yuvarlak:first-child ~ h1, .altBas { font-size: 37px; line-height: 45px;');
  expect(oku('public/izle/uygulama.js')).not.toContain("font-size:29px;line-height:1.2' }, '");
});
test('beş uygulamanın ayarlarında arkadaş ekleme ve paylaşma var, bağlantı kendi adresidir', () => {
  for (const a of YAN) {
    const kod = oku(`public/${a}/uygulama.js`);
    expect(kod).toContain('Dock.arkadasSatiri()');
    expect(kod).toContain(`Dock.paylasSatiri('${a}')`);
    expect(PAYLAS[a as keyof typeof PAYLAS].adres).toBe(`https://mhrcynk.github.io/zincir/${a}/`);
    expect(oku(`public/${a}/index.html`)).toContain('property="og:image"');
  }
  const ana = oku('src/app/settings.tsx');
  expect(ana).toContain('title="Arkadaş ekle"');
  expect(ana).toContain('title="Uygulamayı paylaş"');
});
