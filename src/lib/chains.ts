import { chainYear, DAY, Day, DAYS_SHORT, formatDay, formatDayIn, ISODate, mondayOf, toDay, toISO, WEEK, weekday, weeksOfYear, yearOf } from './calendar';
import type { Aim, Done } from './aim';
import type { Tie } from './together';
import { formatAmount, Measure, parseMeasure } from './measure';
import { askedBetween, backOn, isWork, type Leave, offOf, roomOf, worksIn } from './workdays';

/** Halkanın haftada kaç günde kapandığı. 7: her gün */
export type Goal = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const GOALS: Goal[] = [1, 2, 3, 4, 5, 6, 7];
/** İş günü zincirinde en çok beş */
export const WORK_GOALS: Goal[] = [1, 2, 3, 4, 5];
export type Mark = 1;

export type Chain = {
  id: string;
  name: string;
  /** Bırakma zinciri: gün, yapılınca değil direnilince işaretlenir */
  quit?: boolean;
  time: string; // "08:40"
  why: string;
  titles: Record<string, string>; // yılın adı, yıl -> ad
  goal: Goal;
  /** Gün sayısı değiştiyse: o pazartesiden önceki haftalarda geçerli olan sayı */
  past?: Record<ISODate, Goal>;
  start: ISODate;
  /** İş günü zinciri: pazartesi -> o haftadan beri yalnızca iş günleri (1) ya da haftanın her günü (0) (workdays.ts) */
  is?: Record<ISODate, 0 | 1>;
  /** Hesaptaki izinlerin (AppState.izin) bu zincire işlenmiş hâli. Zincirle birlikte buluta ve dosyaya yazılmaz */
  izin?: Leave;
  /** Yalnızca arkadaşın zincirinde: izinli haftada kalan iş günü. Tarihler gelmez */
  kisa?: Record<ISODate, number>;
  /** Süreli zincirde hafta sayısı, yıllık zincirde null */
  weeks: number | null;
  days: Record<ISODate, Mark>;
  /** Eskiden yazılan günlük satırlar. Artık yazılmaz, defterde okunur */
  notes: Record<ISODate, string>;
  /** Yarına bir satır: yazıldığı gün -> metin. Tek satır tutulur */
  next: Record<ISODate, string>;
  /** Haftanın cümlesi: pazartesi -> metin */
  lines: Record<ISODate, string>;
  /** Bırakma zincirinde geçen istekler: gün -> "Canım çekti" dalgası sayısı (urge/[id].tsx). Kimse görmez */
  waves?: Record<ISODate, number>;
  archived: boolean;
  /** Kullanıcının verdiği sıra. Sıralamadan sonra açılan zincirde yoktur, sona gelir */
  sira?: number;
  /** Arkadaşla yürüyorsa ortak kaydın bağı (together.ts) */
  ortak?: Tie;
  /** Zincirin ucundaki (aim.ts). Birlikte yürürken ortak kayıttaki geçerlidir */
  uc?: Aim;
  /** Ucunda olup yapılanlar */
  yapilan?: Record<string, Done>;
  /** Görülen "zamanı geldi" ya da seçilen gün (seenKey) */
  ucGordu?: string;
};

/** Boş yılı göstermek için */
export const BLANK: Chain = { id: '', name: '', time: '', why: '', titles: {}, goal: 4, start: '2000-01-03', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false };

/** Kişinin sırası, sonra açılış sırası (kimlik zamanla büyür) */
export const inOrder = (chains: Chain[]): Chain[] => [...chains].sort((a, b) => (a.sira ?? Infinity) - (b.sira ?? Infinity) || (a.id < b.id ? -1 : 1));
/** Bir öğeyi başka yere taşır */
export const moveTo = <T,>(list: T[], from: number, to: number): T[] => {
  const out = [...list];
  out.splice(Math.max(0, Math.min(list.length - 1, to)), 0, ...out.splice(from, 1));
  return out;
};

export const MAX_WEEKS = 51;
export const firstWeek = (c: Chain) => mondayOf(toDay(c.start));
/** Zincirin bittiği an: son halkadan sonraki pazartesi */
export const endOf = (c: Chain): Day => (c.weeks ? firstWeek(c) + c.weeks * WEEK : Infinity);

