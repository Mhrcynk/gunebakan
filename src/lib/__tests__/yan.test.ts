/** Yan uygulamalarla Günebakan arasındaki bağ: zincir açma, iki yönlü işaret, halkaya yazılan hafta */
import { gelenler, sonrasi, uygunZincir, yeniZincir } from '../../../ortak/bag';
import { emptyState, restore } from '@/state/model';
import { toDay } from '../calendar';
import { fromTree } from '../cloudDoc';
import { due, payloadOf } from '../dispatch';
import { sisterOf, SISTERS } from '../sisters';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const G = require('../../../public/gecer/kayit.js');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const I = require('../../../public/ingilizce/kayit.js');
const { existsSync, readFileSync } = jest.requireActual('fs') as { existsSync: (f: string) => boolean; readFileSync: (f: string, e: 'utf8') => string };

const sigara = () => yeniZincir({ uygulama: 'gecer', ad: 'Sigara', birakma: true, hafta: 7, saat: '21:30', bas: '2027-01-04' });

test('yan uygulamanın açtığı zincir Günebakan’ın kendi açtığıyla aynı biçimdedir', () => {
  const c = sigara();
  const today = toDay('2026-12-30');
  const s = fromTree({ chains: { [c.id]: c } }, emptyState(today), today);
  expect(s.chains).toEqual([c]);
  expect(restore(JSON.stringify(s), today).chains).toEqual([c]);
});
test('uygun zincir varsa yenisi açılmaz, tür ve ad gözetilir', () => {
  const z = [{ id: 'a', name: 'Kitap' }, { id: 'b', name: 'Sigarasız gün' }, { id: 'c', name: 'SİGARA', quit: true, archived: true }, { id: 'd', name: 'Sigara', quit: true }];
  const ara = (l: object[]) => uygunZincir(l, 'gecer', { birakma: true, kalip: /sigara/ })?.id;
  expect(ara(z)).toBe('d');
  expect(ara(z.slice(0, 3))).toBeUndefined();
  expect(uygunZincir([{ id: 'x', name: 'İngilizce' }], 'ingilizce', { birakma: false, kalip: /[iı]ngilizce/ })?.id).toBe('x');
});

const gel = (orada: string[], bilinen: string[] | null, bekleyen: Record<string, number>, kendi: Record<string, 0 | 1>) => {
  const kume = (l: string[]) => Object.fromEntries(l.map((g) => [g, 1]));
  return gelenler({ zincir: { days: kume(orada) }, bilinen: bilinen && kume(bilinen), bekleyen, kendi: (g: string) => kendi[g] ?? null, bas: '2027-01-04', bugun: '2027-01-08' });
};
test('Günebakan’da işaretlenen gün buraya gelir', () => {
  expect(gel(['2027-01-05'], [], {}, {})).toEqual({ '2027-01-05': 1 });
  // İlk eşitlemede de gelir, bırakma gününden öncesi ve gelecek gelmez
  expect(gel(['2027-01-03', '2027-01-05', '2027-01-09'], null, {}, {})).toEqual({ '2027-01-05': 1 });
});
test('Günebakan’da kaldırılan işaret burada da kalkar', () => {
  expect(gel([], ['2027-01-05'], {}, { '2027-01-05': 1 })).toEqual({ '2027-01-05': null });
  // Daha gönderilmemiş günün orada olmaması kaldırıldığı anlamına gelmez
  expect(gel([], [], { '2027-01-05': 1 }, { '2027-01-05': 1 })).toEqual({});
  expect(gel([], null, {}, { '2027-01-05': 1 })).toEqual({});
});
test('burada “içtim” denen güne dokunulmaz, buradaki değişiklik öndedir', () => {
  expect(gel(['2027-01-05'], [], {}, { '2027-01-05': 0 })).toEqual({});
  expect(gel(['2027-01-05'], ['2027-01-05'], { '2027-01-05': 0 }, { '2027-01-05': 0 })).toEqual({});
});
test('gönderimden sonra bilinen günler zincirle aynıdır, ikinci eşitleme bir şey değiştirmez', () => {
  const z = { days: { '2027-01-04': 1, '2027-01-05': 1 } };
  const bilinen = sonrasi(z, { '2027-01-05': 0, '2027-01-06': 1 });
  expect(bilinen).toEqual({ '2027-01-04': 1, '2027-01-06': 1 });
  expect(gelenler({ zincir: { days: bilinen }, bilinen, bekleyen: {}, kendi: (g: string) => (bilinen[g] ? 1 : g === '2027-01-05' ? 0 : null), bas: '2027-01-04', bugun: '2027-01-08' })).toEqual({});
});

