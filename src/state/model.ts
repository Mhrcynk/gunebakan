import { chainYear, Day, ISODate, mondayOf, toISO } from '@/lib/calendar';
import { ALL_ON, Notify } from '@/lib/reminders';
import { amountOn, Chain, Goal, Mark, Seen, startFor, withGoal } from '@/lib/chains';
import { parseMeasure } from '@/lib/measure';

export type AppState = { version: 1; chains: Chain[]; seen: Seen; sound: boolean; /** Bu cihazda telefon hatırlatması */ reminders: boolean; /** Açık bildirim türleri */ notify: Notify; /** Karşılama ekranı geçildi */ entered: boolean };
export const emptyState = (today: Day): AppState => ({
  version: 1,
  chains: [],
  seen: { year: chainYear(today), sunday: null, comeback: {} },
  sound: true,
  reminders: true,
  notify: ALL_ON,
  entered: false,
});

export type Draft = { name: string; tiny: string; cue: string; time: string; why: string; title: string; goal: Goal; weeks: number | null; /** Boşsa startFor */ start?: Day };

export type Action =
  | { type: 'add'; id: string; draft: Draft; today: Day }
  | { type: 'mark'; id: string; day: ISODate; mark: Mark | null }
  | { type: 'amount'; id: string; day: ISODate; amount: number }
  | { type: 'note'; id: string; day: ISODate; text: string }
  | { type: 'update'; id: string; patch: Partial<Pick<Chain, 'name' | 'tiny' | 'cue' | 'time' | 'why' | 'titles' | 'start'>> }
  | { type: 'goal'; id: string; goal: Goal; today: Day }
  | { type: 'extend'; id: string; weeks: number | null }
  | { type: 'archive'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'newYear'; year: number; keep: string[]; title: string }
  | { type: 'sawSunday'; today: Day }
  | { type: 'sawComeback'; id: string; today: Day }
  | { type: 'sound'; on: boolean }
  | { type: 'reminders'; on: boolean }
  | { type: 'notify'; kind: keyof Notify; on: boolean }
  | { type: 'enter' }
  | { type: 'merge'; marks: { id: string; day: ISODate }[] };

const edit = (s: AppState, id: string, change: (c: Chain) => Chain): AppState => ({ ...s, chains: s.chains.map((c) => (c.id === id ? change(c) : c)) });
const without = <T,>(map: Record<string, T>, key: string) => {
  const { [key]: _gone, ...rest } = map;
  return rest;
};

const setAmount = (c: Chain, day: ISODate, amount: number | null): Chain => {
  if (amount === null && !c.amounts?.[day]) return c;
  const amounts = amount === null ? without(c.amounts ?? {}, day) : { ...c.amounts, [day]: amount };
  const { amounts: _old, ...rest } = c;
  return Object.keys(amounts).length ? { ...rest, amounts } : rest;
};
/** Miktar tamına ya da küçük haline eşitse ayrıca yazılmaz */
const withAmount = (c: Chain, day: ISODate, amount: number): Chain => {
  const full = parseMeasure(c.name);
  if (!full || !(amount > 0)) return c;
  const small = parseMeasure(c.tiny);
  const tiny = !!small && small.unit === full.unit && small.amount === amount;
  return setAmount({ ...c, days: { ...c.days, [day]: tiny ? 2 : 1 } }, day, tiny || amount === full.amount ? null : amount);
};
/** Ölçü değişince (10 sayfadan 20 sayfaya) geçmiş günler yapıldığı gibi kalır */
const remeasure = (old: Chain, next: Chain): Chain => {
  const a = parseMeasure(old.name);
  const b = parseMeasure(next.name);
  if (!a || !b) return next;
  if (a.unit !== b.unit) return Object.keys(next.amounts ?? {}).reduce((c, day) => setAmount(c, day, null), next);
  return Object.keys(old.days).reduce((c, day) => (amountOn(old, day) !== amountOn(next, day) && amountOn(old, day) > 0 ? setAmount(c, day, amountOn(old, day)) : c), next);
};

export const reduce = (s: AppState, a: Action): AppState => {
  switch (a.type) {
    case 'add': {
      const d = a.draft;
      const start = d.start ?? startFor(a.today, d.weeks);
      const chain: Chain = {
        id: a.id,
        name: d.name.trim(),
        tiny: d.tiny.trim(),
        cue: d.cue,
        time: d.time,
        why: d.why.trim(),
        titles: !d.weeks && d.title.trim() ? { [String(chainYear(start))]: d.title.trim() } : {},
        goal: d.goal,
        start: toISO(start),
        weeks: d.weeks,
        days: {},
        notes: {},
        archived: false,
      };
      return { ...s, chains: [...s.chains, chain] };
    }
    case 'mark':
      return edit(s, a.id, (c) => setAmount({ ...c, days: a.mark ? { ...c.days, [a.day]: a.mark } : without(c.days, a.day) }, a.day, null));
    case 'amount':
      return edit(s, a.id, (c) => withAmount(c, a.day, a.amount));
    case 'note':
      return edit(s, a.id, (c) => ({ ...c, notes: a.text.trim() ? { ...c.notes, [a.day]: a.text.trim() } : without(c.notes, a.day) }));
    case 'update':
      return edit(s, a.id, (c) => remeasure(c, { ...c, ...a.patch }));
    case 'goal':
      return edit(s, a.id, (c) => withGoal(c, a.goal, a.today));
    case 'extend':
      return edit(s, a.id, (c) => ({ ...c, weeks: a.weeks, archived: false }));
    case 'archive':
      return edit(s, a.id, (c) => ({ ...c, archived: true }));
    case 'remove':
      return { ...s, chains: s.chains.filter((c) => c.id !== a.id) };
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
    case 'sawSunday':
      return { ...s, seen: { ...s.seen, sunday: toISO(mondayOf(a.today)) } };
    case 'sawComeback':
      return { ...s, seen: { ...s.seen, comeback: { ...s.seen.comeback, [a.id]: toISO(a.today) } } };
    case 'sound':
      return { ...s, sound: a.on };
    case 'reminders':
      return { ...s, reminders: a.on };
    case 'notify':
      return { ...s, notify: { ...s.notify, [a.kind]: a.on } };
    case 'enter':
      return { ...s, entered: true };
    case 'merge': {
      // Widget ve bildirimden gelen işaretler. Var olan işaretin üstüne yazılmaz.
      const fresh = a.marks.filter((m) => s.chains.some((c) => c.id === m.id && !c.days[m.day]));
      return fresh.reduce((acc, m) => edit(acc, m.id, (c) => ({ ...c, days: { ...c.days, [m.day]: 1 } })), s);
    }
  }
};

/** Kayıt bozuksa ya da alan eksikse uygulama açılmaya devam eder */
export const restore = (raw: string | null, today: Day): AppState => {
  const base = emptyState(today);
  if (!raw) return base;
  try {
    const p = JSON.parse(raw) as Partial<AppState>;
    if (p.version !== 1 || !Array.isArray(p.chains)) return base;
    // Zincir yokken yıl değiştiyse soru sorma
    const year = p.chains.some((c) => !c.weeks && !c.archived) ? (p.seen?.year ?? base.seen.year) : base.seen.year;
    return { ...base, ...p, notify: { ...base.notify, ...p.notify }, seen: { ...base.seen, ...p.seen, year }, chains: p.chains.map((c) => ({ ...c, days: c.days ?? {}, notes: c.notes ?? {}, titles: c.titles ?? {} })) };
  } catch {
    return base;
  }
};
