import { iki } from '../../ortak/dil';
import { donusOku, isaretle } from '../../ortak/donus';
import { chainYear, DAY, Day, ISODate, mondayOf, toISO, WEEK } from '@/lib/calendar';
import { ALL_ON, Notify } from '@/lib/reminders';
import { type Aim, type Done, readAim, readDone } from '@/lib/aim';
import { mergeChains } from '@/lib/backup';
import type { Tie } from '@/lib/together';
import { addLeave, ALWAYS, dropLeave, type Leave, readLeave, setWorking, withWork } from '@/lib/workdays';
import { Chain, Goal, inOrder, Mark, Seen, startFor, warmWeek, withGoal, yearAt, yearNameOf } from '@/lib/chains';

/** Seçilmeyen alan Google'daki gibi kalır */
export type Profile = { ad?: string; resim?: string };
export type AppState = { version: 1; chains: Chain[]; /** İzinler ve "o gün çalışıyorum" denen tatiller. İş günü zincirlerine her değişiklikte işlenir (withLeave) */ izin: Leave; /** Haftanın cümlesi: pazartesi -> metin. Haftan'da bir kez yazılır, zincirlerin kendi eski cümleleri `lines` içinde durur */ cumleler: Record<ISODate, string>; seen: Seen; sound: boolean; /** Bu cihazda telefon hatırlatması */ reminders: boolean; /** Açık bildirim türleri */ notify: Notify; /** Kendi seçtiği ad ve resim */ profile: Profile; /** Karşılama ekranı geçildi */ entered: boolean };
export const emptyState = (today: Day): AppState => ({
  version: 1,
  chains: [],
  izin: {},
  cumleler: {},
  seen: { year: chainYear(today), sunday: null, comeback: {} },
  sound: true,
  reminders: true,
  notify: ALL_ON,
  profile: {},
  entered: false,
});

export type Draft = { name: string; quit?: boolean; time: string; why: string; title: string; goal: Goal; weeks: number | null; /** Boşsa startFor */ start?: Day; /** Yalnızca iş günleri */ work?: boolean };

export type Action =
  | { type: 'add'; id: string; draft: Draft; today: Day }
  /** today: bu haftanın günüyse uzun aradan sonraki ilk işaret halkayı kısaltır (ortak/donus.js). Eski haftaya sonradan konan işaret kısaltmaz */
  | { type: 'mark'; id: string; day: ISODate; mark: Mark | null; today?: Day }
  | { type: 'next'; id: string; day: ISODate; text: string }
  | { type: 'line'; id: string; week: ISODate; text: string }
  /** "Canım çekti" denen istek geçti */
  | { type: 'wave'; id: string; day: ISODate }
  | { type: 'yearName'; year: number; title: string }
  | { type: 'update'; id: string; patch: Partial<Pick<Chain, 'name' | 'quit' | 'time' | 'why' | 'titles' | 'start'>> }
  | { type: 'goal'; id: string; goal: Goal; today: Day }
  | { type: 'work'; id: string; on: boolean; today: Day }
  | { type: 'leave'; from: Day; to: Day; /** false: kaldırılır */ on: boolean }
  /** Resmi tatilde ya da izinli günde çalışıyor */
  | { type: 'working'; day: Day; on: boolean }
  | { type: 'extend'; id: string; weeks: number | null }
  | { type: 'archive'; id: string }
  | { type: 'remove'; id: string }
  /** ids: ekrandaki zincirlerin yeni sırası */
  | { type: 'order'; ids: string[] }
  | { type: 'newYear'; year: number; keep: string[]; title: string }
  /** Haftan bitti: gelecek haftanın gün sayıları ve haftanın cümlesi. asked: "üç haftadır yarım" denen zincirler */
  | { type: 'week'; week: Day; goals: Record<string, Goal>; text: string; asked: string[] }
  | { type: 'weekLine'; week: ISODate; text: string }
  | { type: 'sawComeback'; id: string; today: Day }
  /** "Oturdu" sorusunun yanıtı ya da Düzenle'deki anahtar: on ise artık pazarları sorulur */
  | { type: 'settle'; id: string; on: boolean; today: Day }
  | { type: 'sawMonth'; month: string }
  | { type: 'sound'; on: boolean }
  | { type: 'reminders'; on: boolean }
  | { type: 'notify'; kind: keyof Notify; on: boolean }
  | { type: 'together'; id: string; tie: Tie | null }
  | { type: 'aim'; id: string; aim: Aim | null }
  | { type: 'did'; id: string; key: string; done: Done }
  | { type: 'sawAim'; id: string; key: string }
  | { type: 'profile'; profile: Profile }
  | { type: 'enter' }
  | { type: 'tip'; id: string }
  | { type: 'restore'; chains: Chain[]; izin?: Leave; cumleler?: Record<ISODate, string> }
  /** Girişsiz kullanılan yan uygulamadan gelenler (ortak/yerel.js): yeni zincir, başlangıcı, işaretler (0 kaldırır), yarına bir satır */
  | { type: 'sister'; ac?: Chain; bas?: { id: string; start: ISODate }; giden?: Record<string, Record<ISODate, 0 | 1>>; satir?: { id: string; gun: ISODate; metin: string } }
  | { type: 'merge'; marks: { id: string; day: ISODate }[] };

