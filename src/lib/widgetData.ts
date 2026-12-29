import { DAY, Day, DAYS_LONG, formatDay, mondayOf, toDay, toISO, weekday } from './calendar';
import { Chain, countIn, daysIn, endOf, goalOf, isVowed, lineFor } from './chains';
import { shortName } from './measure';

export type WidgetRing = { id: string; name: string; n: number; goal: number; /** O hafta işaretlenebilecek gün */ days: number; marked: boolean; /** Kendine bıraktığın satır, yoksa boş */ line: string };
export type WidgetProps = { day: string; title: string; rings: WidgetRing[]; /** Widget'tan işaretlenenler: "zincir|gün" */ marks: string[] };

/** Bugünden sonraki pazartesiye kadar her gün için widget içeriği. En çok ihtiyacı olan zincir öne gelir. */
export const widgetTimeline = (chains: Chain[], today: Day): { day: Day; props: WidgetProps }[] =>
  Array.from({ length: 8 }, (_, i) => {
    const day = today + i * DAY;
    const week = mondayOf(day);
    const rings = chains
      .filter((c) => !c.archived && toDay(c.start) <= day && endOf(c) > day)
      .map((c) => ({ id: c.id, name: shortName(c.name), n: countIn(c, week), goal: goalOf(c, week), days: daysIn(c, week), marked: !!c.days[toISO(day)], line: lineFor(c, day) || (isVowed(c, day) ? 'Bugün söz verdin' : '') }))
      .sort((a, b) => Number(a.marked) - Number(b.marked) || Number(a.n >= a.goal) - Number(b.n >= b.goal) || a.goal - a.n - (b.goal - b.n))
      .slice(0, 4);
    return { day, props: { day: toISO(day), title: `${formatDay(day)} ${DAYS_LONG[weekday(day)]}`, rings, marks: [] } };
  });

export const readMarks = (all: string[]): { id: string; day: string }[] =>
  [...new Set(all)].map((m) => m.split('|')).filter((p) => p.length === 2 && /^\d{4}-\d{2}-\d{2}$/.test(p[1])).map(([id, day]) => ({ id, day }));
