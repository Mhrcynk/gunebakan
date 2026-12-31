import { emptyState, reduce, restore, AppState, Draft } from '@/state/model';
import { toDay } from '../calendar';

const today = toDay('2027-03-18');
const draft: Draft = { name: ' 10 sayfa kitap ', time: '08:40', why: 'x', title: 'Okuma yılı', goal: 4, weeks: null };
const one = (over: Partial<Draft> = {}): AppState => reduce(emptyState(today), { type: 'add', id: 'a', draft: { ...draft, ...over }, today });

test('yeni zincir', () => {
  expect(one().chains[0]).toMatchObject({ name: '10 sayfa kitap', start: '2027-03-18', titles: { '2027': 'Okuma yılı' } });
  // Yılın adı bir kez sorulur: yeni zincir onu kendiliğinden alır, bir yerden değişince hepsinde değişir
  const two = reduce(one(), { type: 'add', id: 'b', draft: { ...draft, title: '' }, today });
  expect(two.chains[1].titles).toEqual({ '2027': 'Okuma yılı' });
  expect(reduce(two, { type: 'yearName', year: 2027, title: ' Yavaş ' }).chains.map((c) => c.titles['2027'])).toEqual(['Yavaş', 'Yavaş']);
  expect(reduce(two, { type: 'yearName', year: 2027, title: ' ' }).chains.map((c) => c.titles)).toEqual([{}, {}]);
  expect(one({ weeks: 4 }).chains[0]).toMatchObject({ start: '2027-03-22', weeks: 4, titles: {} });
});
test('işaret, not ve geri alma', () => {
  let s = reduce(one(), { type: 'mark', id: 'a', day: '2027-03-18', mark: 1 });
  s = reduce(s, { type: 'line', id: 'a', week: '2027-03-15', text: ' iyi geldi ' });
  expect(s.chains[0].days).toEqual({ '2027-03-18': 1 });
  expect(s.chains[0].lines).toEqual({ '2027-03-15': 'iyi geldi' });
  expect(reduce(s, { type: 'mark', id: 'a', day: '2027-03-18', mark: null }).chains[0].days).toEqual({});
});
test('widget işareti var olanı ezmez, silinen zinciri yok sayar', () => {
  const s = reduce(one(), { type: 'mark', id: 'a', day: '2027-03-18', mark: 1 });
  const m = reduce(s, { type: 'merge', marks: [{ id: 'a', day: '2027-03-18' }, { id: 'a', day: '2027-03-17' }, { id: 'yok', day: '2027-03-17' }] });
  expect(m.chains[0].days).toEqual({ '2027-03-18': 1, '2027-03-17': 1 });
});
test('yeni yıl: seçilmeyen arşivlenir, süreli zincire dokunulmaz', () => {
  let s = one();
  s = reduce(s, { type: 'add', id: 'b', draft, today });
  s = reduce(s, { type: 'add', id: 'c', draft: { ...draft, weeks: 4 }, today });
  const n = reduce(s, { type: 'newYear', year: 2028, keep: ['a'], title: 'Derinleşme yılı' });
  expect(n.chains.map((c) => c.archived)).toEqual([false, true, false]);
  expect(n.chains[0].titles).toEqual({ '2027': 'Okuma yılı', '2028': 'Derinleşme yılı' });
  expect(n.seen.year).toBe(2028);
});
test('kayıt geri yüklenir, bozuk kayıt uygulamayı kilitlemez', () => {
  const s = one();
  expect(restore(JSON.stringify(s), today)).toEqual(s);
  expect(restore('{bozuk', today)).toEqual(emptyState(today));
  expect(restore(null, today).chains).toEqual([]);
});

test('başlangıç günü seçilebilir: geçmiş, hafta ortası, gelecek', () => {
  expect(one({ start: toDay('2027-01-04') }).chains[0]).toMatchObject({ start: '2027-01-04' });
  expect(one({ weeks: 4, start: toDay('2027-03-18') }).chains[0]).toMatchObject({ start: '2027-03-18', weeks: 4 });
  expect(one({ start: toDay('2028-01-03') }).chains[0]).toMatchObject({ start: '2028-01-03', titles: { '2028': 'Okuma yılı' } });
});

test('eski kayıttaki küçük hali gün sayılır, kalkan alanlar temizlenir', () => {
  const s = one();
  const old = { ...s, chains: [{ ...s.chains[0], tiny: '1 sayfa', cue: 'Kahveden sonra', days: { '2027-03-18': 2, '2027-03-17': 1 } }] };
  const c = restore(JSON.stringify(old), today).chains[0];
  expect(c.days).toEqual({ '2027-03-18': 1, '2027-03-17': 1 });
  expect(Object.keys(c)).not.toEqual(expect.arrayContaining(['tiny']));
  expect(Object.keys(c)).not.toEqual(expect.arrayContaining(['cue']));
});
test('bırakma zinciri türünü korur, düzenlemede değişebilir', () => {
  const s = one({ name: 'Sigara', quit: true, goal: 7 });
  expect(restore(JSON.stringify(s), today).chains[0].quit).toBe(true);
  expect(restore(JSON.stringify(reduce(s, { type: 'update', id: 'a', patch: { quit: false } })), today).chains[0].quit).toBeUndefined();
});
