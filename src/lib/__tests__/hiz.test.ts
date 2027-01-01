/** Hızlı açılış: hizmet çalışanları saklanan sayfayı hemen verir, yeni sürümü arkada bütün olarak alır */
import { SISTERS } from '../sisters';

const { existsSync, readFileSync } = jest.requireActual('fs') as { existsSync: (f: string) => boolean; readFileSync: (f: string, e: 'utf8') => string };
const vm = jest.requireActual('vm') as { runInNewContext: (k: string, o: object) => void };
const ALAN = 'https://a.test';

type Yanit = { ok: boolean; govde: string; clone: () => Yanit; text: () => Promise<string>; json: () => Promise<unknown> };
const yanit = (govde: string | undefined): Yanit => ({ ok: govde !== undefined, govde: govde ?? '', clone: () => yanit(govde), text: async () => govde ?? '', json: async () => JSON.parse(govde ?? 'null') });

/** Sahte ağ ve depo ile sw.js dosyasını çalıştırır */
const kur = async (dosya: string, ag: Record<string, string>, acik = '/baska/') => {
  const haberler: unknown[] = [];
  const depolar = new Map<string, Map<string, Yanit>>();
  const adres = (k: string | { url: string }) => new URL(typeof k === 'string' ? k : k.url, ALAN).href;
  const istekler: string[] = [];
  let internet = true;
  const fetch = async (k: string | { url: string }) => {
    if (!internet) throw new Error('internet yok');
    const u = adres(k).replace(ALAN, '');
    istekler.push(u);
    return yanit(ag[u]);
  };
  const caches = {
    open: async (ad: string) => {
      const m = depolar.get(ad) ?? new Map<string, Yanit>();
      depolar.set(ad, m);
      return { match: async (k: string | { url: string }) => m.get(adres(k)), put: async (k: string | { url: string }, v: Yanit) => void m.set(adres(k), v), delete: async (k: { url: string }) => m.delete(adres(k)), keys: async () => [...m.keys()].map((url) => ({ url })) };
    },
    delete: async (ad: string) => depolar.delete(ad),
  };
  const din: Record<string, (e: object) => void> = {};
  const self = { addEventListener: (t: string, f: (e: object) => void) => (din[t] = f), skipWaiting: () => {}, clients: { claim: async () => {}, matchAll: async () => [{ url: ALAN + acik, postMessage: (m: unknown) => haberler.push(m), navigate: async () => {} }] }, location: { origin: ALAN } };
  vm.runInNewContext(readFileSync(dosya, 'utf8'), { self, caches, fetch, URL, Error });
  const calistir = async (tur: string, ek: object = {}) => {
    const bekleyen: Promise<unknown>[] = [];
    let cevap: Promise<Yanit> | undefined;
    din[tur]({ waitUntil: (p: Promise<unknown>) => bekleyen.push(p), respondWith: (p: Promise<Yanit>) => (cevap = p), ...ek });
    const sonuc = cevap && (await cevap.then((r) => (r.ok ? r.govde : null)));
    // Arkadaki iş de bitsin
    for (let n = 0; n < bekleyen.length; n++) await bekleyen[n];
    return sonuc;
  };
  await calistir('install');
  await calistir('activate');
  return {
    ac: (u: string, mode = 'navigate') => calistir('fetch', { request: { url: ALAN + u, method: 'GET', mode } }),
    istekler,
    haberler,
    internetKes: () => (internet = false),
  };
};

