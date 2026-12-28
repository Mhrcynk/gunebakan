import { chainYear, DAY, Day, formatDay, formatDayLong, ISODate, mondayOf, toDay, toISO, WEEK, weekday, weeksOfYear, yearOf } from './calendar';
import { formatAmount, Measure, parseMeasure } from './measure';

/** Halkanın haftada kaç günde kapandığı. 7: her gün */
export type Goal = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const GOALS: Goal[] = [1, 2, 3, 4, 5, 6, 7];
/** 1: tamamı, 2: küçük hali. İkisi de günden sayılır. */
export type Mark = 1 | 2;

export type Chain = {
  id: string;
  name: string;
  tiny: string;
  cue: string;
  time: string; // "08:40"
  why: string;
  titles: Record<string, string>; // yılın adı, yıl -> ad
  goal: Goal;
  /** Gün sayısı değiştiyse: o pazartesiden önceki haftalarda geçerli olan sayı */
  past?: Record<ISODate, Goal>;
  start: ISODate;
  /** Süreli zincirde hafta sayısı, yıllık zincirde null */
  weeks: number | null;
  days: Record<ISODate, Mark>;
  /** Yapılan miktar hedeften farklıysa, adın biriminde. Yoksa tamamı ya da küçük hali sayılır. */
  amounts?: Record<ISODate, number>;
  notes: Record<ISODate, string>;
  archived: boolean;
};

/** Boş yılı göstermek için */
export const BLANK: Chain = { id: '', name: '', tiny: '', cue: '', time: '', why: '', titles: {}, goal: 4, start: '2000-01-03', weeks: null, days: {}, notes: {}, archived: false };

export const MAX_WEEKS = 51;
export const firstWeek = (c: Chain) => mondayOf(toDay(c.start));
/** Zincirin bittiği an: son halkadan sonraki pazartesi */
export const endOf = (c: Chain): Day => (c.weeks ? firstWeek(c) + c.weeks * WEEK : Infinity);

export const ringsOf = (c: Chain, year: number): Day[] =>
  c.weeks ? Array.from({ length: c.weeks }, (_, i) => firstWeek(c) + i * WEEK) : weeksOfYear(year);

/** İlk hafta yarıda başladıysa hedef, kalan günü aşmaz */
export const goalOf = (c: Chain, week: Day): number => {
  let goal: number = c.goal;
  let until = Infinity;
  for (const key in c.past) {
    const t = toDay(key);
    if (t > week && t < until) [until, goal] = [t, c.past[key]];
  }
  return firstWeek(c) === week ? Math.min(goal, 7 - weekday(toDay(c.start))) : goal;
};
/** Yeni gün sayısı bu haftadan geçerlidir, kapanmış eski halkalar değişmez */
export const withGoal = (c: Chain, goal: Goal, today: Day): Chain => {
  if (goal === c.goal) return c;
  const week = toISO(mondayOf(today));
  const past = firstWeek(c) >= mondayOf(today) || c.past?.[week] ? c.past : { ...c.past, [week]: c.goal };
  return { ...c, goal, ...(past ? { past } : null) };
};

export const countIn = (c: Chain, week: Day): number => {
  let n = 0;
  for (let i = 0; i < 7; i++) if (c.days[toISO(week + i * DAY)]) n++;
  return n;
};
export const isClosed = (c: Chain, week: Day) => countIn(c, week) >= goalOf(c, week);

export const isFinished = (c: Chain, today: Day) => !c.archived && endOf(c) <= mondayOf(today);
export const isLive = (c: Chain, today: Day) => !c.archived && endOf(c) > mondayOf(today);
export const isWaiting = (c: Chain, today: Day) => toDay(c.start) > today;

/** Gün seçilmediyse varsayılan: yıllık zincir perşembeye kadar hemen, sonrasında pazartesi. Süreli zincir pazartesi. */
export const startFor = (today: Day, weeks: number | null): Day => {
  const d = weekday(today);
  if (d === 0) return today;
  return weeks || d > 3 ? mondayOf(today) + WEEK : today;
};

/** Seçilebilecek başlangıç günleri. Süreli zincir, seçildiği anda bitmiş olacak kadar geriden başlamaz. */
export const startLimits = (today: Day, weeks: number | null): { min: Day; max: Day } => ({
  min: weeks ? mondayOf(today) - (weeks - 1) * WEEK : today - 52 * WEEK,
  max: today + 52 * WEEK,
});

export const durationName = (weeks: number | null) => (!weeks ? 'Bütün yıl' : weeks === 1 ? '1 hafta' : weeks === 4 ? '1 ay' : `${weeks} hafta`);

const lastMarked = (c: Chain, before: Day): Day | null => {
  let last: Day | null = null;
  for (const key in c.days) {
    const t = toDay(key);
    if (t < before && (last === null || t > last)) last = t;
  }
  return last;
};
export const lastDay = (c: Chain, today: Day) => lastMarked(c, today);

/** Beş günden uzun aradan sonra gelen gün, geri dönüştür */
export const isComeback = (c: Chain, today: Day): boolean => {
  const last = lastMarked(c, today);
  return last !== null && today - last > 5 * DAY;
};

