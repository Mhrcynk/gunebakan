/** Giriş yapmadan zincire bağlanma: yan uygulamanın ucu (ortak/yerel.js), aradaki kutu (sisterBox.web.ts) ve Günebakan'ın işlemesi */
import { dilIle } from '../../../ortak/dil';
import { bagKarari, kendiZinciri, ozetGuncel, yeniKimlik, yerel } from '../../../ortak/yerel';
import { yeniZincir } from '../../../ortak/bag';
import { emptyState, reduce, type AppState } from '@/state/model';
import { toDay } from '../calendar';
import { askBox, dropNotes, keepNotes, lastNotes, watchBox } from '../sisterBox.web';
import { freshId, settled, SISTERS } from '../sisters';

const today = toDay('2027-01-07');
const kayit = new Map<string, string>();
const eski = Object.fromEntries(['localStorage', 'window', 'document'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
afterEach(() => Object.entries(eski).forEach(([k, d]) => (d ? Object.defineProperty(globalThis, k, d) : delete (globalThis as Record<string, unknown>)[k])));
beforeEach(() => {
  kayit.clear();
  const sahte = {
    localStorage: { getItem: (k: string) => kayit.get(k) ?? null, setItem: (k: string, v: string) => void kayit.set(k, v), removeItem: (k: string) => void kayit.delete(k) },
    window: { addEventListener() {}, removeEventListener() {} },
    document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
  };
  for (const [k, value] of Object.entries(sahte)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
});
const koy = (s: AppState) => kayit.set('zincir/v1', JSON.stringify(s));
const kitapli = () => reduce({ ...emptyState(today), entered: true }, { type: 'add', id: 'k', draft: { name: 'Kitap oku', time: '20:00', why: '', title: '', goal: 4, weeks: null, start: today }, today });
/** Günebakan öne gelince olan */
const don = (s: AppState): AppState => {
  let son = s;
  watchBox((_notes, work) => (son = work.reduce(reduce, son)))();
  koy(son);
  return son;
};

test('Günebakan bu cihazda girişsiz kullanılıyorsa kapı açılır, hesapla kullanılıyorsa açılmaz', () => {
  expect(yerel('kitap')).toBeNull();
  koy(emptyState(today));
  expect(yerel('kitap')).toBeNull();
  koy(kitapli());
  expect(yerel('kitap')).not.toBeNull();
  kayit.set('zincir/v1/bulut', JSON.stringify({ uid: 'u', base: null }));
  expect(yerel('kitap')).toBeNull();
});
test('işaret kutuya yazılır, zincire Günebakan işler ve kutu boşalır', async () => {
  let s = kitapli();
  koy(s);
  const B = yerel('kitap')!;
  await B.isaretle(null, 'k', { '2027-01-07': 1 });
  await B.ozetYaz(null, { zincir: 'k', haftalar: { '2027-01-04': '12 sayfa' }, z: 5 });
  await B.satirYaz(null, 'k', '2027-01-07', 'Yarın 3. bölüm');
  // Günebakan'ın kaydına dokunulmadı, ama yan uygulama işaretini orada görür
  expect(JSON.parse(kayit.get('zincir/v1')!).chains[0].days).toEqual({});
  expect((await B.oku()).zincirler[0].days).toEqual({ '2027-01-07': 1 });
  s = don(s);
  expect(s.chains[0].days).toEqual({ '2027-01-07': 1 });
  expect(s.chains[0].next).toEqual({ '2027-01-07': 'Yarın 3. bölüm' });
  expect(JSON.parse(kayit.get('yan/v1')!)).toEqual({ kitap: { zincir: 'k', haftalar: { '2027-01-04': '12 sayfa' }, z: 5 } });
  // Geri alınan işaret de gider, ikinci bakış bir şey değiştirmez
  await B.isaretle(null, 'k', { '2027-01-07': 0 });
  s = don(s);
  expect(s.chains[0].days).toEqual({});
  expect(don(s)).toEqual(s);
});
test('yan uygulamada açılan zincir Günebakan’a bir kez eklenir', async () => {
  let s = kitapli();
  koy(s);
  const B = yerel('ingilizce')!;
  const yeni = yeniZincir({ uygulama: 'ingilizce', ad: 'İngilizce', birakma: false, hafta: 5, saat: '20:00', bas: '2027-01-07' });
  await B.zincirAc(null, yeni);
  await B.baslat(null, yeni.id, '2027-01-05');
  await B.isaretle(null, yeni.id, { '2027-01-05': 1 });
  expect((await B.oku()).zincirler[1]).toMatchObject({ id: 'yan-ingilizce', start: '2027-01-05', days: { '2027-01-05': 1 } });
  s = don(s);
  expect(s.chains).toHaveLength(2);
  expect(s.chains[1]).toEqual({ ...yeni, start: '2027-01-05', days: { '2027-01-05': 1 } });
  await B.zincirAc(null, yeni);
  expect(don(s).chains).toHaveLength(2);
});
test('kimse kendiliğinden bağlanmaz, var olan bağ bozulmaz', () => {
  const zincirler = [{ id: 'a', name: 'Kitap oku', archived: false }];
  const sor = { uygulama: 'kitap', zincirler, ozet: null, secildi: false };
  // Adı benzeyen zincir artık kendiliğinden seçilmez
  expect(bagKarari(sor)).toBeNull();
  // Uygulamanın kendi açtığı zincir duruyorsa bağ yeniden kurulur, biten zincire kurulmaz
  expect(bagKarari({ ...sor, zincirler: [{ id: 'yan-kitap' }] })?.zincir).toEqual({ id: 'yan-kitap' });
  expect(bagKarari({ ...sor, zincirler: [{ id: 'yan-kitap', archived: true }] })).toBeNull();
  // Seçilmiş ya da kaldırılmış bağa dokunulmaz
  expect(bagKarari({ ...sor, zincirler: [{ id: 'yan-kitap' }], secildi: true, z: 5 })).toBeNull();
});
test('Uygulamalar’daki anahtar, yan uygulamadaki seçimden yeniyse uygulanır', () => {
  const zincirler = [{ id: 'a', name: 'Kitap oku' }];
  const sor = (zincir: string, z: number) => bagKarari({ uygulama: 'kitap', zincirler, ozet: { istek: { zincir, z: 10 } }, z, secildi: true });
  expect(sor('a', 5)).toEqual({ zincir: zincirler[0], z: 10 });
  expect(sor('', 5)).toEqual({ zincir: null, z: 10 });
  expect(sor('a', 10)).toBeNull();
  // Zincir daha gelmediyse beklenir
  expect(sor('b', 5)).toBeNull();
  // Uygulamalar ekranı da aynı kurala bakar
  expect(settled({ kitap: { zincir: 'x', z: 5, istek: { zincir: 'a', z: 10 } } }).kitap?.zincir).toBe('a');
  expect(settled({ kitap: { zincir: 'x', z: 12, istek: { zincir: 'a', z: 10 } } }).kitap?.zincir).toBe('x');
  expect(settled({ kitap: { zincir: 'x' } }).kitap?.zincir).toBe('x');
});
test('anahtarın isteği kutuda durur, yan uygulama okur', async () => {
  koy(kitapli());
  askBox('kitap', 'k', 7);
  expect((await yerel('kitap')!.oku()).ozet).toEqual({ zincir: '', haftalar: {}, z: 0, istek: { zincir: 'k', z: 7 } });
});
test('istek özetin değiştiği anlamına gelmez, yoksa her açılışta yeniden yazılır', () => {
  const ayni = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  expect(ozetGuncel({ zincir: 'a', z: 1 }, { zincir: 'a', z: 1, istek: { zincir: 'a', z: 1 } }, ayni)).toBe(true);
  expect(ozetGuncel({ zincir: 'a', z: 1 }, null, ayni)).toBe(false);
});
test('eski zincir duruyorsa yenisi onun üstüne yazılmaz', () => {
  expect(yeniKimlik('kitap', [])).toBe('yan-kitap');
  expect(yeniKimlik('kitap', [{ id: 'yan-kitap' }])).toMatch(/^yan-kitap-./);
  expect(freshId(SISTERS[2], [])).toBe('yan-kitap');
  expect(freshId(SISTERS[2], [{ id: 'yan-kitap' }])).toMatch(/^yan-kitap-./);
  expect(kendiZinciri('kitap', { id: 'yan-kitap-x1', days: {} })).toBe(true);
  expect(kendiZinciri('kitap', { id: 'yan-kitap', days: { '2027-01-05': 1 } })).toBe(false);
  expect(kendiZinciri('kitap', { id: 'k', days: {} })).toBe(false);
});
test('Günebakan’dan açılan zincir, yan uygulamanın açacağıyla aynıdır', () => {
  for (const s of SISTERS) {
    const oradan = (d: string) => dilIle(d, () => reduce(emptyState(today), { type: 'add', id: freshId(s, []), draft: { ...s.chain, why: '', title: '', weeks: null, start: today }, today }).chains[0]);
    const kod = (jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string }).readFileSync(`public/${s.path}uygulama.js`, 'utf8');
    const [, tr, en, birakma, hafta, saat] = new RegExp(`yeniZincir\\(\\{ uygulama: '${s.id}', ad: iki\\('([^']+)', '([^']+)'\\), birakma: (\\w+), hafta: (\\d), saat: '([\\d:]+)'`).exec(kod)!;
    for (const [d, ad] of [['tr', tr], ['en', en]]) expect(oradan(d)).toEqual(yeniZincir({ uygulama: s.id, ad, birakma: birakma === 'true', hafta: Number(hafta), saat, bas: '2027-01-07' }));
  }
});
test('hesaptan gelen bağ hatırlanır: bağlı zincir açılışta kendi renginde gelir, başka hesaba görünmez', () => {
  keepNotes('u1', { spor: { zincir: 'a' } });
  expect(lastNotes('u1')).toEqual({ spor: { zincir: 'a' } });
  expect([lastNotes('u2'), lastNotes(null)]).toEqual([{}, {}]);
  dropNotes();
  expect(lastNotes('u1')).toEqual({});
});