test('Geçer’in halkası Günebakan’ın haftasıyla aynıdır', () => {
  const s = { ...G.bos(), tek: { birak: { g: '2027-01-07' } }, gun: { '2027-01-07': { d: 1 }, '2027-01-11': { d: 1 } } };
  // Perşembe bırakan, ilk hafta dört parça görür
  expect(G.halka(s, '2027-01-08')).toEqual([1, null, null, null]);
  expect(G.halka(s, '2027-01-12')).toEqual([1, null, null, null, null, null, null]);
  expect([G.pazartesi('2027-01-10'), G.pazartesi('2027-01-11')]).toEqual(['2027-01-04', '2027-01-11']);
});
test('halkaya o haftanın işi yazılır', () => {
  const istek = { a: { g: '2027-01-05', s: 18, son: 'gecti' }, b: { g: '2027-01-11', s: 1, son: 'gecti' }, c: { g: '2027-01-12', s: 9, son: 'icti' }, d: { g: '2027-01-12', s: 9, son: 'gecti' } };
  expect(G.haftalar({ ...G.bos(), istek })).toEqual({ '2027-01-04': '2 kez canın çekti, hepsi geçti', '2027-01-11': '2 kez canın çekti, 1 geçti' });
  expect(I.haftalar({ hafta: { 1: { n: 0, adim: ['2026-12-29', '2026-12-30', '2027-01-04'] } } }, ['Dinle', 'Kur', 'Söyle', 'Değiştir', 'Konuş'])).toEqual({ '2026-12-28': 'Dersler: Dinle, Kur', '2027-01-04': 'Dersler: Söyle' });
  const notes = { gecer: { zincir: 'yan-gecer', haftalar: { '2027-01-04': 'x' } } };
  expect(sisterOf(notes, 'yan-gecer', '2027-01-04')).toEqual({ sister: SISTERS[0], week: 'x' });
  expect(sisterOf(notes, 'yan-gecer', '2027-01-11')?.week).toBe('');
  expect(sisterOf(notes, 'kitap')).toBeNull();
  expect(sisterOf({ gecer: { zincir: '' } }, '')).toBeNull();
});
test('bağlı zincirin hatırlatması yan uygulamayı açar, düğmesi yine işaretler', () => {
  const [r] = due({ chains: { 'yan-gecer': sigara() } }, new Date(2027, 0, 5, 21, 30), 0);
  const p = payloadOf(r, 'https://a/gunebakan/', { gecer: { zincir: 'yan-gecer' } });
  expect(p.url).toBe('https://a/gunebakan/gecer/');
  expect(p.actions[0].url).toContain('?isaret=yan-gecer~2027-01-05~1');
  expect(payloadOf(r, 'https://a/gunebakan/').url).toBe('https://a/gunebakan/?ac=yan-gecer');
});
test('her yan uygulamanın sayfası, dönüş adresi ve Günebakan’dan muafiyeti vardır', () => {
  SISTERS.forEach((s) => {
    expect(existsSync(`public/${s.path}index.html`)).toBe(true);
    expect(readFileSync('public/giris/index.html', 'utf8')).toContain(`${s.id}: '/gunebakan/${s.path}'`);
    expect(readFileSync('public/sw.js', 'utf8')).toContain(`'/gunebakan/${s.path}'`);
  });
});

test('tek adres vardır: yan uygulama ayrı kurulmaz, kendi başına açılmaz, eski adres hiçbir yerde kalmaz', () => {
  const fs = jest.requireActual('fs') as { existsSync: (f: string) => boolean; readFileSync: (f: string, e: 'utf8') => string };
  for (const s of SISTERS) {
    const html = fs.readFileSync(`public/${s.id}/index.html`, 'utf8');
    expect([s.id, fs.existsSync(`public/${s.id}/manifest.json`)]).toEqual([s.id, false]);
    expect(html).toContain('<link rel="manifest" href="../manifest.json">');
    expect(html).toContain('content="Günebakan"');
    expect(html).toContain(`getItem('${s.id}/v1')`);
    expect(fs.readFileSync(`public/${s.id}/uygulama.js`, 'utf8')).not.toContain('/zincir/');
  }
  for (const f of ['app.json', 'public/index.html', 'public/manifest.json', 'public/davet/index.html', 'public/giris/index.html', 'public/gizlilik/index.html', 'ortak/giris.mjs', 'public/ortak/bulut.js', 'src/lib/share.ts', 'src/lib/together.ts', 'bildirim/gonderici.ts']) expect([f, /github\.io\/zincir|["'`(]\/zincir\//.test(fs.readFileSync(f, 'utf8'))]).toEqual([f, false]);
});
