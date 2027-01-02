/** Başlık, geri oku ve üst boşluk yalnızca Head.tsx'ten gelir. Ekran kendi ölçüsünü yazarsa hizalar yeniden dağılır */
const { readdirSync, readFileSync, statSync } = jest.requireActual('fs') as { readdirSync: (d: string) => string[]; readFileSync: (f: string, e: 'utf8') => string; statSync: (f: string) => { isDirectory(): boolean } };
const files = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(`${d}/${n}`).isDirectory() ? files(`${d}/${n}`) : [`${d}/${n}`]));
const screens = [...files('src/app'), ...files('src/components')].filter((f) => f.endsWith('.tsx') && !f.endsWith('components/Head.tsx')).map((f) => [f, readFileSync(f, 'utf8')] as const);
const found = (what: RegExp, except: string[] = []) => screens.filter(([f, s]) => what.test(s) && !except.some((x) => f.includes(x))).map(([f]) => f);

test('geri oku, satır sonu oku ve üst boşluk ortak parçalardan gelir', () => {
  expect(found(/<IconButton icon="(back|close)" label="(Geri|Kapat|Vazgeç)"/)).toEqual([]);
  expect(found(/name="next"/, ['Fold.tsx'])).toEqual([]);
  expect(found(/insets\.top \+ \d/)).toEqual([]);
});
test('ekran adı ortak başlıkla yazılır; kutlama ekranları ve başında kendi çizimi duranlar ayrıdır', () => {
  expect(found(/kind="display"/, ['closing/', 'aim-ready/', 'urge/', 'sun.tsx', 'ChainPanel.tsx', 'SharedHero.tsx', 'Oops.tsx', 'Brand.tsx'])).toEqual([]);
});
test('yan uygulamaların üst satırı Günebakan ile aynı ölçüdedir', () => {
  ['gecer', 'kitap', 'ingilizce', 'spor'].forEach((a) => {
    const css = readFileSync(`public/${a}/stil.css`, 'utf8');
    ['padding: max(16px, calc(4px + env(safe-area-inset-top))) 24px', '.ust > .yuvarlak:first-child { width: 48px; height: 48px; margin-left: -7px; }', 'min-height: 48px; margin: 0 -14px 0 0;'].forEach((x) => expect([a, x, css.includes(x)]).toEqual([a, x, true]));
  });
});
test('Yaptım ve Yaptın her yerde aynı parçadan gelir ki işaretlenince hiçbir şey kaymasın', () => {
  expect(found(/<DoneButton/).map((f) => f.split('/').pop()).sort()).toEqual(['ChainCard.tsx', 'ChainPanel.tsx']);
  expect(found(/didLabel\(/)).toEqual(['src/components/DoneButton.tsx']);
  // Yarına satır, kalan günün yerinde sorulur ve ekrandayken yapılan zincirin altındakiler silinmez: alttaki satırlar yerinde kalır
  const card = readFileSync('src/components/ChainCard.tsx', 'utf8');
  expect(card).toContain('const says1 = ask ?');
  expect(card).toContain('(!tidy || !done || open)');
  // Yapılmış gün düğme gibi durmaz, aynı yeri tutar
  expect(readFileSync('src/components/DoneButton.tsx', 'utf8')).not.toMatch(/Tamam|look="outline"/);
});
