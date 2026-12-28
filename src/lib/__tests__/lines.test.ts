import { emptyState, reduce, restore } from '@/state/model';
import { toDay } from '../calendar';
import { Chain, closesOn, lineFor, pagesOf } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { planReminders } from '../reminders';
import { widgetTimeline } from '../widgetData';

const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '20:00', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...over,
});
const mark = (...d: string[]) => Object.fromEntries(d.map((x) => [x, 1 as const]));
const next = { '2027-03-16': '84. sayfada kaldın' };

describe('yarına bir satır', () => {
  const c = chain({ days: mark('2027-03-16'), next });
  test('yazıldığı gün değil, ertesi gün çıkar', () => {
    expect(lineFor(c, toDay('2027-03-16'))).toBe('');
    expect(lineFor(c, toDay('2027-03-17'))).toBe('84. sayfada kaldın');
  });
  test('gün boş geçerse bekler, yapılınca kaybolur, geri alınca döner', () => {
    expect(lineFor(c, toDay('2027-03-20'))).toBe('84. sayfada kaldın');
    const done = { ...c, days: mark('2027-03-16', '2027-03-18') };
    expect(lineFor(done, toDay('2027-03-18'))).toBe('');
    expect(lineFor(done, toDay('2027-03-19'))).toBe('');
    expect(lineFor(done, toDay('2027-03-17'))).toBe('84. sayfada kaldın');
  });
  test('tek satır durur, boş yazınca silinir', () => {
    const s = { ...emptyState(toDay('2027-03-17')), chains: [c] };
    const t = reduce(s, { type: 'next', id: 'a', day: '2027-03-17', text: ' 96 ' });
    expect(t.chains[0].next).toEqual({ '2027-03-17': '96' });
    expect(reduce(t, { type: 'next', id: 'a', day: '2027-03-17', text: ' ' }).chains[0].next).toEqual({});
  });
  test('hatırlatmada ve widgetta da yazar', () => {
    const now = new Date(2027, 2, 17, 9, 0);
    const r = planReminders([c], now, toDay('2027-03-17'));
    expect(r[0].body).toBe('10 sayfa kitap: 84. sayfada kaldın');
    const w = widgetTimeline([c], toDay('2027-03-16'));
    expect([w[0].props.rings[0].line, w[1].props.rings[0].line]).toEqual(['', '84. sayfada kaldın']);
  });
});

describe('haftanın cümlesi', () => {
  test('yalnızca halkayı kapatan günde sorulur', () => {
    const c = chain({ days: mark('2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18') });
    expect(closesOn(c, toDay('2027-03-17'))).toBe(false);
    expect(closesOn(c, toDay('2027-03-18'))).toBe(true);
    expect(closesOn({ ...c, days: { ...c.days, '2027-03-19': 1 } }, toDay('2027-03-19'))).toBe(false);
    expect(closesOn({ ...c, days: { ...c.days, '2027-03-19': 1 } }, toDay('2027-03-18'))).toBe(true);
  });
  test('defter: en yeni hafta üstte, eski günlük satırlar da durur, başka yıl karışmaz', () => {
    const c = chain({ lines: { '2027-03-08': 'iki', '2027-03-15': 'üç', '2026-03-09': 'eski yıl' }, notes: { '2027-03-10': 'Otobüste okudum', '2027-01-06': 'ilk' } });
    expect(pagesOf(c, 2027)).toEqual([
      { week: toDay('2027-03-15'), line: 'üç', old: [] },
      { week: toDay('2027-03-08'), line: 'iki', old: ['Çar: Otobüste okudum'] },
      { week: toDay('2027-01-04'), line: '', old: ['Çar: ilk'] },
    ]);
  });
});

test('eski kayıt açılır, yeni alanlar buluta gidip gelir', () => {
  const today = toDay('2027-03-18');
  const { next: _n, lines: _l, ...old } = chain({ notes: { '2027-03-10': 'x' } });
  const s = restore(JSON.stringify({ ...emptyState(today), chains: [old] }), today);
  expect(s.chains[0]).toMatchObject({ next: {}, lines: {}, notes: { '2027-03-10': 'x' } });
  const full = { ...emptyState(today), entered: true, chains: [chain({ next, lines: { '2027-03-08': 'iki' } })] };
  expect(fromTree(toTree(full), full, today).chains[0]).toMatchObject({ next, lines: { '2027-03-08': 'iki' } });
});
