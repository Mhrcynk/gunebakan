/**
 * Arkadaşla yap: iki kişi, iki ayrı zincir, yan yana. Ortak belge birlikte/{kod} içinde durur (VERI.md).
 * Herkes yalnızca kendi tarafını yazar: ad soyad, resim, zincirin adı, gün sayısı ve birlikte başlanan haftadan sonraki işaretler.
 */
import { kimlik } from '../../ortak/profil';
import { Day, formatDay, ISODate, mondayOf, toDay, toISO, WEEK } from './calendar';
import { BLANK, Chain, countIn, Goal, goalOf, goalText, isClosed, isLive } from './chains';

export type Side = { ad: string; resim: string; zincir: string; birakma: boolean; hedef: Goal; gecmis: Record<ISODate, Goal>; bas: ISODate; gunler: Record<ISODate, 1>; /** Devamı Var'da birlikte izlenenler. O uygulama yazar, burada yalnızca korunur */ izle?: Record<string, unknown> };
export type Pair = {
  /** İlki daveti açan, ikincisi katılan */
  kisiler: string[];
  acan: string;
  /** Davetin son anı, milisaniye */
  bitis: number;
  /** Birlikte başlanan haftanın pazartesisi. Öncesi paylaşılmaz */
  ilk: ISODate;
  k: Record<string, Side>;
};
/** Zincirde duran bağ. ad: arkadaşın adı, katıldığı görülünce yazılır. hafta: kutlanan son ortak hafta. gitti: ayrılan arkadaşın adı, haber okununca silinir */
export type Tie = { kod?: string; ad?: string; hafta?: ISODate; gitti?: string };

export const INVITE_DAYS = 7;
export const INVITE_URL = 'https://mhrcynk.github.io/zincir/davet/#';
export const newInvite = (uid: string, side: Side, today: Day, now: number): Pair => ({ kisiler: [uid], acan: uid, bitis: now + INVITE_DAYS * 864e5, ilk: toISO(mondayOf(today)), k: { [uid]: side } });

const recent = <T,>(map: Record<ISODate, T> | undefined, from: ISODate) => Object.fromEntries(Object.entries(map ?? {}).filter(([k]) => k >= from)) as Record<ISODate, T>;
/** Zincirden arkadaşa giden kısım. Not, neden, saat ve eski günler girmez. */
export const sideOf = (c: Chain, me: { ad: string; resim: string }, ilk: ISODate): Side => ({
  ad: me.ad,
  resim: me.resim,
  zincir: c.name,
  birakma: !!c.quit,
  hedef: c.goal,
  gecmis: recent(c.past, ilk),
  bas: c.start > ilk ? c.start : ilk,
  gunler: recent(c.days, ilk),
});
/** Arkadaşın tarafı bir zincir gibi okunur, böylece halka hesabı tek yerde kalır. Gelen kayıt bozuksa null */
export const chainOf = (s: Side | undefined): Chain | null => {
  if (!s || typeof s !== 'object' || typeof s.zincir !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.bas ?? '')) return null;
  const goal = (Number.isInteger(s.hedef) && s.hedef >= 1 && s.hedef <= 7 ? s.hedef : 4) as Goal;
  const days = Object.fromEntries(Object.entries(s.gunler ?? {}).filter(([k, v]) => v === 1 && /^\d{4}-\d{2}-\d{2}$/.test(k))) as Record<ISODate, 1>;
  return { ...BLANK, id: 'arkadas', name: s.zincir, ...(s.birakma ? { quit: true } : null), goal, past: s.gecmis ?? {}, start: s.bas, days };
};

export type Friend = { ad: string; resim: string; chain: Chain; since: Day };
export const friendIn = (p: Pair | null | undefined, uid: string): Friend | null => {
  const other = p?.kisiler.length === 2 && p.kisiler.includes(uid) ? p.kisiler.find((k) => k !== uid) : undefined;
  const side = other ? p!.k[other] : undefined;
  const chain = chainOf(side);
  return chain && side ? { ...kimlik(side, null), chain, since: toDay(p!.ilk) } : null;
};

export type InviteState = 'open' | 'mine' | 'joined' | 'used' | 'late';
/** Bağlantıyı açan kişi için davetin hâli */
export const inviteState = (p: Pair, uid: string, now: number): InviteState =>
  p.kisiler.includes(uid) ? (p.kisiler.length === 1 ? 'mine' : 'joined') : p.kisiler.length > 1 ? 'used' : now >= p.bitis ? 'late' : 'open';

/** İkisinin de kapattığı haftalar. Birlikte başlanmadan öncesi sayılmaz */
export const sharedWeeks = (mine: Chain, f: Friend, today: Day): Day[] => {
  const out: Day[] = [];
  for (let w = Math.max(f.since, mondayOf(toDay(mine.start))); w <= mondayOf(today); w += WEEK) if (isClosed(mine, w) && isClosed(f.chain, w)) out.push(w);
  return out;
};

/** Arkadaşın haftası tek satırda. Yapmadığı söylenmez, yalnızca yaptığı ve kalanı */
export const friendLine = (c: Chain, week: Day, day: Day, past = false): string => {
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  const on = !!c.days[toISO(day)];
  if (past) return on ? (c.quit ? 'o gün uzak durdu' : 'o gün yaptı') : 'o gün boş';
  if (left <= 0) return 'halkasını kapattı';
  if (on) return `bugün ${c.quit ? 'uzak durdu' : 'yaptı'}, ${left}\u00A0günü\u00A0kaldı`;
  return n ? `${n} gün oldu, ${left}\u00A0kaldı` : goalText(goalOf(c, week)).toLocaleLowerCase('tr');
};

/** Bu hafta ya da geçen hafta ikisi de kapattıysa ve daha kutlanmadıysa o hafta */
export const toCelebrate = (mine: Chain, f: Friend, today: Day): Day | null => {
  const week = mondayOf(today);
  const w = sharedWeeks(mine, f, today).pop();
  if (w === undefined || w < week - WEEK) return null;
  return !mine.ortak?.hafta || toISO(w) > mine.ortak.hafta ? w : null;
};
/** Davete eklenebilecek zincirler: süren ve başka arkadaşı olmayan */
export const freeChains = (chains: Chain[], today: Day) => chains.filter((c) => isLive(c, today) && !c.ortak?.kod);
export const sinceText = (f: Friend) => `${goalText(f.chain.goal)}, ${formatDay(f.since)} haftasından beri`;

const flat = (v: unknown): string => (v && typeof v === 'object' ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${flat(x)}`).join()}}` : JSON.stringify(v) ?? '');
export const sameSide = (a: unknown, b: unknown) => flat(a) === flat(b);