export const ringsOf = (c: Chain, year: number): Day[] =>
  c.weeks ? Array.from({ length: c.weeks }, (_, i) => firstWeek(c) + i * WEEK) : weeksOfYear(year);
/** Yılın son haftasında başlayan yıllık zincir yeni yıla sayılır. O haftanın halkası emeğe ve ışına girer, yılın çiziminde yeri yoktur */
export const warmWeek = (c: Pick<Chain, 'start' | 'weeks'>): Day | null => {
  const w = mondayOf(toDay(c.start));
  return !c.weeks && chainYear(w + WEEK) > chainYear(w) ? w : null;
};
/** Zincirin o gün hangi yılın sayfasında olduğu */
export const yearAt = (c: Pick<Chain, 'start' | 'weeks'>, day: Day): number => {
  const w = Math.max(mondayOf(day), mondayOf(toDay(c.start)));
  return chainYear(w === warmWeek(c) ? w + WEEK : w);
};
/** Yılın sayfasına sayılan haftalar: çizimdekiler ve varsa önündeki son hafta */
export const weeksIn = (c: Chain, year: number): Day[] => {
  const warm = warmWeek(c);
  if (warm === null) return ringsOf(c, year);
  return yearAt(c, warm) === year ? [warm, ...weeksOfYear(year)] : weeksOfYear(year).filter((w) => w !== warm);
};

/** Zincirin yaşadığı yıllar: başladığı yıldan bu yıla, bittiyse son işaretine kadar. Bunların dışındaki yılın sayfası açılmaz */
export const yearsOf = (c: Chain, today: Day): number[] => {
  // Yılbaşını aşan süreli zincir bölünmez, çoğunun geçtiği yıldadır
  if (c.weeks) return [chainYear(firstWeek(c) + Math.floor((c.weeks - 1) / 2) * WEEK)];
  const first = yearAt(c, toDay(c.start));
  const end = c.archived ? lastDay(c, Infinity) : today;
  const last = end === null ? first : Math.max(first, yearAt(c, end));
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
};
/** O hafta zincirin ömrü içinde mi: başlamadan önceki ve bittikten sonraki hafta kaçırılmış sayılmaz */
export const livedIn = (c: Chain, week: Day): boolean => {
  if (week < firstWeek(c) || week >= endOf(c)) return false;
  if (!c.archived || c.weeks) return true;
  const last = lastDay(c, Infinity);
  return week <= (last === null ? firstWeek(c) : mondayOf(last));
};

/** Haftalar arasında gezerken o haftanın satırı olur mu? Bitirilen zincir son işaretinin haftasına kadar görünür */
export const shownIn = (c: Chain, week: Day): boolean => livedIn(c, week) && (!c.archived || week <= mondayOf(lastDay(c, Infinity) ?? toDay(c.start)));

/** O hafta istenen gün sayısı */
export const askedIn = (c: Chain, week: Day): Goal => {
  let goal = c.goal;
  let until = Infinity;
  for (const key in c.past) {
    const t = toDay(key);
    if (t > week && t < until) [until, goal] = [t, c.past[key]];
  }
  return goal;
};
/** Halkanın kapandığı gün sayısı. İlk hafta yarıda başladıysa hedef, kalan günü aşmaz */
export const goalOf = (c: Chain, week: Day): number => Math.min(askedIn(c, week), daysIn(c, week));
/** Haftada istenebilecek gün: yarıda başlayan ilk haftada yedi değil, kalan gün kadar. İş günü zincirinde kalan iş günü kadar */
export const daysIn = (c: Chain, week: Day): number => roomOf(c, week);
/** Bütün hafta tatil ya da izin ve hiç işaret yok: halka dinlenir, ne boş ne kapanmış sayılır. Hedefi 0'dır */
export const restsIn = (c: Chain, week: Day): boolean => week >= firstWeek(c) && daysIn(c, week) === 0;
/** Yeni gün sayısı bu haftadan geçerlidir, kapanmış eski halkalar değişmez */
export const withGoal = (c: Chain, goal: Goal, today: Day): Chain => {
  const week = toISO(mondayOf(today));
  // Yarından geçerli olacak diye yazılmış yeni sayı varsa önce o geri alınır, yoksa eski haftaların hedefi karışır
  const waiting = Object.keys(c.past ?? {}).find((k) => k > week);
  if (waiting) {
    const { [waiting]: old, ...past } = c.past!;
    return withGoal({ ...c, goal: old, past }, goal, today);
  }
  if (goal === c.goal) return c;
  const past = firstWeek(c) >= mondayOf(today) || c.past?.[week] ? c.past : { ...c.past, [week]: c.goal };
  return { ...c, goal, ...(past ? { past } : null) };
};

