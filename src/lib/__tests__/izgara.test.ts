declare const require: (name: string) => unknown;
const { readFileSync, readdirSync, statSync } = require('fs') as { readFileSync: (p: string, e: string) => string; readdirSync: (p: string) => string[]; statSync: (p: string) => { isDirectory: () => boolean } };
const join = (a: string, b: string) => `${a}/${b}`;

/**
 * Boşluk, yazı boyu ve köşe ölçüleri tek ölçekten gelir (TASARIM.md, "Ölçüler").
 * Boşluk 4'ün katıdır; küçük parçanın içinde 2 ve 6 olur. Eksi kenar boşluğu göz hizasıdır, ölçeğe bağlı değildir.
 */
const YAZI = [12, 13, 14, 15, 16, 17, 18, 20, 24, 28, 32, 38, 44, 56, 72, 92, 124];
const KOSE = [0, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40, 70, 99];
const izgarada = (v: number) => v > 72 || v % 4 === 0 || v === 1 || v === 2 || v === 6;

const altinda = (yer: string): string[] => readdirSync(yer).flatMap((ad) => {
  const yol = join(yer, ad);
  return statSync(yol).isDirectory() ? (ad === '__tests__' ? [] : altinda(yol)) : /\.tsx?$/.test(ad) ? [yol] : [];
});
const STILLER = ['gecer', 'ingilizce', 'kitap', 'spor'].map((a) => `public/${a}/stil.css`).concat('araclar/dugme.mjs', 'ortak/dock.js', 'ortak/ayar.js', 'ortak/takvim.js', 'ortak/gunes.js');
const sayilar = (s: string) => [...s.matchAll(/(?<![\w.#-])(\d+(?:\.\d+)?)px\b/g)].map((m) => Number(m[1]));

test('yan uygulamalarda boşluk, yazı boyu ve köşe ölçekten gelir', () => {
  const kacak: string[] = [];
  for (const yol of STILLER) {
    const s = readFileSync(yol, 'utf8');
    for (const m of s.matchAll(/(?<![\w-])(padding(?:-[a-z]+)?|gap|row-gap|column-gap|margin(?:-[a-z]+)?): ?([^;}"'`\n]+)/g)) for (const v of sayilar(m[2])) if (!izgarada(v)) kacak.push(`${yol} ${m[1]}: ${v}`);
    for (const m of s.matchAll(/(?<![\w-])font-size: ?([^;}"'`\n]+)/g)) for (const v of sayilar(m[1])) if (v >= 12 && v <= 124 && !YAZI.includes(v)) kacak.push(`${yol} font-size: ${v}`);
    for (const m of s.matchAll(/(?<![\w-])border-radius: ?([^;}"'`\n]+)/g)) for (const v of sayilar(m[1])) if (!KOSE.includes(v)) kacak.push(`${yol} border-radius: ${v}`);
  }
  expect(kacak).toEqual([]);
});

test('Günebakan’da boşluk, yazı boyu ve köşe ölçekten gelir', () => {
  const kacak: string[] = [];
  for (const yol of altinda('src')) {
    const s = readFileSync(yol, 'utf8');
    for (const m of s.matchAll(/\b(padding(?:Top|Bottom|Left|Right|Horizontal|Vertical)?|gap|rowGap|columnGap|margin(?:Top|Bottom|Left|Right|Horizontal|Vertical)?): (\d+(?:\.\d+)?)(?=[,} ])/g)) if (!izgarada(Number(m[2]))) kacak.push(`${yol} ${m[1]}: ${m[2]}`);
    for (const m of s.matchAll(/\bfontSize: (\d+(?:\.\d+)?)(?=[,} ])/g)) if (Number(m[1]) >= 12 && !YAZI.includes(Number(m[1]))) kacak.push(`${yol} fontSize: ${m[1]}`);
    for (const m of s.matchAll(/\bborderRadius: (\d+(?:\.\d+)?)(?=[,} ])/g)) if (!KOSE.includes(Number(m[1]))) kacak.push(`${yol} borderRadius: ${m[1]}`);
  }
  expect(kacak).toEqual([]);
});

test('küçük yazıda harf arası daraltılmaz, süs geçişi düğmede olmaz', () => {
  for (const yol of STILLER) {
    const s = readFileSync(yol, 'utf8');
    for (const kural of s.split('}')) {
      if (!/letter-spacing: -/.test(kural)) continue;
      const boy = Math.max(0, ...[...kural.matchAll(/font(?:-size)?: [^;]*?(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1])));
      expect(`${yol} ${boy}`).toBe(`${yol} ${Math.max(boy, 38)}`);
    }
  }
  // Yapılmış olanın zemini düzdür: ışık ve renk geçişi yalnızca baş öğede (halka, kitap, vücut, konuşma) olur
  expect(readFileSync('araclar/dugme.mjs', 'utf8')).toMatch(/\$\{is\(YANAN\)\} \{ background: var\(--g-dolgu\);/);
  expect(readFileSync('src/components/ui.tsx', 'utf8')).toMatch(/export const LIT: ViewStyle = \{ backgroundColor: color\.dolgu \};/);
});
