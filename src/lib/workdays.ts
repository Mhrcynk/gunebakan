/** İş günü zincirinin günleri. Tatil listesi ve hesap ortak/isgunu.js içinde, bildirim göndericisi ve yan uygulamalar da oradan alır */
import { cogul, iki } from '../../ortak/dil';
import { bayram, haftaGunu, isHaftasi, kapali, SON_YIL, tatil } from '../../ortak/isgunu';
import { DAY, Day, formatDay, formatRange, ISODate, mondayOf, toDay, toISO, weekday, yearOf } from './calendar';

/** hafta: hafta sonu */
export type Off = 'hafta' | 'tatil' | 'izin';
/** Gün -> 1 izinli, 0 resmi tatil ama çalışıyor. Hesapta tek kayıttır, bütün iş günü zincirlerine işlenir */
export type Leave = Record<ISODate, 0 | 1>;
export type Works = { start: ISODate; days: Record<ISODate, 1>; /** Pazartesi -> o haftadan beri yalnızca iş günleri (1) ya da haftanın her günü (0) */ is?: Record<ISODate, 0 | 1>; izin?: Leave; /** Arkadaşın tarafında: izinli haftada kalan iş günü */ kisa?: Record<ISODate, number> };

export const LAST_YEAR = SON_YIL;
/** Baştan beri iş günü olan zincirin anahtarı: başlangıç günü değişse de geçerli kalır */
export const ALWAYS: ISODate = '2000-01-03';
export const holidayOf = (day: Day): string | null => tatil(day);
export const worksIn = (c: Works, week: Day): boolean => isHaftasi(c, week);
/** O gün zincirden bir şey istenmiyorsa nedeni */
export const offOf = (c: Works, day: Day): Off | null => kapali(c, day);
/** O hafta istenebilecek gün */
export const roomOf = (c: Works, week: Day): number => haftaGunu(c, week);
/** Bugünden sonra yeniden iş günü olan ilk gün. Bugün iş günüyse bugün */
export const backOn = (c: Works, day: Day): Day => {
  let d = day;
  while (offOf(c, d) && d < day + 370 * DAY) d += DAY;
  return d;
};
/** (from, to] arasında istenen gün. most: bundan fazlası sayılmaz */
export const askedBetween = (c: Works, from: Day, to: Day, most: number): number => {
  let n = 0;
  for (let d = to; d > from && n <= most; d -= DAY) if (!offOf(c, d)) n++;
  return n;
};