export const countIn = (c: Chain, week: Day): number => {
  let n = 0;
  for (let i = 0; i < 7; i++) if (c.days[toISO(week + i * DAY)]) n++;
  return n;
};
export const isClosed = (c: Chain, week: Day) => !restsIn(c, week) && countIn(c, week) >= goalOf(c, week);

/** Bu gün işaretlenince halka kapandı mı? Haftanın cümlesi yalnızca o gün sorulur. */
export const closesOn = (c: Chain, day: Day): boolean => {
  if (!c.days[toISO(day)]) return false;
  let n = 0;
  for (let d = mondayOf(day); d <= day; d += DAY) if (c.days[toISO(d)]) n++;
  return n === goalOf(c, mondayOf(day));
};
/** Kendine bıraktığın satır: ertesi gün çıkar, bir sonraki işarete kadar bekler */
export const lineFor = (c: Chain, day: Day): string => {
  const from = Object.keys(c.next).filter((k) => toDay(k) < day).sort().pop();
  if (!from) return '';
  return Object.keys(c.days).some((k) => k > from && toDay(k) <= day) ? '' : c.next[from];
};
export type Page = { week: Day; line: string; old: string[] };
/** O haftanın cümlesi hangi yılın defterinde durur */
export const pageYear = (c: Chain, week: Day): number => chainYear(week === warmWeek(c) ? week + WEEK : week);
/** Zincirin bütün cümleleri, en yenisi üstte */
export const allPages = (c: Chain): Page[] => {
  const notes = Object.keys(c.notes).sort();
  return [...new Set([...Object.keys(c.lines), ...notes].map((k) => mondayOf(toDay(k))))]
    .sort((a, b) => b - a)
    .map((week) => ({ week, line: c.lines[toISO(week)] ?? '', old: notes.filter((k) => mondayOf(toDay(k)) === week).map((k) => `${DAYS_SHORT[weekday(toDay(k))]}: ${c.notes[k]}`) }));
};
/** Zincirin o yılki defteri. Süreli zincirinki bölünmez */
export const pagesOf = (c: Chain, year: number): Page[] => allPages(c).filter((p) => !!c.weeks || pageYear(c, p.week) === year);

export const isFinished = (c: Chain, today: Day) => !c.archived && endOf(c) <= mondayOf(today);
export const isLive = (c: Chain, today: Day) => !c.archived && endOf(c) > mondayOf(today);
export const isWaiting = (c: Chain, today: Day) => toDay(c.start) > today;

/** Gün seçilmediyse varsayılan: yıllık zincir hangi gün kurulursa o gün başlar, ilk halkası pazara kadar kalan gün kadardır. Süreli zincirin haftaları tam olsun diye o pazartesi başlar. */
export const startFor = (today: Day, weeks: number | null): Day => (weeks && weekday(today) !== 0 ? mondayOf(today) + WEEK : today);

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

/**
 * Halkasını her hafta kapatan birinin iki işareti arasındaki en uzun boşluk: bir haftanın ilk günleri, ötekinin son günleri.
 * Haftada 4 ve üstünde 7 gün, haftada 1 günde 13 gün. Bundan uzunu aradır
 */
