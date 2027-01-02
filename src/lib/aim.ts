/**
 * Zincirin ucunda: halkalar kapanınca yapılacak şey. Tek yürüyen zincirde zincirin kendisinde (uc), birlikte yürüyende ortak kayıtta durur.
 * Kaçan hafta sıfırlamaz, yalnızca ileri kaydırır. Uygulama ne yapılacağını önermez.
 */
import { cogul, iki } from '../../ortak/dil';
import { DAY, Day, formatDay, formatDayIn, formatDayLong, ISODate, mondayOf, toDay, toISO, WEEK, yearOf } from './calendar';
import { Chain, countIn, endOf, firstWeek, freeDays, goalOf, isClosed, restsIn } from './chains';
import { chainOf, firstShared, Group, isResting, sideOf } from './together';

export type Aim = {
  id: string;
  ad: string;
  /** Kaç halka sonra */
  n: number;
  /** Sayılan ilk haftanın pazartesisi */
  bas: ISODate;
  /** Zincir birlikte yürümeye başlamadan önce kapanmış halkalar */
  on?: number;
  /** Seçilen gün. Seçilince iş kazanılmıştır, artık halka sayılmaz */
  gun?: ISODate;
};
/** Yapılan: Aim'in kimliğiyle durur */
export type Done = { ad: string; n: number; gun: ISODate };

export const AIM_MAX = 52;
export const NAME_MAX = 32;
const isISO = (v: unknown): v is ISODate => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Ortak kayıttan gelen hedef bozuksa yok sayılır */
export const readAim = (v: unknown): Aim | null => {
  const a = v as Aim | null | undefined;
  if (!a || typeof a !== 'object' || typeof a.id !== 'string' || typeof a.ad !== 'string' || !a.ad.trim() || !Number.isInteger(a.n) || a.n < 1 || !isISO(a.bas)) return null;
  return { id: a.id, ad: a.ad.trim().slice(0, 60), n: Math.min(a.n, AIM_MAX), bas: a.bas, ...(Number.isInteger(a.on) && a.on! > 0 ? { on: a.on } : null), ...(isISO(a.gun) ? { gun: a.gun } : null) };
};
export const readDone = (v: unknown): Record<string, Done> =>
  Object.fromEntries(Object.entries((v && typeof v === 'object' ? v : {}) as Record<string, Done>).filter(([, d]) => typeof d?.ad === 'string' && Number.isInteger(d.n) && isISO(d.gun)));

/** Zincirin geçerli hedefi. Birlikte yürüyorsa grubunki, o gelene kadar yok */
export const aimOf = (c: Chain, g: Group | null): Aim | null => (g ? g.aim : c.ortak?.kod ? null : readAim(c.uc));

/** O hafta zincirde olanlar. Herkes aynı sonuca varsın diye kendi tarafım da arkadaşların gördüğü gibi okunur */
const joined = (c: Chain, g: Group, week: Day): Chain[] => {
  const mine = chainOf(sideOf(c, { ad: '', resim: '' }, toISO(g.since)))!;
  return [{ chain: mine, since: Math.max(g.since, firstWeek(mine)) }, ...g.mates].filter((m) => week >= m.since).map((m) => m.chain);
};
const walkers = (c: Chain, g: Group, week: Day): Chain[] => joined(c, g, week).filter((x) => !isResting(x, week));
/** İki kişi zincire katıldı ama ikincisi daha başlamadı: ortak halka da ortak sayım da onun ilk haftasıyla başlar */
const notYet = (c: Chain, g: Group, week: Day): boolean => {
  const from = firstShared(c, g);
  const came = [g.since, ...g.mates.map((m) => m.met)].filter((d) => d <= week).length;
  return came > 1 && from !== undefined && week < from;
};
/** Hedefe sayılan halka: tek başınayken kendi haftan, birlikteyken o hafta yürüyen herkes */
const counts = (c: Chain, g: Group | null, week: Day): boolean => {
  if (!g) return week >= firstWeek(c) && week < endOf(c) && isClosed(c, week);
  if (notYet(c, g, week)) return false;
  const all = walkers(c, g, week);
  return all.length > 0 && all.every((x) => isClosed(x, week));
};
const closedWeeks = (a: Aim, c: Chain, g: Group | null, today: Day): Day[] => {
  const out: Day[] = [];
  for (let w = Math.max(toDay(a.bas), g ? 0 : firstWeek(c)); w <= mondayOf(today); w += WEEK) if (counts(c, g, w)) out.push(w);
  return out;
};
export const closedFor = (a: Aim, c: Chain, g: Group | null, today: Day) => (a.on ?? 0) + closedWeeks(a, c, g, today).length;