/** Hafta sonu ya da resmi tatil: izin gününden düşmez */
export const isFree = (day: Day) => weekday(day) > 4 || !!holidayOf(day);
export type Span = { from: Day; to: Day; /** Kaç iş günü */ n: number };
/** Arka arkaya izinler tek satırdır, araya giren hafta sonu ve tatil bölmez. En yenisi üstte */
export const leavesOf = (leave: Leave): Span[] => {
  const out: Span[] = [];
  for (const d of Object.keys(leave).filter((k) => leave[k]).sort().map(toDay)) {
    const last = out[out.length - 1];
    let next = last ? last.to + DAY : 0;
    while (last && next < d && isFree(next)) next += DAY;
    if (last && next === d) {
      last.to = d;
      last.n++;
    } else out.push({ from: d, to: d, n: 1 });
  }
  return out.reverse();
};
/** İki gün arasındaki iş günleri: izin olarak yalnızca bunlar yazılır */
export const workdaysIn = (from: Day, to: Day, leave: Leave = {}): Day[] => {
  const out: Day[] = [];
  for (let d = from; d <= to; d += DAY) if (weekday(d) < 5 && (!holidayOf(d) || leave[toISO(d)] === 0)) out.push(d);
  return out;
};
/** İzin eklenir. Tatilde çalışacağını söylediği gün de izin olabilir, o zaman yeniden tatildir */
export const addLeave = (leave: Leave, from: Day, to: Day): Leave => {
  const out = { ...leave };
  for (const d of workdaysIn(from, to, leave)) {
    if (holidayOf(d)) delete out[toISO(d)];
    else out[toISO(d)] = 1;
  }
  return out;
};
/** from gününden sonraki izin kalkar. Resmi tatil kaydına dokunulmaz */
export const dropLeave = (leave: Leave, from: Day, to: Day): Leave => Object.fromEntries(Object.entries(leave).filter(([k, v]) => !v || toDay(k) < from || toDay(k) > to)) as Leave;
/** "O gün çalışıyorum" ve geri alması */
export const setWorking = (leave: Leave, day: Day, on: boolean): Leave => {
  const { [toISO(day)]: _old, ...rest } = leave;
  return on && holidayOf(day) ? { ...rest, [toISO(day)]: 0 } : rest;
};
/** Üç günden uzun süren bayram: Ramazan ve Kurban */
export const longHoliday = (day: Day): boolean => bayram(day);
export const holidaysOf = (year: number): (Span & { name: string })[] => {
  const out: (Span & { name: string })[] = [];
  for (let d = Date.UTC(year, 0, 1); yearOf(d) === year; d += DAY) {
    const name = holidayOf(d);
    if (!name) continue;
    const last = out[out.length - 1];
    if (last?.name === name && last.to === d - DAY) {
      last.to = d;
      last.n += weekday(d) < 5 ? 1 : 0;
    } else out.push({ name, from: d, to: d, n: weekday(d) < 5 ? 1 : 0 });
  }
  return out;
};
/** Kayıttan gelen izinler: bozuk satır atlanır */
export const readLeave = (v: unknown): Leave =>
  Object.fromEntries(Object.entries((v && typeof v === 'object' ? v : {}) as Leave).filter(([k, x]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(Date.parse(k)) && (x === 0 || x === 1)));
/** Zincirin bugünkü düzeni: iş günleri mi */
export const isWork = (c: Works, today: Day): boolean => worksIn(c, Math.max(mondayOf(today), mondayOf(toDay(c.start))));
/** Düzen bu haftadan geçerlidir, eski halkalar değişmez. Zincir daha başlamadıysa ya da ilk haftasındaysa baştan beri geçerlidir */
export const withWork = <T extends Works>(c: T, on: boolean, today: Day): T => {
  if (isWork(c, today) === on) return c;
  const { is, ...rest } = c;
  if (mondayOf(toDay(c.start)) >= mondayOf(today)) return (on ? { ...rest, is: { [ALWAYS]: 1 } } : rest) as T;
  const next: Record<ISODate, 0 | 1> = { ...is, [toISO(mondayOf(today))]: on ? 1 : 0 };
  // Aynı hafta içinde açılıp kapandıysa iz kalmaz
  return (Object.values(next).some(Boolean) ? { ...rest, is: next } : rest) as T;
};
/** İzin satırının altında: süren ya da sıradaki izin */
export const leaveNote = (leave: Leave, today: Day): string => {
  const next = leavesOf(leave).filter((l) => l.to >= today).pop();
  return next ? iki(`${spanText(next)}, ${next.n} iş günü`, `${spanText(next)}, ${cogul(next.n, 'workday')}`) : iki('Yıllık iznini ekle', 'Add your annual leave');
};
/** Zincir kurulurken ve düzenlenirken anahtarın altındaki satır */
export const leaveAsk = (leave: Leave, today: Day): { has: boolean; title: string; note: string } =>
  leavesOf(leave).some((l) => l.to >= today)
    ? { has: true, title: iki('İzin günlerin', 'Your days off'), note: leaveNote(leave, today) }
    : { has: false, title: iki('İzin ekle', 'Add days off'), note: iki('Şimdi ya da sonra girebilirsin', 'Now or later, up to you') };
/** Ben'de izin satırı durur mu: iş günü zinciri varsa ya da zincir başlamadan izin girildiyse */
export const showsLeave = (chains: (Works & { archived?: boolean })[], leave: Leave, today: Day): boolean => chains.some((c) => !c.archived && isWork(c, today)) || Object.keys(leave).length > 0;
export const spanText = (l: Pick<Span, 'from' | 'to'>) => (l.from === l.to ? formatDay(l.from) : formatRange(l.from, l.to));
