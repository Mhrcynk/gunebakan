declare const require: (name: string) => unknown;
const { readFileSync, readdirSync, statSync } = require('fs') as { readFileSync: (p: string, e: string) => string; readdirSync: (p: string) => string[]; statSync: (p: string) => { isDirectory: () => boolean } };

/**
 * Hiç bozulmaması gereken taban (TASARIM.md, "Taban"): odak her zaman görünür, hareket azaltılabilir,
 * sayfa yana kaymaz, süs çizimi ekran okuyucuya okunmaz, en ve boy oynatılmaz.
 */
const YAN = ['gecer', 'ingilizce', 'kitap', 'spor'];
const altinda = (yer: string): string[] => readdirSync(yer).flatMap((ad) => {
  const yol = `${yer}/${ad}`;
  return statSync(yol).isDirectory() ? (ad === '__tests__' ? [] : altinda(yol)) : /\.tsx$/.test(ad) ? [yol] : [];
});

test('odak görünür: klavyeyle gelinen her yerde halka ya da çizgi değişir', () => {
  for (const a of YAN) {
    const s = readFileSync(`public/${a}/stil.css`, 'utf8');
    expect(s).toMatch(/:focus-visible \{ outline: 3px solid/);
    // Çerçevesi kaldırılan alanın yerine bir şey konur
    for (const m of s.matchAll(/([^{}]+)\{([^}]*outline: none[^}]*)\}/g)) {
      const kendi = /box-shadow|border-bottom-color/.test(m[2]);
      const kapsayan = /#ekran|\.sayfa|\[data-kas\]|\.araKutu/.test(m[1]);
      expect(`${a} ${m[1].trim()} ${kendi || kapsayan}`).toBe(`${a} ${m[1].trim()} true`);
    }
  }
  const ana = readFileSync('public/index.html', 'utf8');
  expect(ana).toMatch(/input:focus-visible \{ border-bottom-color: var\(--g-bas\) !important; \}/);
  expect(ana).toMatch(/textarea:focus-visible \{ box-shadow: inset 0 0 0 2px var\(--g-own\); \}/);
  expect(readFileSync('araclar/dugme.mjs', 'utf8')).toMatch(/input\.alan:focus \{ box-shadow: inset 0 -2px 0 var\(--g-bas\); \}/);
  for (const y of ['giris', 'davet', 'gizlilik']) expect(readFileSync(`public/${y}/index.html`, 'utf8')).toContain(':focus-visible');
});

test('hareket azaltılabilir, en ve boy oynatılmaz, sayfa yana kaymaz', () => {
  for (const a of YAN) {
    const s = readFileSync(`public/${a}/stil.css`, 'utf8');
    expect(s).toMatch(/prefers-reduced-motion: reduce\) \{[^}]*\} \* \{ animation: none !important; transition: none !important; \}/);
    expect(s).not.toMatch(/transition(-property)?: *all\b/);
    expect(s).not.toMatch(/transition: [^;]*\b(width|height|top|left|margin|padding)\b/);
    expect(s).toMatch(/html \{[^}]*overflow-x: clip/);
    expect(s).toMatch(/body \{[^}]*overflow-x: clip/);
    expect(s).not.toContain('overflow-x: hidden');
    expect(s).not.toMatch(/(?<![\w-])(min-)?height: 100vh/);
  }
});

test('kapalı düğme yalnızca soluklukla anlatılmaz, süs çizimi ekran okuyucuya okunmaz', () => {
  expect(readFileSync('araclar/dugme.mjs', 'utf8')).toContain('button:disabled { cursor: not-allowed; }');
  const adsiz = altinda('src').flatMap((yol) => [...readFileSync(yol, 'utf8').matchAll(/<Svg(Xml)? (?!aria-hidden)/g)].map(() => yol));
  expect(adsiz).toEqual([]);
});
