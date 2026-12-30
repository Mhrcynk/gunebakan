const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const oku = (y: string) => readFileSync(y, 'utf8');

test('Günebakan karşılamada altı sloganla anlatılır', () => {
  const kod = oku('src/components/Slides.tsx');
  const basliklar = [...kod.matchAll(/\{ title: '([^']+)'/g)].map((m) => m[1]);
  expect(basliklar).toHaveLength(6);
  expect(basliklar.every((b) => b.endsWith('.'))).toBe(true);
  // Davetle ilk kez gelen de aynı tanıtımı görür
  for (const y of ['src/components/Welcome.tsx', 'src/app/join.tsx']) expect(oku(y)).toContain('<Slides');
});
test('yan uygulamaların karşılamasında üç iş yazar', () => {
  for (const a of ['gecer', 'ingilizce', 'kitap']) {
    const satirlar = /Dock\.vaatler\(\[(.*?)\]\)/.exec(oku(`public/${a}/uygulama.js`))?.[1].match(/\['/g);
    expect([a, satirlar?.length]).toEqual([a, 3]);
  }
});
