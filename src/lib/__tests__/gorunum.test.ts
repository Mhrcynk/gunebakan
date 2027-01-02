import { coz, stil } from '../../../ortak/gorunum';
import { KAGIT, RENK } from '../../../ortak/renk';

const YAN = ['gecer', 'ingilizce', 'kitap', 'spor'] as const;

const { readFileSync, readdirSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string; readdirSync: (d: string, o: { recursive: true }) => string[] };
const light = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('kâğıdın renk adları ekranınkiyle aynıdır', () => expect(Object.keys(KAGIT)).toEqual(Object.keys(RENK)));
describe('yazı okunur', () => {
  const r = RENK;
  test.each([
    ['yazı, zeminde', r.ink, r.white], ['yazı, kutuda', r.ink, r.kutu], ['yazı, sakin tuşta', r.ink, r.template], ['krem düğme', r.onBas, r.bas], ['yanan yerde', r.on, r.dolgu], ['yanan yerin parlak ucunda', r.on, r.acik],
    ['soluk yazı', r.mute, r.white], ['soluk yazı, kutuda', r.mute, r.kutu], ['orta yazı', r.soft, r.white], ['öne çıkan söz', r.own, r.white], ['öne çıkan söz, kutuda', r.own, r.kutu],
    ['uyarı', r.danger, r.white], ['uyarı, kutuda', r.danger, r.kutu], ['örnek yazı', r.hint, r.white], ['örnek yazı, kutuda', r.hint, r.kutu],
    ['kâğıtta', KAGIT.ink, KAGIT.white], ['kâğıtta soluk', KAGIT.mute, KAGIT.white], ['kâğıtta yıl', KAGIT.own, KAGIT.white],
  ])('%s', (_n, a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5));
  test.each(YAN)('%s: kendi tonunda', (a) => {
    for (const [ad, x, y] of [['yazı', r.ink, r[a]], ['yazı, kutuda', r.ink, r[`${a}Kutu`]], ['yazı, sakin tuşta', r.ink, r[`${a}Bos`]], ['soluk', r.mute, r[a]], ['soluk, kutuda', r.mute, r[`${a}Kutu`]], ['öne çıkan', r[`${a}Yazi`], r[a]], ['öne çıkan, kutuda', r[`${a}Yazi`], r[`${a}Kutu`]], ['yanan yerde', r.on, r[`${a}Boya`]], ['parlak uçta', r.on, r[`${a}Acik`]]] as const)
      expect([ad, contrast(x, y) >= 4.5]).toEqual([ad, true]);
  });
});
test('yapılan, sıradaki ve yapılmayan parça birbirinden seçilir', () => {
  for (const [ad, yanan, kor, bos] of [['gunebakan', RENK.dolgu, RENK.kor, RENK.template], ...YAN.map((a) => [a, RENK[`${a}Boya`], RENK[`${a}Kor`], RENK[`${a}Bos`]] as const)] as const)
    expect([ad, contrast(yanan, kor) >= 1.9, contrast(kor, bos) >= 1.4, contrast(yanan, bos) >= 3]).toEqual([ad, true, true, true]);
  expect(contrast(RENK.faint, RENK.white)).toBeGreaterThanOrEqual(3);
});
test('ekranlarda ve stillerde renk kodu yazılmaz', () => {
  for (const f of readdirSync('src', { recursive: true }).filter((x) => /\.tsx?$/.test(x) && !/__tests__|testing|theme/.test(x)))
    expect([f, readFileSync(`src/${f}`, 'utf8').match(/#[0-9A-Fa-f]{6}\b/g) ?? []]).toEqual([f, []]);
  for (const a of ['gecer', 'ingilizce', 'kitap', 'spor']) {
    const css = readFileSync(`public/${a}/stil.css`, 'utf8');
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
test('kayıt bozuksa yazı normal kalır, eski açık ve koyu seçimi bir şeyi bozmaz', () => {
  for (const x of [null, '', '{', '{"g":"mavi","y":3}', '{"g":"acik"}']) expect(coz(x)).toEqual({ y: 'normal' });
  expect(coz('{"g":"koyu","y":"buyuk"}')).toEqual({ y: 'buyuk' });
});
test('stil renkleri ve büyük yazıyı taşır, tek ton vardır', () => {
  expect(stil()).toContain(`--g-white:${RENK.white}`);
  expect(stil()).toContain('color-scheme:dark;');
  expect(stil()).not.toContain('data-gorunum');
  expect(stil()).toContain('--g-y1:1.2');
});
test('yan uygulama ortak renkleri kendi tonuna çevirir', () => {
  for (const a of YAN) {
    const css = readFileSync(`public/${a}/stil.css`, 'utf8');
    for (const [ad, v] of [['white', a], ['kutu', `${a}Kutu`], ['template', `${a}Bos`], ['dolgu', `${a}Boya`], ['acik', `${a}Acik`], ['kor', `${a}Kor`], ['own', `${a}Yazi`]]) expect([a, ad, css.includes(`--g-${ad}: var(--g-${v});`)]).toEqual([a, ad, true]);
    expect([a, /data-gorunum|Nunito/.test(css)]).toEqual([a, false]);
  }
});
