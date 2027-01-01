/** Yazının satıra bölünmesi ve ekranda kalmaması gereken anlatım kusurları */
import { birarada } from '../../../ortak/metin';
import { formatDayIn, toDay } from '../calendar';

const { readdirSync, readFileSync, statSync } = jest.requireActual('fs') as { readdirSync: (d: string) => string[]; readFileSync: (f: string, e: 'utf8') => string; statSync: (f: string) => { isDirectory(): boolean } };
const files = (d: string): string[] => readdirSync(d).flatMap((n) => (n === '__tests__' ? [] : statSync(`${d}/${n}`).isDirectory() ? files(`${d}/${n}`) : [`${d}/${n}`]));
const _ = '\u00A0';

test('sayı kelimesinden, "ve" bağladığından ayrılmaz', () => {
  expect(birarada('En çok 4 kişi.')).toBe(`En çok 4${_}kişi.`);
  expect(birarada('8 – 14 Mart Pazar')).toBe(`8${_}–${_}14${_}Mart Pazar`);
  expect(birarada('3. gün tamam')).toBe(`3.${_}gün tamam`);
  expect(birarada('Zincirlerin ve günlerin')).toBe(`Zincirlerin ve${_}günlerin`);
  expect(birarada('Düz yazı')).toBe('Düz yazı');
});
test('günün eki ayın adına uyar', () => {
  expect(['2027-04-11', '2027-03-28', '2027-09-05'].map((d) => formatDayIn(toDay(d)))).toEqual(['11 Nisan’da', '28 Mart’ta', '5 Eylül’de']);
});
test('kullanıcının göreceği hiçbir yazıda kurulum dili ve düz kesme işareti yok', () => {
  const screens = [...files('src/app'), ...files('src/components'), 'src/state/store.tsx', 'public/gecer/uygulama.js', 'public/kitap/uygulama.js', 'public/spor/uygulama.js', 'public/ingilizce/uygulama.js'].map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/ .*$/gm, '')] as const);
  const bad = [/Firebase[’']/, /firestore\.rules/, /Authentication,/, /(Google|iPhone|Günebakan|Safari|Düzenle)'(da|de|ta|te|dan|den|ı|i|ın|in|a|e|ya|ye)\b/];
  expect(screens.flatMap(([f, s]) => bad.filter((b) => b.test(s)).map((b) => `${f}: ${b}`))).toEqual([]);
});
