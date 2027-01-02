/** Geride eski biçimde düğme kalmasın: yan uygulamalarda dokunulan her sınıfın biçimi araclar/dugme.mjs'ten ya da aşağıdaki listeden gelir */
const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const APPS = ['gecer', 'kitap', 'ingilizce', 'spor'];
const read = (f: string) => readFileSync(f, 'utf8');
const css = read('public/ortak/dugme.css');
const styled = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
/** Bilerek çerçevesiz ya da içerik olanlar. Yenisi eklenmeden önce Günebakan'daki eşine bakılır */
const PLAIN = ['yuvarlak', 'yazi', 'calYazi', 'gizlilik', 'kaynak', 'ayarSatir', 'ayarGeri', 'kart', 'kartAd', 'acikKitap', 'vucutD', 'sirt', 'balon', 'ornek', 'kalipK', 'perde', 'setD', 'setT', 'hkS', 'gc', 'tutamac', 'gunD'];
/** Durum sözcükleri: biçimi birlikte geldikleri sınıf verir */
const STATE = ['sec', 'renk', 'yeni', 'belir', 'a', 'b', 'kapali', 'acik', 'calan', 'one', 'bos', 'dolu', 'kucuk', 'sonuc', 'yeniMi', 'basSeviye', 's', 'genis', 'buyuk', 'bitti'];

const touched = (app: string) => {
  const s = read(`public/${app}/uygulama.js`);
  return [...s.matchAll(/el\('(button|a)',\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)/g)].flatMap(([, , at]) => {
    const c = at.match(/class: *(`[^`]*`|'[^']*'|[^,]*\? *'[^']*' *: *'[^']*')/)?.[1] ?? '';
    // Şablonun içindeki seçeneklerden yalnızca sınıf adları alınır
    return [...c.replace(/\$\{[^}]*\}/g, (x) => [...x.matchAll(/'([^']*)'/g)].map((m) => m[1]).join(' ')).replace(/[^\s'`]*\?/g, ' ').matchAll(/[a-zA-Z][\w-]*/g)].map((m) => m[0]);
  });
};

test.each(APPS)('%s: dokunulan her parçanın biçimi belli', (app) => {
  const found = [...new Set(touched(app))];
  expect(found.length).toBeGreaterThan(5);
  expect(found.filter((c) => !styled.has(c) && !PLAIN.includes(c) && !STATE.includes(c))).toEqual([]);
});
test.each(APPS)('%s: ortak biçimin üstüne yazan eski kenar, zemin ya da köşe yok', (app) => {
  const shared = ['dugme', 'kucuk', 'kose', 'cip', 'sira', 'tas', 'serit', 'kare', 'durum', 'alan', 'alinti', 'kutucuk', 'im', 'cal'];
  const bad = [...read(`public/${app}/stil.css`).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel, body]) =>
    sel.split(',').some((s) => new RegExp(`^\\s*\\.(${shared.join('|')})(:[\\w-]+)?\\s*$`).test(s)) && /(^|[;\s])(background(-color)?|border-radius|box-shadow|border):(?!\s*0)/.test(body));
  expect(bad.map(([, sel, body]) => `${sel.trim()} {${body.trim()}}`)).toEqual([]);
});
test('Günebakan: satırlar kutunun içinde', () => {
  const { readdirSync, statSync } = jest.requireActual('fs') as { readdirSync: (d: string) => string[]; statSync: (f: string) => { isDirectory(): boolean } };
  const files = (d: string): string[] => readdirSync(d).flatMap((n) => (n === '__tests__' ? [] : statSync(`${d}/${n}`).isDirectory() ? files(`${d}/${n}`) : [`${d}/${n}`]));
  const open = [...files('src/app'), ...files('src/components')].filter((f) => /<(Row|PersonRow|LeaveRow)\b/.test(read(f)) && !/<Box rows/.test(read(f)) && !/components\/(Row|Person|LeaveRow)\.tsx$/.test(f));
  expect(open).toEqual([]);
});
test('yan uygulamada iç ekrandan dönünce halkanın göğü üst satırı örtmez', () => {
  expect(css).toMatch(/#ekran:has\(\.gok\) > :not\(:has\(> \.gok\)\) \{ position: relative; z-index: 1; \}/);
  expect(css).toMatch(/#ekran > :has\(> \.gok\) \{ position: relative; z-index: 0; \}/);
});