/** O hafta sayılacak halka yok: tek başınayken izinli hafta, birlikteyken herkesin izinli olduğu hafta. Hedef bir hafta ileri kayar */
const noRing = (c: Chain, g: Group | null, week: Day): boolean => {
  const all = g ? joined(c, g, week) : [c];
  return all.length > 0 && all.every((x) => restsIn(x, week));
};
/** Bu haftanın halkası bugünden sonra hâlâ kapanabilir mi */
const canClose = (c: Chain, today: Day) => {
  const week = mondayOf(today);
  return countIn(c, week) + freeDays(c, week, today) >= goalOf(c, week);
};
/** Yeni hedefte sayılacak ilk hafta: bu haftanın halkası kapandıysa sıradaki */
export const firstCounted = (c: Chain, g: Group | null, today: Day): Day => {
  const start = g ? Math.min(...[{ since: Math.max(g.since, firstWeek(c)) }, ...g.mates].map((m) => m.since)) : firstWeek(c);
  let week = Math.max(mondayOf(today), start);
  while (g && notYet(c, g, week)) week += WEEK;
  return counts(c, g, week) ? week + WEEK : week;
};
/** Halkası hâlâ kapanabilecek ilk hafta: bu haftaya yetişilemiyorsa sıradaki */
const firstOpen = (c: Chain, g: Group | null, today: Day, from: Day): Day => (from === mondayOf(today) && !(g ? walkers(c, g, from) : [c]).every((x) => canClose(x, today)) ? from + WEEK : from);
/** Hiç aksamazsa son halkanın haftası. Kapandıysa kapandığı hafta */
export const aimWeek = (a: Aim, c: Chain, g: Group | null, today: Day): Day => {
  const weeks = closedWeeks(a, c, g, today);
  const left = a.n - (a.on ?? 0) - weeks.length;
  if (left <= 0) return weeks[a.n - (a.on ?? 0) - 1] ?? toDay(a.bas);
  let w = firstOpen(c, g, today, Math.max(firstCounted(c, g, today), toDay(a.bas)));
  // İki yıldan uzun izin olmaz, yine de döngü biter
  for (let more = left - 1, most = 110; (more > 0 || noRing(c, g, w)) && most > 0; most--) {
    if (!noRing(c, g, w)) more--;
    w += WEEK;
  }
  return w;
};
/** Süreli zincirde hedef zincirden uzun olamaz. Kapanacak halka kalmadıysa 0 */
export const mostFor = (c: Chain, g: Group | null, today: Day, a?: Aim | null): number => {
  if (!c.weeks) return AIM_MAX;
  let n = a ? closedFor(a, c, g, today) : 0;
  for (let w = firstOpen(c, g, today, firstCounted(c, g, today)); w < endOf(c); w += WEEK) if (!noRing(c, g, w)) n++;
  return Math.min(AIM_MAX, n);
};

export type AimState = { aim: Aim; done: number; left: number; /** Seçilen gün */ day: Day | null; kind: 'going' | 'ready' | 'set' | 'today' | 'past' };
export const aimState = (c: Chain, g: Group | null, today: Day): AimState | null => {
  const aim = aimOf(c, g);
  if (!aim) return null;
  const done = Math.min(aim.n, closedFor(aim, c, g, today));
  const day = aim.gun ? toDay(aim.gun) : null;
  return { aim, done, left: aim.n - done, day, kind: day === null ? (done >= aim.n ? 'ready' : 'going') : day > today ? 'set' : day === today ? 'today' : 'past' };
};
/** Tek satırda hâli: "2 halka kaldı", "28 Mart Pazar" */
export const aimLine = (s: AimState): string => (s.kind === 'past' ? iki(`${formatDay(s.day!)} günüydü`, `it was ${formatDayIn(s.day!)}`) : s.kind === 'going' ? iki(`${s.left} halka kaldı`, `${cogul(s.left, 'ring')} to go`) : s.kind === 'ready' ? iki('zamanı geldi', 'it’s time') : s.kind === 'today' ? iki('bugün', 'today') : formatDayLong(s.day!));
/** Görülen an: hedefin kimliği, gün seçildiyse günüyle */
export const seenKey = (a: Aim) => (a.gun ? `${a.id}~${a.gun}` : a.id);
/** "Zamanı geldi" bu kişiye daha gösterilmedi */
export const isNewlyReady = (c: Chain, s: AimState | null) => s?.kind === 'ready' && c.ucGordu?.split('~')[0] !== s.aim.id;

/** Zincir birlikte yürümeye başlarken hedef de taşınır, kapanan halkalar sayılı kalır */
export const carry = (a: Aim, c: Chain, g: Group | null, today: Day): Aim => {
  const week = mondayOf(today);
  const on = closedFor(a, c, g, today);
  const from = Math.max(toDay(a.bas), counts(c, g, week) ? week + WEEK : week);
  return { id: a.id, ad: a.ad, n: a.n, bas: toISO(from), ...(on ? { on } : null), ...(a.gun ? { gun: a.gun } : null) };
};
/** Kazanılmış hedef, birliktelik bitse de kişide kalır */
export const won = (s: AimState | null): Aim | null => (s && s.kind !== 'going' ? { id: s.aim.id, ad: s.aim.ad, n: s.aim.n, bas: s.aim.bas, on: s.aim.n, ...(s.aim.gun ? { gun: s.aim.gun } : null) } : null);

/** Birliktelik bitince kişide kalacak hâli: kazanılmışsa olduğu gibi, sürüyorsa sayılan halkalarıyla tek başına sürer */
export const kept = (c: Chain, g: Group | null, today: Day): Aim | null => {
  const s = aimState(c, g, today);
  return s && (won(s) ?? carry(s.aim, c, g, today));
};

/** Yapılanlar, en yenisi üstte */
export const doneList = (c: Chain) => Object.entries(readDone(c.yapilan)).map(([id, d]) => ({ id, ...d })).sort((a, b) => (a.gun < b.gun ? 1 : -1));
export const doneNote = (d: Done, today: Day) => {
  const year = yearOf(toDay(d.gun));
  const when = `${formatDay(toDay(d.gun))}${year === yearOf(today) ? '' : iki(` ${year}`, `, ${year}`)}`;
  return iki(`${when}, ${d.n} halkanın ucunda`, `${when}, at the end of ${cogul(d.n, 'ring')}`);
};
export const lastDayOfWeek = (week: Day) => week + 6 * DAY;