const longestGap = (goal: number) => Math.max(7, 15 - 2 * goal) * DAY;
/** since: hiç işaret yoksa sayılmaya başlanan gün */
export const isAway = (c: Chain, day: Day, since: Day | null = null): boolean => {
  const last = lastMarked(c, day) ?? since;
  if (last === null) return false;
  // İş günü zincirinde hafta sonu, tatil ve izin araya girse de ara sayılmaz
  if (worksIn(c, mondayOf(day))) {
    const most = Math.max(5, 11 - 2 * askedIn(c, mondayOf(day)));
    return askedBetween(c, last, day, most) > most;
  }
  return day - last > longestGap(goalOf(c, mondayOf(day)));
};
/** Aradan sonra gelen gün, geri dönüştür */
export const isComeback = (c: Chain, today: Day): boolean => isAway(c, today);

/** O haftada bugünden sonra daha işaretlenebilecek gün. Bugün işaretliyse bugün sayılmaz */
export const freeDays = (c: Chain, week: Day, today: Day): number => {
  const from = Math.max(week, today, toDay(c.start));
  if (worksIn(c, week)) {
    let n = 0;
    for (let d = from; d < week + WEEK; d += DAY) if (!offOf(c, d) && !(d === from && c.days[toISO(d)])) n++;
    return n;
  }
  return Math.max(0, (week + WEEK - from) / DAY - (c.days[toISO(from)] ? 1 : 0));
};
/** Kalan günler yetmiyor: halka yarım kalacak. Unutulan gün işaretlenirse kendiliğinden düzelir */
export const slips = (c: Chain, week: Day, today: Day): boolean => goalOf(c, week) - countIn(c, week) > freeDays(c, week, today);

/** Gece yarısından bu saate kadar "bugün" demek dünü de anlatabilir */
export const NIGHT_ENDS = 4;
/** İşaretlemeden önce hangi gün olduğu sorulsun mu? */
export const nightAsk = (c: Chain, now: Date, today: Day): boolean =>
  now.getHours() < NIGHT_ENDS && toDay(c.start) < today && !offOf(c, today - DAY) && endOf(c) > today && !c.days[toISO(today)] && !c.days[toISO(today - DAY)];

export type Total = { days: number; amount: Measure | null };
/** Düğmede ve bildirimde yazan. Bırakan biri "yaptım" demez. */
export const doneLabel = (c: Pick<Chain, 'quit'>) => (c.quit ? 'Direndim' : 'Yaptım');
export const doneToday = (c: Pick<Chain, 'quit'>) => (c.quit ? 'Bugün direndim' : 'Bugün yaptım');
/** Gün işaretlendikten sonra yazan */
export const didLabel = (c: Pick<Chain, 'quit'>) => (c.quit ? 'Direndin' : 'Yaptın');
export const didToday = (c: Pick<Chain, 'quit'>) => (c.quit ? 'Bugün direndin' : 'Bugün yaptın');

/** Adındaki ölçü. "2 saat telefon" bırakılıyorsa saat toplanmaz, gün sayılır. */
const measureOf = (c: Chain): Measure | null => (c.quit ? null : parseMeasure(c.name));
/** Biriken emek. Birim okunamazsa yalnızca gün sayılır. */
export const totalOf = (c: Chain, year: number): Total => {
  const rings = weeksIn(c, year);
  const from = rings[0];
  const to = rings[rings.length - 1] + WEEK;
  const full = measureOf(c);
  const days = Object.keys(c.days).filter((k) => toDay(k) >= from && toDay(k) < to).length;
  return { days, amount: full && days ? { amount: days * full.amount, unit: full.unit } : null };
};
export const goalText = (goal: number, work = false) => (work ? (goal >= 5 ? 'Her iş günü' : `Haftada ${goal} iş günü`) : goal === 7 ? 'Her gün' : `Haftada ${goal} gün`);
/** Zincirin bugünkü düzeni */
export const ruleOf = (c: Chain, today: Day) => goalText(c.goal, isWork(c, today));
export const totalText = (t: Total) => (t.amount ? formatAmount(t.amount) : `${t.days} gün`);

/**
 * Bundan sonraki her halka kapanırsa zincirin sonunda birikecek emek. Yapılanlar olduğu gibi sayılır, kalan haftalara hedef kadar gün eklenir.
 * Bütün yıl süren zincirde year doludur, süreli zincirde end son gündür.
 */
