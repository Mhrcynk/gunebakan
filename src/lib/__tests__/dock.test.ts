/** Alttaki çubuk: dört yer, çizimi ve yan uygulamalardaki kopyaları */
import { ADLAR, logoSvg, OLCU, SIRA, yerAdi, YERLER, yerSvg } from '../../../ortak/dock';
import { LOGO_CIZGI, LOGO_DAIRE } from '../../../ortak/logo';
import { emptyState } from '@/state/model';
import { ownPart, toTree } from '../cloudDoc';
import { toDay } from '../calendar';
import { SISTERS } from '../sisters';
import { isRoot, tabOf, TABS } from '../tabs';

jest.mock('expo-router', () => ({ router: {} }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync: (p: string, e: string) => string; existsSync: (p: string) => boolean };
const readFileSync = fs.readFileSync;

test('çubuk ile yan uygulama listesi aynı uygulamaları tanır', () => {
  expect(SIRA).toEqual(SISTERS.map((s) => s.id));
  for (const s of SISTERS) expect((ADLAR as Record<string, string>)[s.id]).toBe(s.name);
});
test('dört yer vardır, her birinin ekranı durur', () => {
  expect(YERLER.map((y) => y.ad)).toEqual(['Bugün', 'Yıl', 'Birlikte', 'Ben']);
  for (const y of YERLER) expect(fs.existsSync(`src/app/(tabs)/${y.yol || 'index'}.tsx`)).toBe(true);
});
test('her yerin boş ve boyalı simgesi vardır, seçili olan koyudur', () => {
  for (const y of YERLER) {
    const [bos, dolu] = [yerSvg(y.id, false), yerSvg(y.id, true)];
    for (const x of [bos, dolu]) expect(x).not.toMatch(/RENK|NaN|undefined/);
    expect(bos).toContain('#6B6250');
    expect(bos).not.toMatch(/fill="#(F8D3A2|F8C583|CFE3C0|BFDCE8|F0C6CD)"/);
    expect(dolu).toMatch(/fill="#(F8D3A2|F8C583|CFE3C0|BFDCE8|F0C6CD)"/);
  }
});
test('dört yer sekmelerde tek tek yazılıdır, yazılmayan boş açılır', () => {
  const src = readFileSync('src/app/(tabs)/_layout.tsx', 'utf8');
  for (const y of YERLER) expect(src).toContain(`<Tabs.Screen name="${y.yol || 'index'}" />`);
});
test('bildirimden gelen adres ekran açılınca temizlenir', () => {
  // setParams sekmelerde adresi temizlemiyor: geri gelince aynı ekran yeniden açılırdı
  expect(readFileSync('src/app/(tabs)/index.tsx', 'utf8')).not.toContain('setParams');
});
test('iç ekran hangi yerin içindeyse o seçilidir', () => {
  expect(TABS.map((t) => tabOf(t.path))).toEqual(['bugun', 'yil', 'birlikte', 'ben']);
  expect(['/chain/a', '/aim/a', '/day/a', '/new'].map(tabOf)).toEqual(['bugun', 'bugun', 'bugun', 'bugun']);
  expect(['/together/a', '/friend/b', '/invite', '/call/a', '/group/a'].map(tabOf)).toEqual(Array(5).fill('birlikte'));
  expect(['/profile', '/how', '/notifications', '/backup', '/apps'].map(tabOf)).toEqual(Array(5).fill('ben'));
  expect(['/book', '/month/2027-03', '/archive', '/year'].map(tabOf)).toEqual(Array(4).fill('yil'));
  expect([isRoot('/'), isRoot('/friends'), isRoot('/chain/a')]).toEqual([true, true, false]);
});
test('bekleyen çağrı ekran okuyucuya da söylenir', () => {
  expect(yerAdi(YERLER[2], 2)).toBe('Birlikte, 2 çağrı bekliyor');
  expect(yerAdi(YERLER[2], 0)).toBe('Birlikte');
  expect(yerAdi(YERLER[0], 2)).toBe('Bugün');
});
test('dokunma alanı en dar ekranda da 44 pikselden küçük değildir', () => {
  expect(OLCU.boy).toBeGreaterThanOrEqual(44);
  expect((320 - 12) / YERLER.length).toBeGreaterThanOrEqual(44);
});
test('uygulama gizleme ayarı kalktı: hesaba yazılmaz, eskisi silinmez', () => {
  expect(toTree(emptyState(toDay('2027-01-14')))).not.toHaveProperty('dock');
  expect(ownPart({ dock: { kitap: false }, sound: true })).toEqual({ sound: true });
});
test('çubuk bakılan ekranlarda da durur, bir işin ortasında durmaz', () => {
  const docklu = (a: string) => [...readFileSync(`public/${a}/uygulama.js`, 'utf8').matchAll(/docklu\((ust\((?:iki\()?'?([^',)]+)|Dock\.ayarBasi)/g)].map((m) => m[2] ?? 'Ayarlar');
  expect(docklu('gecer')).toEqual(['Kumbara', 'Bedenim', 'Zor anların', 'Nedenlerin', 'Destek al', 'Ayarlar']);
  expect(docklu('ingilizce')).toEqual(['Kelimelerim', 'Kelime testi', 'Seviyen', 'Ayarlar']);
  expect(docklu('kitap')).toEqual(['k.ad', 'Alıntılar', 'Raf', 'Ayarlar']);
  // Günebakan'da altta düğmesi olmayan her ekran
  expect(readFileSync('src/components/Screen.tsx', 'utf8')).toContain('{!footer && <Dock');
});
test('yan uygulamanın logosu her yerde kendi logosudur', () => {
  for (const id of SIRA) {
    const asil = readFileSync(`public/${id}/logo.svg`, 'utf8').trim();
    expect(logoSvg(id as 'gecer')).toBe(asil);
    expect(readFileSync(`public/${id}/index.html`, 'utf8')).toContain(`<template id="logo">${asil}</template>`);
    expect(readFileSync(`public/${id}/stil.css`, 'utf8')).toMatch(/\.marka \{[^}]*letter-spacing: -\.01em/);
  }
});
test('yan uygulamanın ayrı giriş ekranı yoktur', () => {
  for (const id of SIRA) {
    const s = readFileSync(`public/${id}/uygulama.js`, 'utf8');
    expect(s).toContain('Dock.kapi({ donuyor, hesap })');
    expect(s).not.toMatch(/Girişsiz dene|Try without signing in|vaatler|const karsila\b/);
    expect(readFileSync(`public/${id}/index.html`, 'utf8')).toContain('"veri":\\{');
  }
});
test('çubuğun hareketi yalnızca yer, boy ve saydamlıkla yapılır', () => {
  const stil = /const STIL = `([^`]*)`/.exec(readFileSync('ortak/dock.js', 'utf8'))![1];
  const ozellik = [...stil.matchAll(/transition: ([^;]+);/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(',').map((x) => x.trim().split(' ')[0]));
  expect(new Set(ozellik)).toEqual(new Set(['opacity', 'visibility', 'transform', 'none']));
  expect(stil).not.toContain('@keyframes');
  // Açılıştaki yer tutucu çubukla aynı boydadır
  expect(readFileSync('public/index.html', 'utf8')).toContain(`calc(${OLCU.boy}px + var(--dkAlt, max(${OLCU.alt}px,`);
});
test("İngilizce Öğren'in sayfayla gelen içeriği günceldir", () => {
  const w: { DileGelVeri?: { icerik: unknown; en: unknown } } = {};
  new Function('window', readFileSync('public/ingilizce/veri.js', 'utf8'))(w);
  expect(w.DileGelVeri!.icerik).toEqual(JSON.parse(readFileSync('public/ingilizce/icerik.json', 'utf8')));
  expect(w.DileGelVeri!.en).toEqual(JSON.parse(readFileSync('public/ingilizce/icerik-en.json', 'utf8')));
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
test('Günebakan her yerde aynı işareti taşır: simge, ana ekran, açılış, çubuk', () => {
  const logo = readFileSync('assets/logo.svg', 'utf8');
  const cizgiler = [LOGO_DAIRE, ...LOGO_CIZGI.map((p) => p.d)];
  for (const d of cizgiler) for (const yer of [logo, yerSvg('bugun', true), readFileSync('public/index.html', 'utf8')]) expect(yer).toContain(d);
  expect(readFileSync('src/components/Brand.tsx', 'utf8')).toContain("from '../../ortak/logo'");
});
