/** Alttaki dock: halkaların hesabı, çizimi ve yan uygulamalardaki kopyaları */
import { ADLAR, dockVerisi, gorunen, gunesSvg, halkalar, ISIN_ACISI, kucukSvg, SIRA, sozle, yananlar, yelpaze } from '../../../ortak/dock';
import { LOGO_CIZGI, LOGO_DAIRE } from '../../../ortak/logo';
import { emptyState, reduce } from '@/state/model';
import { fromTree, toTree } from '../cloudDoc';
import { toDay } from '../calendar';
import { SISTERS } from '../sisters';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const readFileSync = require('fs').readFileSync as (p: string, e: string) => string;
const T = '2027-01-14';
const z = (id: string, over = {}) => ({ id, goal: 4, start: '2027-01-01', weeks: null, days: {}, past: {}, archived: false, ...over });
const zincirler = [z('k', { days: { '2027-01-10': 1, '2027-01-12': 1, [T]: 1 } }), z('s', { goal: 7 }), z('eski', { archived: true }), z('biten', { weeks: 1 }), z('pazartesi', { start: '2027-01-18' })];
const veri = dockVerisi(zincirler, { kitap: { zincir: 'k' }, gecer: { zincir: 's' }, ingilizce: { zincir: 'yok' } }, T);

