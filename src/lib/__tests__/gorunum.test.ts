import { coz, stil } from '../../../ortak/gorunum';
import { ACIK, cizgiRengi, KOYU } from '../../../ortak/renk';

const { readFileSync, readdirSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; readdirSync: (d: string, o: { recursive: true }) => string[] };
const light = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('her rengin iki hâli vardır', () => expect(Object.keys(KOYU)).toEqual(Object.keys(ACIK)));
describe.each([['açık', ACIK], ['koyu', KOYU]] as const)('%s görünümde yazı okunur', (_ad, r) => {
  test.each([
    ['yazı, zeminde', r.ink, r.white], ['yazı, kartta', r.ink, r.sand], ['yazı, kutuda', r.ink, r.kutu], ['Yaptım düğmesi', r.on, r.tint], ['dolu yerde ikinci yazı', r.onSoft, r.tint], ['dolu düğme', r.white, r.ink],
    ['soluk yazı', r.mute, r.white], ['soluk yazı, kartta', r.mute, r.sand], ['soluk yazı, kutuda', r.mute, r.kutu], ['kendi satırın', r.own, r.white], ['kendi satırın, kartta', r.own, r.sand], ['kendi satırın, kutuda', r.own, r.kutu],
    ['uyarı', r.danger, r.white], ['uyarı, kutuda', r.danger, r.kutu], ['örnek yazı', r.hint, r.white], ['örnek yazı, kutuda', r.hint, r.kutu],
    ['Sigarayı Bırak kartı', r.mute, r.gecer], ['İngilizce Öğren kartı', r.mute, r.ingilizce], ['Kitap Oku kartı', r.mute, r.kitap], ['Spor Yap kartı', r.mute, r.spor],
  ])('%s', (_n, a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5));
  test('boyalı halkanın üstündeki sayı seçilir', () => {
    expect(contrast(r.on, r.hatch)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(r.on, r.tint)).toBeGreaterThanOrEqual(4.5);
    for (const a of ['gecer', 'ingilizce', 'kitap', 'spor'] as const) expect([a, contrast(r.on, r[`${a}Boya`]) >= 4.5]).toEqual([a, true]);
  });
  test('boyalı simgenin çizgisi seçilir', () => expect(contrast(r.ink, r.simgeBoya)).toBeGreaterThanOrEqual(4.5));
  test('göğün üstündeki yazı okunur', () => { for (const g of ['gokSabah', 'gokOgle', 'gokAksam'] as const) expect([g, contrast(r.soft, r[g]) >= 4.5, contrast(r.ink, r[g]) >= 4.5]).toEqual([g, true, true]); expect(contrast(r.gokYazi, r.gokGece)).toBeGreaterThanOrEqual(4.5); });
});
test('koyuda yazı olmayan parçalar da seçilir', () => {
  const k = KOYU;
  for (const [ad, a, b] of [['boş günün kenarı', k.faint, k.kutu], ['anahtarın topuzu', k.topuz, k.sun], ['kapalı anahtarın kenarı', k.faint, k.white], ['simgenin taraması', k.simgeTara, k.kutu], ['bugünün kenarı', k.ink, k.kutu]] as const)
    expect([ad, contrast(a, b) >= 3]).toEqual([ad, true]);
});
test('yan uygulamaların kendi renkleri gecede de okunur', () => {
  for (const a of ['gecer', 'ingilizce', 'kitap', 'spor'] as const) {
    const css = readFileSync(`public/${a}/stil.css`, 'utf8');
    const v = Object.fromEntries([...css.match(/:root\[data-gorunum=koyu\] \{([^}]*)\}/)![1].matchAll(/--(\w+): (#\w+)/g)].map((m) => [m[1], m[2]]));
    for (const [on, under] of [[v.deep, KOYU.white], [v.deep, KOYU[a]], [KOYU.ink, v.tint], [KOYU.ink, v.tarama], [KOYU.white, v.deep], [KOYU.mute, KOYU[a]], [KOYU.on, v.dolu], [KOYU.onSoft, v.dolu], [v.deep, KOYU.kutu]]) expect([a, on, under, contrast(on, under) >= 4.5]).toEqual([a, on, under, true]);
  }
});
test('ekranlarda ve stillerde renk kodu yazılmaz', () => {
  for (const f of readdirSync('src', { recursive: true }).filter((x) => /\.tsx?$/.test(x) && !/__tests__|testing|theme/.test(x)))
    expect([f, (readFileSync(`src/${f}`, 'utf8').match(/#[0-9A-Fa-f]{6}\b/g) ?? []).filter((c) => c !== '#2A2418')]).toEqual([f, []]);
  for (const a of ['gecer', 'ingilizce', 'kitap', 'spor']) {
    const css = readFileSync(`public/${a}/stil.css`, 'utf8').replace(/:root[^{]*\{[^}]*\}/g, '').replace(/\[stroke="#2A2418"\]/g, '');
    expect([a, css.match(/#[0-9a-fA-F]{3,6}\b/g)]).toEqual([a, null]);
    expect([a, readFileSync(`public/${a}/uygulama.js`, 'utf8').match(/#[0-9A-Fa-f]{6}\b/g)]).toEqual([a, null]);
  }
});
test('her sayfa görünümü ilk çizimden önce kurar', () => {
  for (const f of ['', 'gecer/', 'ingilizce/', 'kitap/', 'spor/', 'gizlilik/', 'davet/', 'giris/']) {
    const html = readFileSync(`public/${f}index.html`, 'utf8');
    const at = html.search(/<script src="[^"]*ortak\/gorunum\.js\?v=\d+"><\/script>/);
    expect([f, at > 0 && at < html.search(/<style|<link rel="stylesheet"/)]).toEqual([f, true]);
  }
});
test('kayıt bozuksa cihaza uyar, yazı normal kalır', () => {
  for (const x of [null, '', '{', '{"g":"mavi","y":3}']) expect(coz(x)).toEqual({ g: 'cihaz', y: 'normal' });
  expect(coz('{"g":"koyu","y":"buyuk"}')).toEqual({ g: 'koyu', y: 'buyuk' });
});
test('stil iki görünümü ve büyük yazıyı taşır', () => {
  expect(stil()).toContain(`--g-white:${ACIK.white}`);
  expect(stil()).toContain(':root[data-gorunum=koyu]{color-scheme:dark;');
  expect(stil()).toContain('--g-y1:1.2');
});
test('logonun yalnızca koyu çizgisi değişir', () => expect(cizgiRengi('<path stroke="#2A2418"/><path fill="#F8D3A2"/>', true)).toBe(`<path stroke="${KOYU.ink}"/><path fill="#F8D3A2"/>`));