export type Total = { days: number; amount: Measure | null };
/** O gün yapılan miktar. Adında ölçü yoksa ya da gün işaretsizse 0. */
export const amountOn = (c: Chain, day: ISODate): number => {
  const full = parseMeasure(c.name);
  if (!full || !c.days[day]) return 0;
  if (c.amounts?.[day]) return c.amounts[day];
  if (c.days[day] === 1) return full.amount;
  const small = parseMeasure(c.tiny);
  return small && small.unit === full.unit ? small.amount : 0;
};
/** Biriken emek. Birim okunamazsa yalnızca gün sayılır. */
export const totalOf = (c: Chain, year: number): Total => {
  const rings = ringsOf(c, year);
  const from = rings[0];
  const to = rings[rings.length - 1] + WEEK;
  const full = parseMeasure(c.name);
  let days = 0;
  let amount = 0;
  for (const key in c.days) {
    const t = toDay(key);
    if (t < from || t >= to) continue;
    days++;
    amount += amountOn(c, key);
  }
  return { days, amount: full && amount > 0 ? { amount, unit: full.unit } : null };
};
export const goalText = (goal: number) => (goal === 7 ? 'Her gün' : `Haftada ${goal} gün`);
export const totalText = (t: Total) => (t.amount ? formatAmount(t.amount) : `${t.days} gün`);

/**
 * Bundan sonraki her halka kapanırsa zincirin sonunda birikecek emek. Yapılanlar olduğu gibi sayılır, kalan haftalara hedef kadar gün eklenir.
 * Bütün yıl süren zincirde year doludur, süreli zincirde end son gündür.
 */
export const aheadOf = (c: Chain, today: Day): { done: Total; total: Total; year: number | null; end: Day } => {
  const year = chainYear(Math.max(today, toDay(c.start)));
  const current = mondayOf(today);
  const done = totalOf(c, year);
  const rings = ringsOf(c, year);
  let days = 0;
  for (const w of rings) {
    if (w < current || w < firstWeek(c)) continue;
    const free = w === current ? 7 - weekday(today) - (c.days[toISO(today)] ? 1 : 0) : 7;
    days += Math.max(0, Math.min(free, goalOf(c, w) - countIn(c, w)));
  }
  const full = parseMeasure(c.name);
  return {
    done,
    total: { days: done.days + days, amount: full ? { amount: (done.amount?.amount ?? 0) + days * full.amount, unit: full.unit } : null },
    year: c.weeks ? null : year,
    end: rings[rings.length - 1] + WEEK - DAY,
  };
};

export const closedCount = (c: Chain, year: number, until: Day = Infinity) => ringsOf(c, year).filter((w) => w < until && isClosed(c, w)).length;

/** Yılda bir kez: yeni zincir yılı başladıysa ve süren yıllık zincir varsa sorulur */
export const needsNewYear = (chains: Chain[], seenYear: number | null, today: Day) =>
  seenYear !== null && chainYear(today) > seenYear && chains.some((c) => !c.weeks && !c.archived && chainYear(toDay(c.start)) < chainYear(today));

export type Moment =
  | { kind: 'newYear' }
  | { kind: 'finish'; id: string }
  | { kind: 'comeback'; id: string }
  | { kind: 'sunday'; id: string };

export type Seen = { year: number | null; sunday: ISODate | null; comeback: Record<string, ISODate> };

/** Uygulama açılınca gösterilecek tek özel an. Sıra önem sırasıdır. */
export const nextMoment = (chains: Chain[], seen: Seen, now: Date, today: Day): Moment | null => {
  if (needsNewYear(chains, seen.year, today)) return { kind: 'newYear' };
  const finished = chains.find((c) => isFinished(c, today));
  if (finished) return { kind: 'finish', id: finished.id };
  const live = chains.filter((c) => isLive(c, today) && !isWaiting(c, today));
  // Dönüş ekranı günde en çok bir kez çıkar; aynı zincir için bir hafta sonra yeniden sorar
  const quiet = Object.values(seen.comeback).includes(toISO(today));
  const away = live.find((c) => {
    if (quiet || c.days[toISO(today)] || !isComeback(c, today)) return false;
    return !seen.comeback[c.id] || today - toDay(seen.comeback[c.id]) >= WEEK;
  });
  if (away) return { kind: 'comeback', id: away.id };
  const week = mondayOf(today);
  if (weekday(today) === 6 && now.getHours() >= 17 && seen.sunday !== toISO(week)) {
    // Bugünü işaretleyince kapanacak halka için henüz sorma
    const reach = (c: Chain) => countIn(c, week) + (c.days[toISO(today)] ? 0 : 1);
    const half = live.find((c) => reach(c) < goalOf(c, week) && firstWeek(c) < week + DAY);
    if (half) return { kind: 'sunday', id: half.id };
  }
  return null;
};

export const statusText = (c: Chain, week: Day, today: Day): string => {
  const n = countIn(c, week);
  const goal = goalOf(c, week);
  const current = mondayOf(today);
  if (week > current) return 'Henüz gelmedi';
  if (week < firstWeek(c)) return 'Zincir başlamamıştı';
  if (n >= goal) return n === 7 && goal < 7 ? 'Haftanın her günü tamam' : n > goal ? `Halka kapandı, ${n - goal} gün fazladan` : 'Halka kapandı';
  if (week === current) return n ? `${n} gün oldu, ${goal - n} gün daha` : `Bu hafta ${goal} gün`;
  return n ? `${n} günde yarım kaldı` : 'Boş kaldı';
};

export const subtitle = (c: Chain, today: Day): string => {
  if (isWaiting(c, today)) return `${formatDayLong(toDay(c.start))} başlıyor`;
  if (!c.weeks) return [c.cue, c.time].filter(Boolean).join(', ');
  if (c.weeks === 1) return `${c.cue}. Tek halka`;
  return `${c.cue}. ${Math.round((mondayOf(today) - firstWeek(c)) / WEEK) + 1}. halka, toplam ${c.weeks}`;
};

export const lastDayOf = (c: Chain) => endOf(c) - DAY;
export const titleOf = (c: Chain, year: number) => c.titles[String(year)] || 'Henüz adı yok';
export { formatDay, yearOf };
