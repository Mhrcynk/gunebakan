const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const oku = (y: string) => readFileSync(y, 'utf8');

test('Günebakan karşılamada iki sayfada anlatılır', () => {
  const kod = oku('src/components/Slides.tsx');
  const basliklar = [...kod.matchAll(/\{ title: iki\('([^']+)', '([^']+)'\)/g)].flatMap((m) => [m[1], m[2]]);
  expect(basliklar).toHaveLength(4);
  // Başlık noktayla bitmez (TASARIM.md, yazı kuralları)
  expect(basliklar.some((b) => /[.!]$/.test(b))).toBe(false);
  // Davetle ilk kez gelen de aynı tanıtımı görür
  for (const y of ['src/components/Welcome.tsx', 'src/app/join.tsx']) expect(oku(y)).toContain('<Slides');
});