export const aheadOf = (c: Chain, today: Day): { done: Total; total: Total; year: number | null; end: Day } => {
  const year = yearAt(c, today);
  const current = mondayOf(today);
  const done = totalOf(c, year);
  const rings = weeksIn(c, year);
  let days = 0;
  for (const w of rings) {
    if (w < current || w < firstWeek(c)) continue;
    const free = w === current ? freeDays(c, w, today) : 7;
    days += Math.max(0, Math.min(free, goalOf(c, w) - countIn(c, w)));
  }
  const full = measureOf(c);
  return {
    done,
    total: { days: done.days + days, amount: full ? { amount: (done.amount?.amount ?? 0) + days * full.amount, unit: full.unit } : null },
    year: c.weeks ? null : year,
    end: rings[rings.length - 1] + WEEK - DAY,
  };
};

export const closedWeeks = (c: Chain, year: number): Day[] => weeksIn(c, year).filter((w) => w >= firstWeek(c) && isClosed(c, w));
export const closedCount = (c: Chain, year: number, until: Day = Infinity) => closedWeeks(c, year).filter((w) => w < until).length;

/** Yılın güneşi: kapanan her halka bir ışın. Boş hafta ışın eklemez, var olanı da silmez. total, zincirin başladığı haftadan yılın sonuna, dinlenen haftalar hariç. */
export const raysOf = (c: Chain, year: number): { n: number; total: number } => ({ n: closedCount(c, year), total: weeksIn(c, year).filter((w) => w >= firstWeek(c) && !restsIn(c, w)).length });

/** Bütün zincirlerin tek güneşi: yılın her haftası bir ışın, n o hafta kapanan halka. Yılın önündeki son haftada kapanan varsa o da başa girer */
export const wholeSun = (chains: Chain[], year: number): { week: Day; n: number }[] => {
  const closed = chains.flatMap((c) => closedWeeks(c, year));
  return [...new Set([...weeksOfYear(year), ...closed])].sort((a, b) => a - b).map((week) => ({ week, n: closed.filter((w) => w === week).length }));
};

/**
 * Günün güneşi: bugün bir şey isteyen zincirler. Başlamamış, bugün izinli ya da tatil olan sayılmaz.
 * Halkası bu hafta kapanan zincir bugün işaretlenmese de tamamdır: haftada üç gün yapılan bir alışkanlık her gün istenmez
 */
export const dayParts = (chains: Chain[], today: Day): { all: Chain[]; left: Chain[] } => {
  const done = (c: Chain) => !!c.days[toISO(today)];
  const all = chains.filter((c) => isLive(c, today) && !isWaiting(c, today) && (done(c) || !offOf(c, today)));
  return { all, left: all.filter((c) => !done(c) && !isClosed(c, mondayOf(today))) };
};

/** Yılda bir kez: yeni zincir yılı başladıysa ve süren yıllık zincir varsa sorulur */
export const needsNewYear = (chains: Chain[], seenYear: number | null, today: Day) =>
  seenYear !== null && chainYear(today) > seenYear && chains.some((c) => !c.weeks && !c.archived && yearAt(c, toDay(c.start)) < chainYear(today));

export type Moment =
  | { kind: 'newYear' }
  | { kind: 'finish'; id: string };

export type Seen = { year: number | null; sunday: ISODate | null; comeback: Record<string, ISODate>; /** Sayfası gösterilen son ay: '2027-03' (month.ts) */ month?: string; /** Okunan ipuçları (tips.ts) */ tips?: Record<string, 1>; /** Zincir -> "halkan sana uysun" sorusunun yanıtlandığı gün */ easier?: Record<string, ISODate> };

/** Uygulama açılınca tam ekran gösterilecek tek özel an: yeni yıl ya da biten zincir */
export const nextMoment = (chains: Chain[], seen: Seen, today: Day): Moment | null => {
  if (needsNewYear(chains, seen.year, today)) return { kind: 'newYear' };
  const finished = chains.find((c) => isFinished(c, today));
  return finished ? { kind: 'finish', id: finished.id } : null;
};
/** Ana ekranda kart olarak durur, araya tam ekran girmez */
export type Nudge = { kind: 'comeback' | 'sunday'; id: string } | { kind: 'easier'; id: string; /** Üç haftada yapılan gün sayıları, bu hafta sonda */ did: number[]; goal: Goal };
/** Yanıtlanınca aynı zincir için bu kadar hafta sorulmaz */
const ASK_AGAIN = 12;
/**
 * Halkan sana uysun: üç hafta üst üste yarım kalan zincire yapabildiği kadarı önerilir. Hedefi düşürmek yalnızca yapma zincirinde sorulur:
 * bırakma zincirinde az gün direnmek hedef gibi görünmesin. Hiç yapılmayan hafta aradır, tatille kısalan hafta sayılmaz.
 */
