import { restore } from '@/state/model';
import { toDay } from '../calendar';
import { shortName } from '../measure';

const bugun = toDay('2027-03-10');
const kayit = (chains: unknown[]) => restore(JSON.stringify({ version: 1, entered: true, chains }), bugun).chains;

test('eksik alanlı zincir uygulamayı durdurmaz, işaretleri korunur', () => {
  const [c] = kayit([{ id: 'a', name: 'Eksik', days: { '2027-03-02': 1, bozuk: 1 } }]);
  expect(c).toMatchObject({ id: 'a', name: 'Eksik', start: '2027-03-02', goal: 4, time: '20:00', weeks: null });
  expect(Object.keys(c.days)).toEqual(['2027-03-02']);
});

test('tanınmayan parça atlanır, sağlam zincir değişmez', () => {
  const saglam = { id: 'k', name: 'Kitap', time: '08:00', why: '', titles: {}, goal: 5, start: '2027-01-04', weeks: null, days: { '2027-01-05': 1 }, notes: {}, next: {}, lines: {}, archived: false };
  expect(kayit([null, { name: 'Kimliksiz' }, saglam])).toEqual([saglam]);
});

test('kısa ad anlamını yitirmez', () => {
  expect(shortName('Şekersiz ay')).toBe('Şekersiz ay');
  expect(shortName('20 dakika ispanyolca')).toBe('İspanyolca');
});
