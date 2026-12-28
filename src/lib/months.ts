import { Day, monthOf, MONTHS } from './calendar';

/** Aylar görünümü: her ay bir satır, halkalar soldan sağa okunur */
export type MonthRow = { key: string; label: string; weeks: Day[] };
export const COLUMNS = 5;

export const monthRows = (weeks: Day[]): MonthRow[] => {
  const rows: MonthRow[] = [];
  let last = -1;
  weeks.forEach((w) => {
    const m = monthOf(w);
    if (m !== last) rows.push({ key: String(w), label: MONTHS[m], weeks: [] });
    last = m;
    rows[rows.length - 1].weeks.push(w);
  });
  return rows;
};

/** Haftanın bulunduğu satır. Yoksa ilk satır. */
export const rowOf = (rows: MonthRow[], week: Day): number => Math.max(0, rows.findIndex((r) => r.weeks.includes(week)));