export const easierFor = (c: Chain, seen: Seen, today: Day): { did: number[]; goal: Goal } | null => {
  const week = mondayOf(today);
  if (c.quit || endOf(c) <= week + WEEK || toDay(c.start) > week - 2 * WEEK) return null;
  const asked = seen.easier?.[c.id];
  if (asked && today - toDay(asked) < ASK_AGAIN * WEEK) return null;
  const did: number[] = [];
  for (const w of [week - 2 * WEEK, week - WEEK, week]) {
    const n = countIn(c, w);
    if (!n || askedIn(c, w) !== c.goal || goalOf(c, w) !== c.goal || n >= c.goal) return null;
    did.push(n);
  }
  return { did, goal: Math.max(...did) as Goal };
};
export const nextNudge = (chains: Chain[], seen: Seen, now: Date, today: Day): Nudge | null => {
  const live = chains.filter((c) => isLive(c, today) && !isWaiting(c, today));
  // Dönüş kartı günde en çok bir kez çıkar; aynı zincir için bir hafta sonra yeniden sorar
  // Bugün birine dönüldüyse o gün başka zincir için kart açılmaz
  const quiet = Object.values(seen.comeback).includes(toISO(today)) || live.some((c) => c.days[toISO(today)] && isComeback(c, today));
  const away = live.find((c) => {
    if (quiet || offOf(c, today) || c.days[toISO(today)] || !isComeback(c, today)) return false;
    return !seen.comeback[c.id] || today - toDay(seen.comeback[c.id]) >= WEEK;
  });
  if (away) return { kind: 'comeback', id: away.id };
  const week = mondayOf(today);
  if (weekday(today) === 6 && now.getHours() >= 17 && seen.sunday !== toISO(week)) {
    // Bugünü işaretleyince kapanacak halka için henüz sorma
    const reach = (c: Chain) => countIn(c, week) + (c.days[toISO(today)] || offOf(c, today) ? 0 : 1);
    for (const c of live) {
      const easier = reach(c) < goalOf(c, week) ? easierFor(c, seen, today) : null;
      if (easier) return { kind: 'easier', id: c.id, ...easier };
    }
    const half = live.find((c) => reach(c) < goalOf(c, week) && firstWeek(c) < week + DAY);
    if (half) return { kind: 'sunday', id: half.id };
  }
  return null;
};

/** Başlamamış zincir her yerde aynı cümleyle söylenir */
export const startsOn = (c: Chain) => `${formatDay(toDay(c.start))} günü başlıyor`;
/** Bugün iş günü değilse düğmenin yerinde yazan */
export const offWord = { hafta: 'Hafta sonu', tatil: 'Tatil', izin: 'İzinlisin' };
/** O hafta bir günü bile izinliyse söz izindir, yoksa tatil */
const onLeave = (c: Chain, week: Day) => [0, 1, 2, 3, 4].some((i) => offOf(c, week + i * DAY) === 'izin');
const restLine = (c: Chain, week: Day, today: Day) => {
  const back = formatDayIn(backOn(c, Math.max(today, toDay(c.start))));
  // Hafta sonu kurulduysa dinlenmez, ilk iş gününü bekler
  if (offOf(c, toDay(c.start)) === 'hafta' && firstWeek(c) === week) return `${back} başlıyor`;
  return `${back} devam`;
};
export const statusText = (c: Chain, week: Day, today: Day): string => {
  const n = countIn(c, week);
  const goal = goalOf(c, week);
  const current = mondayOf(today);
  if (isWaiting(c, today)) return startsOn(c);
  if (week > current) return restsIn(c, week) ? 'Bu hafta izinlisin' : worksIn(c, week) && daysIn(c, week) < 5 ? `${daysIn(c, week)} iş günü var` : 'Henüz gelmedi';
  if (week < firstWeek(c)) return 'Zincir başlamamıştı';
  if (restsIn(c, week)) return week < current ? `${onLeave(c, week) ? 'İzindeydin' : 'Tatildi'}, bu hafta sayılmaz` : restLine(c, week, today);
  if (c.archived && !livedIn(c, week)) return 'Zincir bitmişti';
  if (n >= goal) return n === 7 && goal < 7 ? 'Haftanın her günü tamam' : n > goal ? `Halka kapandı, ${n - goal} gün fazladan` : 'Halka kapandı';
  if (c.archived) return n ? `${n} gün` : 'Boş kaldı';
  if (week === current && slips(c, week, today)) return n ? `${n} gün oldu, yarım kalacak` : 'Bu halka yarım kalacak';
  if (week === current) return n ? `${n} gün oldu, ${goal - n} kaldı` : `Bu hafta ${goal} ${worksIn(c, week) ? 'iş günü' : 'gün'}`;
  return n ? `${n} günde yarım kaldı` : 'Boş kaldı';
};

