/** Zor anda geri gelen söz her yerde kullanıcının kendi yazdığıdır (ownWord.ts) */
import { atLocalTime, DAY, formatWeek, toDay, toISO } from '../calendar';
import { BLANK, Chain } from '../chains';
import { ownWord } from '../ownWord';
import { planReminders } from '../reminders';

const T = toDay('2027-03-18'); // perşembe
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'a', name: 'Yürüyüş', start: '2027-01-04', goal: 4, time: '20:00', ...o });
const run = (from: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [toISO(toDay(from) + i * DAY), 1 as const]));

test('önce en yeni haftanın cümlesi, yoksa başlarken yazılan neden, o da yoksa hiçbir şey', () => {
  const c = chain({ why: 'Kafam açılsın', lines: { '2027-03-01': 'Eski cümle', '2027-03-08': 'Yeni cümle' } });
  expect(ownWord(c, T)).toEqual({ text: 'Yeni cümle', from: `${formatWeek(toDay('2027-03-08'))} haftasında yazmıştın` });
  expect(ownWord({ ...c, lines: {} }, T)).toEqual({ text: 'Kafam açılsın', from: 'Başlarken yazmıştın' });
  expect(ownWord(chain({ why: '  ' }), T)).toBeNull();
});
test('bu haftanın cümlesi geri gösterilmez', () => {
  expect(ownWord(chain({ lines: { '2027-03-15': 'Bu hafta' } }), T)).toBeNull();
  expect(ownWord(chain({ why: 'Neden', lines: { '2027-03-15': 'Bu hafta' } }), T)?.text).toBe('Neden');
});
test('hatırlatma yalnızca zor günde kendi sözüyle gelir', () => {
  const body = (c: Chain, day: string) => planReminders([c], atLocalTime(T, '08:00'), T).find((r) => r.day === day)?.body;
  const c = chain({ why: 'Kafam açılsın', days: run('2027-03-12', 4) });
  // Cumartesi: kalan üç gün artık sığmaz
  expect(body(c, '2027-03-20')).toBe('Yürüyüş. Bugün de sayılır. “Kafam açılsın”');
  expect(body({ ...c, why: '' }, '2027-03-20')).toBe('Yürüyüş. Halka yarım kalsa da bugün sayılır.');
  // Pazartesi yeni halka açılır, zor an değildir
  expect(body({ ...c, days: { ...c.days, ...run('2027-03-15', 4) } }, '2027-03-22')).not.toContain('Kafam');
  // Ara veren zincire haftada bir kez
  expect(body(chain({ why: 'Kafam açılsın', days: run('2027-02-01', 4) }), '2027-03-22')).toBe('Yürüyüş. “Kafam açılsın”');
  // Kendine bıraktığın satır hep öndedir
  expect(body({ ...c, next: { '2027-03-18': 'Ayakkabıyı kapıya koy' }, days: { ...c.days, '2027-03-18': 1 } }, '2027-03-19')).toBe('Yürüyüş: Ayakkabıyı kapıya koy');
});
