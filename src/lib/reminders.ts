import { atLocalTime, DAY, Day, mondayOf, toDay, toISO, WEEK, weekday } from './calendar';
import { readAim } from './aim';
import { Chain, countIn, endOf, goalOf, isClosed, lastDay, lineFor } from './chains';

export type Kind = 'day' | 'risk' | 'comeback' | 'weekly' | 'aim';
/** Günde en çok bir hatırlatma (daily), pazar akşamı bir de özet (summary). Zincirin ucundakinin günü gelince o sabah bir kez (aim) */
export type Slot = 'daily' | 'summary' | 'aim';
export type Reminder = { chainId: string; day: string; at: Date; slot: Slot; kind: Kind; /** Bırakma zinciri: düğmede "Uzak durdum" yazar */ quit?: boolean; /** Zincirin ucundakinin kimliği */ aim?: string; title: string; body: string };

/** Kullanıcının açıp kapattığı türler */
export type Notify = { daily: boolean; weekly: boolean; /** Arkadaş haberleri: yalnızca tarayıcıda, sunucudan gelir (friendNews.ts) */ friends: boolean };
export const ALL_ON: Notify = { daily: true, weekly: true, friends: true };

const HORIZON = 14;
const AWAY_AFTER = 7;
const EVENING = '20:00';
export const MORNING = '09:00';

const running = (chains: Chain[], day: Day) => chains.filter((c) => !c.archived && toDay(c.start) <= day && endOf(c) > day);

/** Gün hatırlatması. Kaç zincir olursa olsun en çok ihtiyacı olan seçilir. */
export const planReminders = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON): Reminder[] => {
  const out: Reminder[] = [];
  if (!notify.daily) return out;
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
    const pick = urgent ?? sorted[Math.floor(day / DAY) % sorted.length];
    const last = lastDay(pick.c, day);
    const away = last !== null && day - last > 5 * DAY;
    const kind = away ? 'comeback' : pick === urgent ? 'risk' : 'day';
    const own = lineFor(pick.c, day);
    out.push({
      chainId: pick.c.id,
      day: toISO(day),
      at: pick.at,
      slot: 'daily',
      kind,
      ...(pick.c.quit ? { quit: true } : null),
      title: kind === 'comeback' ? 'Sıradaki halka seni bekliyor' : kind === 'risk' ? `Halkana ${pick.need} gün kaldı` : pick.c.quit ? 'Bugün uzak durabildin mi?' : 'Bugün yaptın mı?',
      // Kendine bıraktığın satır varsa en iyi hatırlatma odur
      body: own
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

/** Pazar akşamı haftanın özeti */
export const planSummaries = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON, horizon = 62): Reminder[] => {
  const out: Reminder[] = [];
  if (!notify.weekly) return out;
  for (let day = mondayOf(today) + 6 * DAY; day < today + horizon * DAY; day += WEEK) {
    const live = running(chains, day);
    const at = atLocalTime(day, EVENING);
    if (!live.length || at <= now) continue;
    const week = mondayOf(day);
    const done = live.filter((c) => isClosed(c, week)).length;
    const one = live.length === 1 ? live[0] : null;
    // Süreli zincirin son pazarıysa yeni halka gelmez
    const more = live.some((c) => endOf(c) > day + DAY);
    const tail = !more ? '' : one ? ' Yarın yeni halka.' : ' Yarın yeni halkalar.';
    out.push({
      chainId: '',
      day: toISO(day),
      at,
      slot: 'summary',
      kind: 'weekly',
      title: done === live.length ? 'Bu haftanın halkaları kapandı' : 'Hafta batıyor',
      body: one ? (done ? `${one.name} tamam.${tail}` : `${one.name} bu hafta ${countIn(one, week)} gün.${tail}`) : `${live.length} zincirden ${done} tanesinin halkası kapandı.${tail}`,
    });
  }
  return out;
};

/** Zincirin ucundakinin günü: o sabah tek hatırlatma. Birlikte yürüyenin haberi ortak kayıttan gelir (friendNews.ts). Biten zincirin günü de gelir */
export const planAims = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON): Reminder[] =>
  chains.flatMap((c): Reminder[] => {
    const aim = c.ortak?.kod ? null : readAim(c.uc);
    if (!notify.daily || !aim?.gun || toDay(aim.gun) < today) return [];
    const at = atLocalTime(toDay(aim.gun), MORNING);
    return at <= now ? [] : [{ chainId: c.id, day: aim.gun, at, slot: 'aim', kind: 'aim', aim: aim.id, ...aimWords(aim.ad, c.name) }];
  });
export const aimWords = (ad: string, name: string) => ({ title: `Bugün: ${ad}`, body: `${name} zincirinin ucundaki gün geldi.` });

export const planAll = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON) =>
  [...planReminders(chains, now, today, notify), ...planSummaries(chains, now, today, notify), ...planAims(chains, now, today, notify)].sort((a, b) => +a.at - +b.at);