test('dock ile yan uygulama listesi aynı uygulamaları tanır', () => {
  expect(SIRA).toEqual(SISTERS.map((s) => s.id));
  for (const s of SISTERS) expect((ADLAR as Record<string, string>)[s.id]).toBe(s.name);
});
test('halka: yan uygulamanın haftası, güneşte bugünün zincirleri', () => {
  const h = halkalar(veri, T);
  expect(h.kitap).toEqual({ hedef: 4, n: 2, bugun: true });
  expect(h.gecer).toEqual({ hedef: 7, n: 0, bugun: false });
  expect(h.ingilizce).toBeNull();
  expect(h.gunebakan).toEqual({ hedef: 2, n: 1, bugun: true });
  expect(halkalar(null, T).gunebakan).toBeNull();
});
test('saklanan kayıt eskiyse geçen haftanın ve dünün işareti sayılmaz', () => {
  expect(halkalar(veri, '2027-01-15')).toMatchObject({ kitap: { n: 2, bugun: false }, gunebakan: { n: 0 } });
  expect(halkalar(veri, '2027-01-18')).toMatchObject({ kitap: { n: 0, bugun: false } });
});
test('açık uygulamanın gönderilmemiş işareti de görünür', () => {
  expect(halkalar(veri, T, 'gecer', { hedef: 7, n: 1, bugun: true })).toMatchObject({ gecer: { hedef: 7, n: 1, bugun: true }, gunebakan: { n: 2 } });
  expect(halkalar(veri, T, 'kitap', { hedef: 4, n: 1, bugun: false })).toMatchObject({ kitap: { n: 1, bugun: false }, gunebakan: { n: 0 } });
  expect(halkalar(veri, T, 'ingilizce', { hedef: 3, n: 1, bugun: true })).toMatchObject({ ingilizce: { hedef: 3, n: 1 }, gunebakan: { n: 1 } });
});
test('çizim: dolu parça sayısı, bugünün parçası turuncu, çok zincirde oran', () => {
  const say = (s: string, renk: string) => s.split(`stroke="${renk}"`).length - 1;
  const s = kucukSvg('kitap', { hedef: 4, n: 2, bugun: true });
  expect([say(s, '#2A2418'), say(s, '#DD8B3F'), say(s, '#A79B80')]).toEqual([1, 1, 2]);
  // On günden beşi yapılınca sekiz parçadan dördü
  expect(say(kucukSvg('kitap', { hedef: 10, n: 5, bugun: false }), '#A79B80')).toBe(4);
  expect(sozle('kitap', { hedef: 4, n: 5, bugun: true })).toBe('Sayfa Arası. Bu hafta 4 günden 4 tanesi tamam');
});
test('alt çubuktan kaldırma: hesaba gider, açık uygulama yine görünür', () => {
  const s = reduce(emptyState(toDay(T)), { type: 'dock', id: 'kitap', on: false });
  expect(fromTree(toTree(s), emptyState(toDay(T)), toDay(T)).dock).toEqual({ kitap: false });
  expect(gorunen(SIRA, s.dock)).toEqual(['gecer', 'ingilizce']);
  expect(gorunen(SIRA, s.dock, 'kitap')).toEqual(SIRA);
  expect(gorunen(SIRA, null)).toEqual(SIRA);
});
test('açık dock ekrana sığar, simgeler güneşe ve birbirine değmez', () => {
  for (const w of [320, 350, 375, 390, 430, 1280]) for (const n of [1, 2, 3]) {
    const { R, simge, yerler } = yelpaze(n, w);
    expect(yerler).toHaveLength(n);
    expect(R * 2).toBeLessThanOrEqual(Math.min(w, 460));
    for (const { x, y } of yerler) {
      // Simge yarım dairenin içinde, güneşin (açıkken 41) dışında
      expect(Math.hypot(x, y) + simge / 2).toBeLessThanOrEqual(R);
      expect(Math.hypot(x, y) - simge / 2).toBeGreaterThan(41);
      expect(y).toBeGreaterThan(20);
    }
    if (n > 1) expect(Math.hypot(yerler[0].x - yerler[1].x, yerler[0].y - yerler[1].y)).toBeGreaterThan(simge + 16);
  }
});
test('uygulamaları logonun üç ışını gösterir, bugün işi yapılanınki turuncu yanar', () => {
  const isin = LOGO_CIZGI[2].d.match(/[\d.]+/g)!.map(Number);
  // Sol ışının doğrultusu ile uygulamanın doğrultusu aynı
  const aci = (Math.atan2(isin[0] - isin[2], isin[1] - isin[3]) * 180) / Math.PI;
  expect(Math.abs(aci - ISIN_ACISI)).toBeLessThan(1);
  const h = halkalar(veri, T);
  expect(yananlar(SIRA, h)).toEqual([false, false, true]);
  expect(yananlar(['kitap'], h)).toEqual([false, true, false]);
  expect(yananlar(['gecer', 'kitap'], h)).toEqual([false, false, true]);
  const turuncu = (s: string) => s.split('stroke="#DD8B3F" stroke-width="30"').length - 1;
  expect([turuncu(gunesSvg()), turuncu(gunesSvg(yananlar(SIRA, h)))]).toEqual([0, 1]);
});
test('yan uygulamalardaki kopyalar aynıdır ve günceldir', () => {
  const l = SISTERS.map((s) => readFileSync(`public/${s.path}dock.js`, 'utf8'));
  expect(new Set(l).size).toBe(1);
  // Derleme unutulursa yazılar ve çizimler tutmaz
  const kaynak = readFileSync('ortak/dock.js', 'utf8');
  for (const parca of kaynak.match(/d="M[^"$]{20,}"/g) ?? []) expect(l[0]).toContain(parca);
  const stil = /const STIL = `([^`]*)`/.exec(kaynak)![1].trim().split('\n');
  for (const satir of stil) expect(l[0]).toContain(satir);
});
test('Günebakan her yerde aynı işareti taşır: simge, ana ekran, açılış, dock', () => {
  const logo = readFileSync('assets/logo.svg', 'utf8');
  const cizgiler = [LOGO_DAIRE, ...LOGO_CIZGI.map((p) => p.d)];
  for (const d of cizgiler) for (const yer of [logo, gunesSvg(), readFileSync('public/index.html', 'utf8')]) expect(yer).toContain(d);
  expect(readFileSync('src/components/Brand.tsx', 'utf8')).toContain("from '../../ortak/logo'");
});
