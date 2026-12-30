/** Alttaki dock: halkaların hesabı, çizimi ve yan uygulamalardaki kopyaları */
import { ADLAR, dockVerisi, gorunen, gunesSvg, halkalar, isini, kapsulEni, logoSvg, OLCU, SIRA, sozle } from '../../../ortak/dock';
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
test('ekran okuyucu haftayı söyler, hedefi aşmaz', () => {
  expect(sozle('kitap', { hedef: 4, n: 5, bugun: true })).toBe('Sayfa Arası. Bu hafta 4 günden 4 tanesi tamam');
});
test('alt çubuktan kaldırma: hesaba gider, açık uygulama yine görünür', () => {
  const s = reduce(emptyState(toDay(T)), { type: 'dock', id: 'kitap', on: false });
  expect(fromTree(toTree(s), emptyState(toDay(T)), toDay(T)).dock).toEqual({ kitap: false });
  expect(gorunen(SIRA, s.dock)).toEqual(['gecer', 'ingilizce']);
  expect(gorunen(SIRA, s.dock, 'kitap')).toEqual(SIRA);
  expect(gorunen(SIRA, null)).toEqual(SIRA);
});
test('kapsül en dar ekrana sığar, gözler eşittir, ışınlara değmez', () => {
  expect(kapsulEni(3)).toBeLessThanOrEqual(320 - 16);
  for (const n of [1, 2, 3]) expect((kapsulEni(n) - 2 * OLCU.yan) / n).toBe(OLCU.goz);
  // Dokunma alanı en az 44
  expect(Math.min(OLCU.goz, OLCU.boy)).toBeGreaterThanOrEqual(44);
  // Işının ucu halkanın ortasından yukarıda: 239 birim ve çizginin yarısı
  const isinUcu = ((257 - 18 + 15) * OLCU.logoBoy) / 424 * OLCU.acikken;
  expect(OLCU.ust - isinUcu).toBeGreaterThan(10);
});
test('dock bakılan ekranlarda da durur, bir işin ortasında durmaz', () => {
  const docklu = (a: string) => [...readFileSync(`public/${a}/uygulama.js`, 'utf8').matchAll(/docklu\((ust\('?([^',)]+)|Dock\.ayarBasi)/g)].map((m) => m[2] ?? 'Ayarlar');
  expect(docklu('gecer')).toEqual(['Kumbara', 'Bedenim', 'Zor anların', 'Nedenlerin', 'Destek al', 'Ayarlar']);
  expect(docklu('ingilizce')).toEqual(['Kelimelerim', 'Kelime testi', 'Seviyen', 'Ayarlar']);
  expect(docklu('kitap')).toEqual(['k.ad', 'Alıntılar', 'Raf', 'Ayarlar']);
  // Günebakan'da altta düğmesi olmayan her ekran
  expect(readFileSync('src/components/Screen.tsx', 'utf8')).toContain('{!footer && <Dock');
});
test('seçili uygulamanın yönündeki ışın turuncudur, yalnızca o', () => {
  expect(SIRA.map((id) => isini(SIRA, id))).toEqual([0, 1, 2]);
  expect(isini(['kitap'], 'kitap')).toBe(1);
  expect(isini(['gecer', 'kitap'], 'kitap')).toBe(2);
  expect(isini(SIRA, 'gunebakan')).toBe(-1);
  const turuncu = (s: string) => s.split('stroke="#DD8B3F" stroke-width="30"').length - 1;
  expect([gunesSvg(), gunesSvg(0), gunesSvg(2)].map(turuncu)).toEqual([0, 1, 1]);
});
test('dockta her uygulamanın kendi logosu ve kendi yazısı durur', () => {
  for (const id of SIRA) {
    const asil = readFileSync(`public/${id}/logo.svg`, 'utf8').trim();
    expect(logoSvg(id as 'gecer')).toBe(asil);
    // Uygulamanın kendi ekranında gösterdiği de budur
    expect(readFileSync(`public/${id}/index.html`, 'utf8')).toContain(`<template id="logo">${asil}</template>`);
    expect(readFileSync(`public/${id}/stil.css`, 'utf8')).toMatch(/\.marka \{[^}]*letter-spacing: -\.01em/);
  }
  expect(readFileSync('ortak/dock.js', 'utf8')).toMatch(/\.dkPano a \{[^}]*font-weight: 900; letter-spacing: -\.01em/);
});
test('dock hareketi yalnızca yer, boy, saydamlık ve ışının rengiyle yapılır', () => {
  const stil = /const STIL = `([^`]*)`/.exec(readFileSync('ortak/dock.js', 'utf8'))![1];
  const ozellik = [...stil.matchAll(/transition: ([^;]+);/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(',').map((x) => x.trim().split(' ')[0]));
  expect(new Set(ozellik)).toEqual(new Set(['opacity', 'visibility', 'transform', 'stroke', 'none']));
  expect(stil).not.toContain('@keyframes');
});
test("Dile Gel'in sayfayla gelen içeriği günceldir", () => {
  const w: { DileGelVeri?: { icerik: unknown; halka: unknown } } = {};
  new Function('window', readFileSync('public/ingilizce/veri.js', 'utf8'))(w);
  for (const ad of ['icerik', 'halka'] as const) expect(w.DileGelVeri![ad]).toEqual(JSON.parse(readFileSync(`public/ingilizce/${ad}.json`, 'utf8')));
});
test('yan uygulamalardaki kopyalar aynıdır ve günceldir', () => {
  const l = SISTERS.map((s) => readFileSync(`public/${s.path}dock.js`, 'utf8'));
  expect(new Set(l).size).toBe(1);
  // Derleme unutulursa yazılar ve çizimler tutmaz
  const kaynak = readFileSync('ortak/dock.js', 'utf8');
  for (const parca of readFileSync('ortak/logolar.js', 'utf8').match(/d="M[^"$]{20,}"/g) ?? []) expect(l[0]).toContain(parca);
  const stil = /const STIL = `([^`]*)`/.exec(kaynak)![1].trim().split('\n');
  // Ölçüler (${OLCU...}) derlemede kısalır, aralarındaki yazılar aynı kalır
  for (const satir of stil) for (const parca of satir.split(/\$\{[^}]*\}/)) expect(l[0]).toContain(parca);
});
test('Günebakan her yerde aynı işareti taşır: simge, ana ekran, açılış, dock', () => {
  const logo = readFileSync('assets/logo.svg', 'utf8');
  // Dockta üç ışın ayrı çizilir ki rengi değişebilsin
  const cizgiler = [LOGO_DAIRE, ...LOGO_CIZGI.slice(0, 2).map((p) => p.d)];
  for (const d of LOGO_CIZGI[2].d.split(/(?=M)/)) expect(gunesSvg()).toContain(`d="${d}"`);
  for (const yer of [logo, readFileSync('public/index.html', 'utf8')]) expect(yer).toContain(LOGO_CIZGI[2].d);
  for (const d of cizgiler) for (const yer of [logo, gunesSvg(), readFileSync('public/index.html', 'utf8')]) expect(yer).toContain(d);
  expect(readFileSync('src/components/Brand.tsx', 'utf8')).toContain("from '../../ortak/logo'");
});