const edit = (s: AppState, id: string, change: (c: Chain) => Chain): AppState => ({ ...s, chains: s.chains.map((c) => (c.id === id ? change(c) : c)) });
/** Yılın adı: yalnız yıllık zincirde, ad verildiyse */
const named = (weeks: Chain['weeks'], year: number, title: string): Record<string, string> => (!weeks && title ? { [String(year)]: title } : {});
const without = <T,>(map: Record<string, T>, key: string) => {
  const { [key]: _gone, ...rest } = map;
  return rest;
};

/** İzinler hesapta tek yerdedir, zincirler okurken yanlarında bulsun diye buradan işlenir. Değişmeyen zincir aynı nesne kalır */
export const withLeave = (s: AppState): AppState => {
  const chains = s.chains.map((c) => {
    if (c.is ? c.izin === s.izin : !('izin' in c)) return c;
    const { izin: _old, ...rest } = c;
    return c.is ? { ...rest, izin: s.izin } : rest;
  });
  return chains.every((c, i) => c === s.chains[i]) ? s : { ...s, chains };
};

export const reduce = (s: AppState, a: Action): AppState => withLeave(step(s, a));
const step = (s: AppState, a: Action): AppState => {
  switch (a.type) {
    case 'add': {
      const d = a.draft;
      const start = d.start ?? startFor(a.today, d.weeks);
      const chain: Chain = {
        id: a.id,
        name: d.name.trim(),
        ...(d.quit ? { quit: true } : null),
        time: d.time,
        why: d.why.trim(),
        titles: named(d.weeks, yearAt({ start: toISO(start), weeks: d.weeks }, start), d.title.trim() || yearNameOf(s.chains, yearAt({ start: toISO(start), weeks: d.weeks }, start))),
        goal: d.goal,
        start: toISO(start),
        ...(d.work ? { is: { [ALWAYS]: 1 as const } } : null),
        weeks: d.weeks,
        days: {},
        notes: {},
        next: {},
        lines: {},
        archived: false,
      };
      return { ...s, chains: [...s.chains, chain] };
    }
    case 'mark':
      return edit(s, a.id, (c) => isaretle(c, { [a.day]: a.mark }, (t) => a.today !== undefined && mondayOf(t) === mondayOf(a.today)));
    case 'next':
      return edit(s, a.id, (c) => ({ ...c, next: a.text.trim() ? { [a.day]: a.text.trim() } : without(c.next, a.day) }));
    case 'line':
      return edit(s, a.id, (c) => ({ ...c, lines: a.text.trim() ? { ...c.lines, [a.week]: a.text.trim() } : without(c.lines, a.week) }));
    case 'wave':
      return edit(s, a.id, (c) => ({ ...c, waves: { ...c.waves, [a.day]: (c.waves?.[a.day] ?? 0) + 1 } }));
    case 'yearName':
      return { ...s, chains: s.chains.map((c) => (c.weeks ? c : { ...c, titles: a.title.trim() ? { ...c.titles, [String(a.year)]: a.title.trim() } : without(c.titles, String(a.year)) })) };
    case 'update':
      return edit(s, a.id, (c) => ({ ...c, ...a.patch }));
    case 'goal':
      return edit(s, a.id, (c) => withGoal(c, a.goal, a.today));
    case 'work':
      return edit(s, a.id, (c) => withWork(c, a.on, a.today));
    case 'leave':
      return { ...s, izin: (a.on ? addLeave : dropLeave)(s.izin, a.from, a.to) };
    case 'working':
      return { ...s, izin: setWorking(s.izin, a.day, a.on) };
    case 'extend':
      return edit(s, a.id, (c) => ({ ...c, weeks: a.weeks, archived: false }));
    case 'archive':
      return edit(s, a.id, (c) => ({ ...c, archived: true }));
    case 'remove':
      return { ...s, chains: s.chains.filter((c) => c.id !== a.id) };
    case 'order': {
      const at = new Map(a.ids.map((id, i) => [id, i + 1]));
      return { ...s, chains: inOrder(s.chains.map((c) => (at.has(c.id) ? { ...c, sira: at.get(c.id)! } : c))) };
    }
    case 'newYear':
      return {
        ...s,
        seen: { ...s.seen, year: a.year },
        chains: s.chains.map((c) => {
          if (c.weeks || c.archived) return c;
          if (!a.keep.includes(c.id)) return { ...c, archived: true };
          return a.title.trim() ? { ...c, titles: { ...c.titles, [String(a.year)]: a.title.trim() } } : c;
        }),
      };
    case 'weekLine':
      return { ...s, cumleler: a.text.trim() ? { ...s.cumleler, [a.week]: a.text.trim() } : without(s.cumleler, a.week) };
    case 'week': {
      const done = step(s, { type: 'weekLine', week: toISO(a.week), text: a.text });
      const easier = Object.fromEntries(a.asked.map((id) => [id, toISO(a.week + 6 * DAY)]));
      const seen = { ...done.seen, sunday: toISO(a.week), ...(a.asked.length ? { easier: { ...done.seen.easier, ...easier } } : null) };
      // Yeni gün sayısı biten haftaya değil, ondan sonrakine işler
      return { ...done, seen, chains: done.chains.map((c) => (a.goals[c.id] ? withGoal(c, a.goals[c.id], a.week + WEEK) : c)) };
    }
    case 'sawMonth':
      return { ...s, seen: { ...s.seen, month: a.month } };
    case 'sawComeback':
      return { ...s, seen: { ...s.seen, comeback: { ...s.seen.comeback, [a.id]: toISO(a.today) } } };
    case 'settle': {
      const seen = { ...s.seen, oturdu: { ...s.seen.oturdu, [a.id]: toISO(a.today) } };
      return edit({ ...s, seen }, a.id, ({ oturdu: _old, ...c }) => (a.on ? { ...c, oturdu: toISO(a.today) } : c));
    }
    case 'sound':
      return { ...s, sound: a.on };
    case 'reminders':
      return { ...s, reminders: a.on };
    case 'notify':
      return { ...s, notify: { ...s.notify, [a.kind]: a.on } };
    case 'together':
      // Birlikte yürüyen zincir her gün sorulur, arkadaş bekler
      return edit(s, a.id, ({ ortak: _old, ...c }) => {
        if (!a.tie) return c;
        const { oturdu: _settled, ...open } = c;
        return { ...open, ortak: a.tie };
      });
    case 'aim':
      return edit(s, a.id, ({ uc: _old, ...c }) => (a.aim ? { ...c, uc: a.aim } : c));
    case 'did':
      return edit(s, a.id, ({ uc, ...c }) => ({ ...c, ...(uc && uc.id !== a.key ? { uc } : null), yapilan: { ...c.yapilan, [a.key]: a.done } }));
    case 'sawAim':
      return edit(s, a.id, (c) => ({ ...c, ucGordu: a.key }));
    case 'profile':
      return { ...s, profile: a.profile };
    case 'tip':
      return { ...s, seen: { ...s.seen, tips: { ...s.seen.tips, [a.id]: 1 } } };
    case 'enter':
      return { ...s, entered: true };
    case 'restore':
      return { ...s, chains: inOrder(mergeChains(s.chains, a.chains)), izin: { ...readLeave(a.izin), ...s.izin }, cumleler: { ...readLines(a.cumleler), ...s.cumleler }, entered: true };
    case 'sister': {
      let next = s;
      if (a.ac && !s.chains.some((c) => c.id === a.ac!.id)) next = { ...next, chains: [...next.chains, a.ac] };
      if (a.bas) next = edit(next, a.bas.id, (c) => ({ ...c, start: a.bas!.start }));
      for (const [id, days] of Object.entries(a.giden ?? {}))
        next = edit(next, id, (c) => isaretle(c, days));
      if (a.satir) next = step(next, { type: 'next', id: a.satir.id, day: a.satir.gun, text: a.satir.metin });
      return next;
    }
    case 'merge': {
      // Widget ve bildirimden gelen işaretler. Var olan işaretin üstüne yazılmaz.
      const fresh = a.marks.filter((m) => s.chains.some((c) => c.id === m.id && !c.days[m.day]));
      return fresh.reduce((acc, m) => edit(acc, m.id, (c) => isaretle(c, { [m.day]: 1 })), s);
    }
  }
};

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
/** Haftanın cümleleri. Bozuk olan atlanır */
export const readLines = (v: unknown): Record<ISODate, string> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, t]) => isDay(k) && typeof t === 'string' && !!t));
/** Günü ya da yılı anahtar, yazısı değer olan alan. Yazı olmayan değer ekranı düşürürdü, atlanır */
const texts = (v: unknown, key: (k: string) => boolean): Record<string, string> => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).filter(([k, t]) => key(k) && typeof t === 'string' && !!t));
const isYear = (k: string) => /^\d{4}$/.test(k);
const isGoal = (v: unknown): v is Goal => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 7;
/** Eksik ya da bozuk alanı tamamlar ki tek bozuk zincir uygulamayı açılmaz hâle getirmesin */
const whole = (c: Chain, today: Day): Chain => {
  const days = c.days && typeof c.days === 'object' ? c.days : {};
  const kept = Object.keys(days).filter(isDay).sort();
  const past = Object.fromEntries(Object.entries(c.past && typeof c.past === 'object' ? c.past : {}).filter(([k, v]) => isDay(k) && isGoal(v))) as Record<ISODate, Goal>;
  const { past: _past, uc: _uc, yapilan: _did, ...rest } = c;
  const uc = readAim(c.uc);
  const did = readDone(c.yapilan);
  return {
    ...rest,
    name: typeof c.name === 'string' && c.name.trim() ? c.name : iki('Zincirim', 'My chain'),
    start: isDay(c.start) ? c.start : (kept[0] ?? toISO(today)),
    goal: isGoal(c.goal) ? c.goal : 4,
    time: typeof c.time === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(c.time) ? c.time : '20:00',
    why: typeof c.why === 'string' ? c.why : '',
    weeks: Number.isInteger(c.weeks) && c.weeks! > 0 ? c.weeks : null,
    archived: c.archived === true,
    days: Object.fromEntries(kept.map((k) => [k, days[k]])),
    notes: texts(c.notes, isDay),
    next: texts(c.next, isDay),
    lines: texts(c.lines, isDay),
    titles: texts(c.titles, isYear),
    ...(Object.keys(past).length ? { past } : null),
    ...(uc ? { uc } : null),
    ...(Object.keys(did).length ? { yapilan: did } : null),
  };
};

