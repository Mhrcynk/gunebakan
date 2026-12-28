import { atLocalTime, DAY, Day, mondayOf, toDay, toISO, weekday } from './calendar';
import { Chain, countIn, endOf, goalOf, lastDay } from './chains';

/** Günde tek bildirim. Kaç zincir olursa olsun en çok ihtiyacı olan seçilir. */
export type Reminder = { chainId: string; day: string; at: Date; kind: 'cue' | 'risk' | 'comeback'; title: string; body: string };

const ASK: Record<string, string> = {
  'Kahveden sonra': 'Kahveni aldın mı?',
  'İşten dönünce': 'Eve geldin mi?',
  'Yemekten sonra': 'Yemek bitti mi?',
  'Yatmadan önce': 'Yatmadan bir dakikan var mı?',
};
const HORIZON = 14;
const AWAY_AFTER = 7;

export const planReminders = (chains: Chain[], now: Date, today: Day): Reminder[] => {
  const out: Reminder[] = [];
  for (let i = 0; i < HORIZON; i++) {
    const day = today + i * DAY;
    // Bir haftadır açılmadıysa ısrar etme: yalnızca pazartesi hatırlat
    if (i > AWAY_AFTER && weekday(day) !== 0) continue;
    const week = mondayOf(day);
    const daysLeft = 7 - weekday(day);
    const open = chains
      .filter((c) => !c.archived && toDay(c.start) <= day && endOf(c) > day && !c.days[toISO(day)])
      .map((c) => ({ c, need: goalOf(c, week) - countIn(c, week), at: atLocalTime(day, c.time) }))
      .filter((o) => o.need > 0 && o.at.getTime() > now.getTime());
    if (!open.length) continue;
    const slack = (o: (typeof open)[number]) => (o.c.goal === 7 ? 3 : Math.max(0, daysLeft - o.need));
    const urgent = open.filter((o) => daysLeft >= o.need && slack(o) <= 1).sort((a, b) => slack(a) - slack(b) || +a.at - +b.at)[0];
    const sorted = [...open].sort((a, b) => +a.at - +b.at);
    const pick = urgent ?? sorted[Math.floor(day / DAY) % sorted.length];
    const last = lastDay(pick.c, day);
    const away = last !== null && day - last > 5 * DAY;
    const kind = away ? 'comeback' : urgent ? 'risk' : 'cue';
    out.push({
      chainId: pick.c.id,
      day: toISO(day),
      at: pick.at,
      kind,
      title: kind === 'comeback' ? 'Sıradaki halka seni bekliyor' : kind === 'risk' ? `Halkana ${pick.need} gün kaldı` : (ASK[pick.c.cue] ?? 'Vakti geldi mi?'),
      body:
        kind === 'comeback'
          ? `${pick.c.name}. ${pick.c.tiny ? `${pick.c.tiny} da olur.` : 'Azı da olur.'}`
          : kind === 'risk'
            ? `${pick.c.name}. ${daysLeft === pick.need ? 'Bugün dahil her gün gerekli.' : 'Bir gün payın var.'}`
            : `${pick.c.name} seni bekliyor.`,
    });
  }
  return out;
};
