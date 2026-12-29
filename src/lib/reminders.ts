import { atLocalTime, chainYear, DAY, Day, monthOf, MONTHS, mondayOf, toDay, toISO, WEEK, weekday, weeksOfYear } from './calendar';
import { Chain, countIn, endOf, goalOf, isClosed, isVowed, lastDay, lineFor } from './chains';

export type Kind = 'day' | 'risk' | 'comeback' | 'finish' | 'weekly' | 'monthly' | 'yearly';
/** Günde en çok bir hatırlatma (daily), özel günlerde bir de özet (summary) */
export type Slot = 'daily' | 'summary';
export type Reminder = { chainId: string; day: string; at: Date; slot: Slot; kind: Kind; /** Bırakma zinciri: düğmede "Uzak durdum" yazar */ quit?: boolean; title: string; body: string };

/** Kullanıcının açıp kapattığı türler */
export type Notify = { daily: boolean; comeback: boolean; weekly: boolean; monthly: boolean; yearly: boolean; finish: boolean };
export const ALL_ON: Notify = { daily: true, comeback: true, weekly: true, monthly: true, yearly: true, finish: true };

const HORIZON = 14;
const AWAY_AFTER = 7;
const EVENING = '20:00';

const running = (chains: Chain[], day: Day) => chains.filter((c) => !c.archived && toDay(c.start) <= day && endOf(c) > day);

/** Gün hatırlatması. Kaç zincir olursa olsun en çok ihtiyacı olan seçilir. */
export const planReminders = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON): Reminder[] => {
  const out: Reminder[] = [];
  const touched = Math.max(...chains.map((c) => Math.max(lastDay(c, today + DAY) ?? 0, Math.min(today, toDay(c.start)))), 0);
  for (let i = 0; i < HORIZON; i++) {
    const day = today + i * DAY;
    // Bir haftadır işaret yoksa ısrar etme: yalnızca pazartesi hatırlat
    if (day - touched > AWAY_AFTER * DAY && weekday(day) !== 0) continue;
    const week = mondayOf(day);
    const daysLeft = 7 - weekday(day);
    const open = running(chains, day)
      .filter((c) => !c.days[toISO(day)])
      .map((c) => ({ c, need: goalOf(c, week) - countIn(c, week), at: atLocalTime(day, c.time) }))
      .filter((o) => o.need > 0 && o.at.getTime() > now.getTime());
    if (!open.length) continue;
    const slack = (o: (typeof open)[number]) => (o.c.goal === 7 ? 3 : Math.max(0, daysLeft - o.need));
    const urgent = open.filter((o) => daysLeft >= o.need && slack(o) <= 1).sort((a, b) => slack(a) - slack(b) || +a.at - +b.at)[0];
    const sorted = [...open].sort((a, b) => +a.at - +b.at);
    // Söz verilen zincir öne geçer
    const vowed = sorted.find((o) => isVowed(o.c, day));
    const pick = vowed ?? urgent ?? sorted[Math.floor(day / DAY) % sorted.length];
    const last = lastDay(pick.c, day);
    const away = last !== null && day - last > 5 * DAY;
    const kind = away ? 'comeback' : pick === urgent ? 'risk' : 'day';
    const own = lineFor(pick.c, day);
    if (!(kind === 'comeback' ? notify.comeback : notify.daily)) continue;
    out.push({
      chainId: pick.c.id,
      day: toISO(day),
      at: pick.at,
      slot: 'daily',
      kind,
      ...(pick.c.quit ? { quit: true } : null),
      title: kind === 'comeback' ? 'Sıradaki halka seni bekliyor' : kind === 'risk' ? `Halkana ${pick.need} gün kaldı` : pick.c.quit ? 'Bugün uzak durabildin mi?' : 'Bugün yaptın mı?',
      // Kendine bıraktığın satır varsa en iyi hatırlatma odur
      body: vowed
        ? `${pick.c.name}: bugün söz vermiştin.${own ? ` ${own}` : ''}`
        : own
        ? `${pick.c.name}: ${own}`
        : kind === 'comeback'
          ? `${pick.c.name}. Bugün yeniden başlayabilirsin.`
          : kind === 'risk'
            ? `${pick.c.name}. ${daysLeft === pick.need ? 'Bugün dahil her gün gerekli.' : 'Bir gün payın var.'}`
            : `${pick.c.name}. İşaretle, halkana bir parça eklensin.`,
    });
  }
  return out;
};