/** Zincirin bugünkü hâli tek cümle */
export const weekLine = (c: Chain, week: Day, today: Day, /** Daha hiçbir gün işaretlenmedi */ first = false): string => {
  if (isWaiting(c, today)) return startsOn(c);
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  const work = worksIn(c, week);
  if (restsIn(c, week)) return today < week + WEEK ? `${toDay(c.start) > week && !onLeave(c, week) ? '' : `${onLeave(c, week) ? offWord.izin : offWord.tatil}, `}${restLine(c, week, today)}` : onLeave(c, week) ? 'İzindeydin' : 'Tatildi';
  if (left <= 0) return n === 7 ? 'Haftanın her günü' : left < 0 ? `Kapandı, ${-left} gün fazla` : 'Halka kapandı';
  // Geçen haftada kalan gün söylenmez
  if (today >= week + WEEK) return n ? `${n} gün` : 'Boş kaldı';
  if (work && freeDays(c, week, today) === 0) {
    // Haftanın iş günleri bitti: hafta sonu ya da sonuna kadar tatil
    const back = backOn(c, today + DAY);
    const had = n ? `${n} gün oldu` : 'Bu hafta boş kaldı';
    if (endOf(c) <= week + WEEK) return had;
    return back > week + WEEK ? `${onLeave(c, week + WEEK) ? offWord.izin : offWord.tatil}, ${formatDayIn(back)} devam` : `${had}, pazartesi yenisi`;
  }
  // İlk gün: halkanın nasıl kapandığı söylenir, neye dokunulacağını kutunun altındaki açıklama anlatır (ChainCard)
  if (first) return `${left} gün dolunca halka kapanır`;
  // Kalan gün yetmiyorsa sayı söz vermez, bugünün yine de sayıldığı söylenir
  if (slips(c, week, today)) return c.days[toISO(today)] ? `Bu hafta ${n} gün` : n ? `${n} gün oldu, bugün de sayılır` : 'Bugün de sayılır';
  // Tatil ya da izinle kısalan hafta
  if (work && !n && daysIn(c, week) < 5) return left === 1 ? 'Bu hafta tek iş günü var' : `Bu hafta ${left} iş günü ${left === daysIn(c, week) ? 'var' : 'yeter'}`;
  // Hafta ortasında başladıysa hedef, pazara kadar kalan gündür
  if (!n && left === daysIn(c, week) && left < 7) return `Pazara kadar ${left} gün`;
  return n ? `${n} gün oldu, ${left} kaldı` : c.quit ? `${left} gün kaldı` : `${left} gün yap, kapansın`;
};

export const lastDayOf = (c: Chain) => endOf(c) - DAY;
/** Yılın adı zincire değil yıla aittir: hangi zincirde yazılıysa hepsi için odur */
export const yearNameOf = (chains: Chain[], year: number): string => chains.map((c) => (c.weeks ? '' : c.titles[String(year)])).find(Boolean) ?? '';
export { formatDay, yearOf };