describe.each(SISTERS.map((s) => s.id))('%s', (id) => {
  const kok = `/gunebakan/${id}/`;
  const surum = (n: number) => ({ [kok]: `<link href="stil.css?v=${n}"><script src="uygulama.js?v=${n}"></script><link href="../ortak/bulut.js?v=1">`, [`${kok}stil.css?v=${n}`]: `stil${n}`, [`${kok}uygulama.js?v=${n}`]: `kod${n}`, '/gunebakan/ortak/bulut.js?v=1': 'bulut' });
  test('ikinci açılış interneti beklemez, yeni sürüm bir sonrakinde gelir', async () => {
    const ag: Record<string, string> = surum(1);
    const sw = await kur(`public/${id}/sw.js`, ag, kok);
    sw.istekler.length = 0;
    expect(await sw.ac(`${kok}uygulama.js?v=1`, 'no-cors')).toBe('kod1');
    expect(sw.istekler).toEqual([]);
    Object.assign(ag, surum(2));
    expect(await sw.ac(kok)).toContain('v=1');
    expect(sw.haberler).toEqual([{ yeniSurum: kok }]);
    expect(await sw.ac(kok)).toContain('v=2');
    // Değişmeyen sürüm haber vermez
    expect(sw.haberler).toHaveLength(1);
    expect(await sw.ac(`${kok}uygulama.js?v=2`, 'no-cors')).toBe('kod2');
  });
  test('internetsiz açılır, yarım kalan yeni sürüm sayfayı bozmaz', async () => {
    const ag: Record<string, string> = surum(1);
    const sw = await kur(`public/${id}/sw.js`, ag);
    // Yeni sayfa yayında ama dosyası daha yok
    ag[kok] = surum(2)[kok];
    await sw.ac(kok);
    sw.internetKes();
    expect(await sw.ac(kok)).toContain('v=1');
    expect(await sw.ac(`${kok}stil.css?v=1`, 'no-cors')).toBe('stil1');
    expect(await sw.ac('/gunebakan/ortak/bulut.js?v=1', 'no-cors')).toBe('bulut');
  });
  test('sayfanın istediği her dosya yerinde durur', () => {
    const html = readFileSync(`public/${id}/index.html`, 'utf8');
    for (const [, d] of html.matchAll(/(?:src|href)="([^"]+?)(?:\?v=\d+)?"/g)) expect([d, existsSync(new URL(d, `${ALAN}/public/${id}/`).pathname.slice(1))]).toEqual([d, true]);
    expect(html).toContain('<template id="logo"><svg');
    expect(readFileSync(`public/${id}/sw.js`, 'utf8')).toBe(readFileSync('ortak/sw.js', 'utf8').replace('__AD__', id));
  });
});

test('Günebakan: yeni sürüm bütün dosyalarıyla alınır, yarım sürüm açılmaz', async () => {
  const surum = (n: number) => ({ '/gunebakan/': `<script src="/gunebakan/_expo/a${n}.js"></script>`, '/gunebakan/dosyalar.json': JSON.stringify([`/gunebakan/_expo/a${n}.js`, `/gunebakan/_expo/b${n}.js`]), [`/gunebakan/_expo/a${n}.js`]: `a${n}`, [`/gunebakan/_expo/b${n}.js`]: `b${n}` });
  const ag: Record<string, string> = surum(1);
  const sw = await kur('public/sw.js', ag, '/gunebakan/');
  sw.istekler.length = 0;
  expect(await sw.ac('/gunebakan/?ac=x')).toContain('a1');
  // Değişmeyen sürümde yalnızca sayfa sorulur
  expect(sw.istekler).toEqual(['/gunebakan/']);
  const yeni = surum(2);
  ag['/gunebakan/'] = yeni['/gunebakan/'];
  await sw.ac('/gunebakan/');
  expect(await sw.ac('/gunebakan/settings')).toContain('a1');
  expect(await sw.ac('/gunebakan/_expo/b1.js', 'no-cors')).toBe('b1');
  expect(sw.haberler).toEqual([]);
  Object.assign(ag, yeni);
  await sw.ac('/gunebakan/');
  expect(sw.haberler).toEqual([{ yeniSurum: '/gunebakan/' }]);
  sw.internetKes();
  expect(await sw.ac('/gunebakan/')).toContain('a2');
  expect(await sw.ac('/gunebakan/_expo/b2.js', 'no-cors')).toBe('b2');
  await expect(sw.ac('/gunebakan/_expo/a1.js', 'no-cors')).rejects.toThrow('internet yok');
});

