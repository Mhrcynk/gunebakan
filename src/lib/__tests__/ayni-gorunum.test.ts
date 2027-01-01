import { stil } from '../../../ortak/gorunum';
import { ayKay, ayKutulari, TAKVIM_STIL } from '../../../ortak/takvim';

const { readFileSync, readdirSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; readdirSync: (d: string) => string[] };
const oku = (p: string) => readFileSync(p, 'utf8');
const YAN = ['gecer', 'ingilizce', 'kitap', 'spor'];

describe('iPhone ve Android aynı görünür', () => {
  test('telefonun kendi saat ve tarih penceresi açılmaz', () => {
    for (const a of YAN) expect(oku(`public/${a}/uygulama.js`)).not.toMatch(/type: '(date|time|month|datetime-local|color)'|el\('select'/);
    for (const f of readdirSync('src/components')) expect(oku(`src/components/${f}`)).not.toMatch(/type: 'time'|datetimepicker/);
  });
  test('açık görünümü telefon kendiliğinden koyultmaz', () => {
    expect(stil()).toContain(':root{color-scheme:only light;');
    expect(oku('public/ortak/gorunum.js')).toContain('color-scheme:only light');
  });
  test('ana ekran simgesi kenara kadar dolar, açılış zemini uygulamanınkidir', () => {
    const m = JSON.parse(oku('public/manifest.json'));
    expect(m.icons.filter((i: { purpose?: string }) => i.purpose === 'maskable')).toHaveLength(2);
    expect(m.background_color).toBe('#FFFFFF');
  });
  test('sayılar telefon bağlantısına dönüp mavileşmez', () => {
    for (const p of ['public/index.html', ...YAN.map((a) => `public/${a}/index.html`)]) expect(oku(p)).toContain('name="format-detection" content="telephone=no"');
  });
});

describe('ay takvimi', () => {
  test('hafta pazartesi başlar', () => {
    // 1 Ocak 2027 cuma
    const k = ayKutulari('2027-01');
    expect(k.slice(0, 5)).toEqual([null, null, null, null, '2027-01-01']);
    expect(k).toHaveLength(35);
    expect(ayKutulari('2027-02')).toHaveLength(28);
  });
  test('seçili gün uygulamanın kendi rengindedir', () => {
    expect(TAKVIM_STIL).toContain('background: var(--dolu); color: var(--on)');
    for (const a of ['gecer', 'kitap', 'spor']) expect(oku(`public/${a}/stil.css`)).toMatch(/:root \{[^}]*--dolu:[^}]*--on:/);
  });
  test('yıl sınırını geçer', () => {
    expect([ayKay('2026-12', 1), ayKay('2027-01', -1)]).toEqual(['2027-01', '2026-12']);
  });
});