/** Eski kayıtta "küçük hali", "neyin ardından" ve "söz ver" vardı. Küçük hali de günden sayılırdı, öyle kalır. */
const tidy = (c: Chain): Chain => {
  const { tiny: _tiny, cue: _cue, vow: _vow, quit, ...rest } = c as Chain & { tiny?: string; cue?: string; vow?: string };
  // Yılın son haftasında başlayan zincirin adı eskiden biten yıla yazılırdı
  const warm = typeof c.start === 'string' ? warmWeek(c) : null;
  const titles = { ...c.titles };
  if (warm !== null) {
    const [last, next] = [String(chainYear(warm)), String(chainYear(warm) + 1)];
    if (titles[last] && !titles[next]) titles[next] = titles[last];
    delete titles[last];
  }
  // Bozuk iş günü kaydı zinciri haftanın her gününe döndürür, silmez
  const is = Object.fromEntries(Object.entries(rest.is && typeof rest.is === 'object' ? rest.is : {}).filter(([k, v]) => isDay(k) && (v === 0 || v === 1)));
  if (Object.keys(is).length) rest.is = is;
  else delete rest.is;
  const waves = Object.fromEntries(Object.entries(rest.waves && typeof rest.waves === 'object' ? rest.waves : {}).filter(([k, v]) => isDay(k) && Number.isInteger(v) && v > 0));
  if (Object.keys(waves).length) rest.waves = waves;
  else delete rest.waves;
  if (!isDay(rest.oturdu)) delete rest.oturdu;
  const donus = donusOku(rest.donus, c.days ?? {});
  if (Object.keys(donus).length) rest.donus = donus;
  else delete rest.donus;
  return { ...rest, ...(quit ? { quit } : null), days: Object.fromEntries(Object.keys(c.days ?? {}).map((k) => [k, 1])), notes: c.notes ?? {}, next: c.next ?? {}, lines: c.lines ?? {}, titles };
};

/** Kayıt bozuksa ya da alan eksikse uygulama açılmaya devam eder */
export const restore = (raw: string | null, today: Day): AppState => {
  const base = emptyState(today);
  if (!raw) return base;
  try {
    const p = JSON.parse(raw) as Partial<AppState>;
    if (p.version !== 1 || !Array.isArray(p.chains)) return base;
    const chains = p.chains.filter((c) => typeof c?.id === 'string' && !!c.id).map((c) => whole(c, today)).map(tidy);
    // Zincir yokken yıl değiştiyse soru sorma
    const year = chains.some((c) => !c.weeks && !c.archived) ? (p.seen?.year ?? base.seen.year) : base.seen.year;
    return withLeave({ ...base, ...p, izin: readLeave(p.izin), cumleler: readLines(p.cumleler), notify: { daily: p.notify?.daily ?? base.notify.daily, weekly: p.notify?.weekly ?? base.notify.weekly, friends: p.notify?.friends ?? base.notify.friends }, seen: { ...base.seen, ...p.seen, year }, profile: { ...(typeof p.profile?.ad === 'string' && { ad: p.profile.ad }), ...(typeof p.profile?.resim === 'string' && { resim: p.profile.resim }) }, chains });
  } catch {
    return base;
  }
};