describe('yeni sürüm gelince sayfa', () => {
  const { surumIzle } = jest.requireActual('../../../ortak/surum') as { surumIzle: (yol: string, rahat: () => boolean) => void };
  const eski = Object.fromEntries(['navigator', 'document', 'sessionStorage', 'location'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const koy = (k: string, value: unknown) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  afterEach(() => Object.entries(eski).forEach(([k, d]) => (d ? Object.defineProperty(globalThis, k, d) : delete (globalThis as Record<string, unknown>)[k])));
  let saat = 1e12;
  beforeEach(() => (jest.useFakeTimers({ doNotFake: ['Date', 'nextTick', 'setImmediate'] }), void jest.spyOn(Date, 'now').mockImplementation(() => saat)));
  afterEach(() => (jest.restoreAllMocks(), jest.useRealTimers()));
  const gec = (ms: number) => { for (let i = 0; i < ms; i += 500) (saat += 500, jest.advanceTimersByTime(500)); };
  const sahne = (rahat = true) => {
    const durum = { rahat };
    const din: Record<string, (e?: unknown) => void> = {};
    const reload = jest.fn();
    const kayit = new Map<string, string>();
    const doc = { hidden: false, addEventListener: (t: string, f: () => void) => (din[t] = f) };
    const soruldu: string[] = [];
    // Kitap hiç açılmamış: kaydı yoktur, üst adresin kaydı döner
    const kayitlar = (y: string) => ({ scope: `https://a.test${/kitap|spor/.test(y) ? '/gunebakan/' : y}`, active: { postMessage: () => soruldu.push(y) } });
    koy('navigator', { serviceWorker: { addEventListener: (t: string, f: () => void) => (din[t] = f), getRegistration: async (y: string) => kayitlar(y) } });
    koy('document', doc);
    koy('sessionStorage', { getItem: (k: string) => kayit.get(k) ?? null, setItem: (k: string, v: string) => kayit.set(k, v) });
    koy('location', { reload });
    surumIzle('/gunebakan/', () => durum.rahat);
    const don = (sure: number) => {
      doc.hidden = true;
      din.visibilitychange();
      saat += sure;
      doc.hidden = false;
      din.visibilitychange();
    };
    return { din, don, reload, durum, soruldu, haber: (yol = '/gunebakan/') => din.message({ data: { yeniSurum: yol } }) };
  };
  test('dokunulmamışsa hemen, bir kez tazelenir', () => {
    const s = sahne();
    s.haber('/gunebakan/gecer/');
    expect(s.reload).not.toHaveBeenCalled();
    s.haber();
    s.haber();
    expect(s.reload).toHaveBeenCalledTimes(1);
  });
  test('kullanılırken bölünmez, birkaç saniye dokunulmayınca tazelenir', () => {
    const s = sahne();
    s.din.pointerdown();
    s.haber();
    gec(2000);
    s.din.pointerdown();
    gec(2000);
    expect(s.reload).not.toHaveBeenCalled();
    gec(2000);
    expect(s.reload).toHaveBeenCalledTimes(1);
  });
  test('Google girişinden dönüş gibi kısa gidiş hemen tazelemez, uzun aradan sonra tazelenir', () => {
    const s = sahne();
    s.din.pointerdown();
    s.haber();
    s.don(30e3);
    expect(s.reload).not.toHaveBeenCalled();
    s.don(300e3);
    expect(s.reload).toHaveBeenCalledTimes(1);
  });
  test('bir işin ortasında tazelenmez, ana ekrana dönünce tazelenir', () => {
    const s = sahne(false);
    s.haber();
    s.don(300e3);
    gec(60000);
    expect(s.reload).not.toHaveBeenCalled();
    s.durum.rahat = true;
    gec(1000);
    expect(s.reload).toHaveBeenCalledTimes(1);
  });
  test('açılınca öteki uygulamaların yenisi de alınır, açılmamış olana sorulmaz', async () => {
    const s = sahne();
    gec(2000);
    await Promise.resolve().then(() => {}).then(() => {});
    expect(s.soruldu).toEqual(['/gunebakan/gecer/', '/gunebakan/ingilizce/']);
  });
});
test('kaldırılan Devamı Var hiçbir ekranda geçmez', () => {
  for (const f of ['src/components/Slides.tsx', 'src/components/Welcome.tsx', 'src/app/how.tsx', 'public/gizlilik/index.html', 'public/index.html', 'public/davet/index.html', 'public/giris/index.html', 'public/manifest.json', ...SISTERS.flatMap((s) => [`public/${s.id}/uygulama.js`, `public/${s.id}/index.html`])]) expect([f, /Devam[ıi] Var|dört uygulama|dizini izle/i.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
});
