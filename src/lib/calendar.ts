/**
 * Takvim: her şey tarihten hesaplanır, elle yazılmış gün yoktur.
 * Hafta pazartesi başlar. Bir hafta, pazartesisi hangi yıldaysa o yılın halkasıdır.
 * Günler UTC gece yarısı olarak tutulur, böylece yaz saati kaymaz.
 */
export type ISODate = string; // YYYY-MM-DD
export type Day = number; // UTC ms

export const DAY = 86_400_000;
export const WEEK = 7 * DAY;

export const DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const DAYS_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export const toDay = (iso: ISODate): Day => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
export const toISO = (day: Day): ISODate => new Date(day).toISOString().slice(0, 10);

/** Telefonun yerel tarihine göre bugün */
export const localToday = (now = new Date()): Day => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

/** Günün yerel saatle Date karşılığı (bildirim ve widget için) */
export const atLocalTime = (day: Day, hhmm = '00:00'): Date => {
  const u = new Date(day);
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), h, m);
};

export const weekday = (day: Day) => (new Date(day).getUTCDay() + 6) % 7; // 0 = pazartesi
export const mondayOf = (day: Day): Day => day - weekday(day) * DAY;
export const yearOf = (day: Day) => new Date(day).getUTCFullYear();
export const monthOf = (day: Day) => new Date(day).getUTCMonth();
export const dateOf = (day: Day) => new Date(day).getUTCDate();

/** Yılın halkaları: pazartesisi o yıla düşen haftalar. Çoğu yıl 52, bazen 53. */
export const weeksOfYear = (year: number): Day[] => {
  const first = Date.UTC(year, 0, 1);
  let monday = first + ((7 - weekday(first)) % 7) * DAY;
  const out: Day[] = [];
  while (yearOf(monday) === year) {
    out.push(monday);
    monday += WEEK;
  }
  return out;
};

/** Günün ait olduğu zincir yılı. 1-3 Ocak 2027, 2026 zincirine aittir. */
export const chainYear = (day: Day) => yearOf(mondayOf(day));

export const formatDay = (day: Day) => `${dateOf(day)} ${MONTHS[monthOf(day)]}`;
/** "11 Nisan’da" */
export const formatDayIn = (day: Day) => `${formatDay(day)}’${['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'][monthOf(day)]}`;
export const formatDayLong = (day: Day) => `${formatDay(day)} ${DAYS_LONG[weekday(day)]}`;
export const formatRange = (from: Day, to: Day) =>
  monthOf(from) === monthOf(to) && yearOf(from) === yearOf(to)
    ? `${dateOf(from)} – ${formatDay(to)}`
    : `${formatDay(from)} – ${formatDay(to)}`;
export const formatWeek = (monday: Day) => formatRange(monday, monday + 6 * DAY);
export const formatRangeShort = (from: Day, to: Day) =>
  monthOf(from) === monthOf(to) && yearOf(from) === yearOf(to)
    ? `${dateOf(from)} – ${formatDay(to)}`
    : `${dateOf(from)} ${MONTHS[monthOf(from)].slice(0, 3)} – ${dateOf(to)} ${MONTHS[monthOf(to)].slice(0, 3)}`;
