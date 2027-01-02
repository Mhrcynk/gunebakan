import { dilIle } from '../../../ortak/dil';
import { SISTERS } from '../sisters';

const { readdirSync, readFileSync } = jest.requireActual('fs') as { readdirSync: (d: string, o: { withFileTypes: true }) => { name: string; isDirectory: () => boolean }[]; readFileSync: (f: string, e: 'utf8') => string };

/** Kullanıcı kuralı (31 Aralık 2026): yan yana ya da alt alta duran aynı türden öğelerin açıklaması aynı satır sayısındadır.
 *  Outfit 400 harf enleri, yüz birimde. Yazının eni ekran açmadan hesaplanır. */
const HARF = " abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789.,:;?!’“”'()-–/wxqWâîû\u00a0";
const EN = [21, 58, 58, 49, 49, 58, 54, 40, 58, 58, 55, 22, 22, 23, 50, 22, 86, 55, 57, 57, 58, 42, 43, 43, 37, 52, 52, 51, 51, 45, 70, 62, 69, 69, 74, 59, 57, 77, 77, 71, 26, 26, 50, 67, 55, 84, 71, 79, 79, 61, 63, 56, 56, 62, 68, 68, 69, 66, 58, 66, 35, 54, 54, 60, 54, 56, 52, 55, 56, 29, 28, 27, 27, 50, 26, 25, 43, 43, 24, 30, 30, 46, 55, 39, 75, 50, 58, 98, 58, 22, 52, 21];
const en = (yazi: string, boy: number) => ([...yazi].reduce((t, h) => t + (EN[HARF.indexOf(h)] ?? 70), 0) * boy) / 100;

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.name === '__tests__' ? [] : f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
/** Koddaki sabit yazılar; `${…}` yerine iki basamaklı bir sayı konur */
const yazilar = (kod: string) => [...kod.matchAll(/'([^'\n]{4,})'|"([^"\n]{4,})"|`([^`\n]{4,})`/g)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, '30')).filter((y) => /\s/.test(y));

/** 375 genişlikte simgeli satırda açıklamaya kalan yer: sağda ok varsa 206, anahtar varsa 167. Simgesiz satırda 56 fazlası */
const OK = 206;
const ANAHTAR = 167;

test('Günebakan satırlarının açıklaması tek satıra sığar', () => {
  const uzun: string[] = [];
  for (const f of files('src').filter((x) => x.endsWith('.tsx')))
    for (const m of readFileSync(f, 'utf8').matchAll(/<(?:Row|Fold) (.*)/g)) {
      const not = /\bnote=("[^"]*"|\{.*?\}(?= [a-zA-Z]+=| ?\/?>))/.exec(m[1]);
      if (!not || /\bright=/.test(m[1])) continue;
      const yer = (/\bon=/.test(m[1]) ? ANAHTAR : OK) + (/\bicon=|\bpic=/.test(m[1]) ? 0 : 56);
      for (const y of yazilar(not[1])) if (en(y, 14) > yer) uzun.push(`${f}: ${y}`);
    }
  for (const m of readFileSync('src/app/notifications.tsx', 'utf8').matchAll(/\bnote: iki\('([^']+)', '([^']+)'\)/g)) for (const y of [m[1], m[2]]) if (en(y, 14) > ANAHTAR) uzun.push(y);
  expect(uzun).toEqual([]);
});

test('Uygulamalar ekranındaki üç kutunun açıklaması tek satıra sığar', () => {
  const adlar = (d: string) => dilIle(d, () => SISTERS.map((s) => s.about));
  expect([...adlar('tr'), ...adlar('en')].filter((a) => en(a, 14) > 120)).toEqual([]);
});

test('yan uygulamaların ayar satırları ve şeritleri tek satıra sığar, kullanıcının yazdığı ad kesilir', () => {
  const uzun: string[] = [];
  for (const a of ['gecer', 'ingilizce', 'kitap', 'spor']) {
    const kod = readFileSync(`public/${a}/uygulama.js`, 'utf8');
    const satirlar = kod.split('\n').filter((s) => s.includes('Dock.ayarSatiri({'));
    expect(satirlar.length).toBeGreaterThan(2);
    for (const s of satirlar) {
      const not = /\bnot: (.*?), (?:on|acik|href|kisa)\b/.exec(s)![1];
      for (const y of yazilar(not)) if (en(y, 14) > (/\bacik: (?!undefined)/.test(s) ? ANAHTAR : OK)) uzun.push(`${a}: ${y}`);
      if (/zincir(\(\))?\.ad/.test(s)) expect(s).toContain('kisa: true');
    }
    for (const m of kod.matchAll(/\bserit\(iki\([^()]*\), iki\('([^']+)', '([^']+)'\)/g)) for (const y of [m[1], m[2]]) if (en(y, 15) > 207) uzun.push(`${a}: ${y}`);
  }
  expect(uzun).toEqual([]);
});

test('İngilizce Öğren seviyelerinin açıklaması iki dilde de tek satıra sığar', () => {
  const uzun = ['icerik', 'icerik-en'].flatMap((f) => Object.values((JSON.parse(readFileSync(`public/ingilizce/${f}.json`, 'utf8')) as { seviyeler: Record<string, { ne: string }> }).seviyeler).map((s) => s.ne)).filter((y) => en(y, 14.5) > 232);
  expect(uzun).toEqual([]);
});
