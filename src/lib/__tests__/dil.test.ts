/** Uygulama "ben" ya da "biz" diye konuşmaz: ne olacağını söyler */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readdirSync: (p: string, o: object) => string[]; readFileSync: (p: string, e: string) => string };
const files = ['src/app', 'src/components', 'src/lib'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).map((f) => `${d}/${f}`));

test('metinlerde "gösteririm, sorarız" gibi birinci kişi yok', () => {
  const bad = /(gösteririm|göstereyim|sorarız|söyleriz|açalım|görebilmem|hatırlatırım|hatırlatırız)/i;
  expect([...files, 'public/gecer/uygulama.js', 'public/kitap/uygulama.js', 'public/spor/uygulama.js', 'public/ingilizce/uygulama.js'].filter((f) => bad.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
});
test('zinciri bitirmek ve silmek önce sorulur', () => {
  const src = fs.readFileSync('src/app/edit/[id].tsx', 'utf8');
  expect(src).toContain("onPress={() => setAsking('finish')}");
  expect(src).toContain("onPress={() => setAsking('remove')}");
});