/** [from, to) arasında işaretli gün ve kapanan halka sayısı */
const sum = (chains: Chain[], from: Day, to: Day) => {
  let days = 0;
  let rings = 0;
  for (const c of chains) {
    for (const k in c.days) if (toDay(k) >= from && toDay(k) < to) days++;
    // Ay ortasına denk gelen halka, bittiği ayın sayılır
    for (let w = mondayOf(from); w + WEEK <= to + 6 * DAY; w += WEEK) if (w + 6 * DAY >= from && w + 6 * DAY < to && isClosed(c, w) && countIn(c, w)) rings++;
  }
  return { days, rings };
};

/** Haftanın, ayın ve yılın kapanışı ile biten zincirler. Aynı güne denk gelenlerden en önemlisi kalır. */
export const planSummaries = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON, horizon = 62): Reminder[] => {
  const out: Reminder[] = [];
  const own = chains.filter((c) => !c.archived);
  for (let i = 0; i < horizon; i++) {
    const day = today + i * DAY;
    const next = day + DAY;
    const live = running(own, day);
    if (!live.length) continue;
    const add = (kind: Kind, title: string, body: string, chainId = '', time = EVENING) => {
      const at = atLocalTime(day, time);
      if (at > now) out.push({ chainId, day: toISO(day), at, slot: 'summary', kind, title, body });
    };
    const yearly = live.filter((c) => !c.weeks);
    const year = chainYear(day);
    if (notify.yearly && yearly.length && weekday(day) === 0 && chainYear(day - DAY) < year && yearly.some((c) => toDay(c.start) < day)) {
      add('yearly', `${year} zinciri hazır`, 'Yeni halkalar dizildi. Hangi zincirler devam etsin?', '', '09:00');
      continue;
    }
    if (notify.yearly && yearly.length && chainYear(next) > year) {
      const s = sum(yearly, weeksOfYear(year)[0], next);
      add('yearly', `${year} zinciri tamamlandı`, `${s.rings} halka kapandı, ${s.days} gün emek verdin.`);
      continue;
    }
    const ending = live.find((c) => c.weeks && endOf(c) === next);
    if (notify.finish && ending) {
      add('finish', `${ending.name} bugün bitiyor`, 'Sürdürmek ister misin? Yarın karar verebilirsin.', ending.id);
      continue;
    }
    if (notify.monthly && monthOf(next) !== monthOf(day)) {
      const s = sum(own, Date.UTC(new Date(day).getUTCFullYear(), monthOf(day), 1), next);
      add('monthly', `${MONTHS[monthOf(day)]} böyle geçti`, s.days ? `${s.days} gün işaretledin, ${s.rings} halka kapandı.` : 'Bu ay boş kaldı. Yarın yeni bir ay.');
      continue;
    }
    if (notify.weekly && weekday(day) === 6) {
      const week = mondayOf(day);
      const done = live.filter((c) => isClosed(c, week)).length;
      add(
        'weekly',
        done === live.length ? 'Bu haftanın halkaları kapandı' : 'Hafta batıyor',
        live.length === 1 ? (done ? `${live[0].name} tamam. Yarın yeni halka.` : `${live[0].name} bu hafta ${countIn(live[0], week)} gün. Yarın yeni halka.`) : `${live.length} zincirden ${done} tanesinin halkası kapandı. Yarın yeni halkalar.`,
      );
    }
  }
  return out;
};

export const planAll = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON) =>
  [...planReminders(chains, now, today, notify), ...planSummaries(chains, now, today, notify)].sort((a, b) => +a.at - +b.at);
