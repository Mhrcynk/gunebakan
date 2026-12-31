import { atLocalTime, DAY, Day, mondayOf, toDay, toISO, WEEK, weekday } from './calendar';
import { readAim } from './aim';
import { Chain, countIn, daysIn, endOf, freeDays, goalOf, isAway, isClosed, lineFor, restsIn, slips } from './chains';
import { ownWord } from './ownWord';
import { andList } from './together';
import { offOf, worksIn } from './workdays';

export type Kind = 'day' | 'risk' | 'comeback' | 'weekly' | 'aim';
/** Her zincir kendi saatinde hatırlatır (daily), aynı saattekiler tek bildirimde birleşir. Pazar akşamı özet (summary). Zincirin ucundakinin günü gelince o sabah bir kez (aim) */
export type Slot = 'daily' | 'summary' | 'aim';
export type Reminder = { /** Birkaç zinciri birden hatırlatıyorsa boş */ chainId: string; day: string; at: Date; slot: Slot; kind: Kind; /** Bırakma zinciri: düğmede "Direndim" yazar */ quit?: boolean; /** Zincirin ucundakinin kimliği */ aim?: string; title: string; body: string };

/** Kullanıcının açıp kapattığı türler */
export type Notify = { daily: boolean; weekly: boolean; /** Arkadaş haberleri: yalnızca tarayıcıda, sunucudan gelir (friendNews.ts) */ friends: boolean };
export const ALL_ON: Notify = { daily: true, weekly: true, friends: true };

const HORIZON = 14;
const EVENING = '20:00';
export const MORNING = '09:00';

/** Halkanın kaçıncı günü olacağı. Yedide biter */
const NTH = ['ilki', 'ikincisi', 'üçüncüsü', 'dördüncüsü', 'beşincisi', 'altıncısı', 'yedincisi'];
const running = (chains: Chain[], day: Day) => chains.filter((c) => !c.archived && toDay(c.start) <= day && endOf(c) > day);

/** Haftanın ilk günü: iş günü zincirinde ilk iş günü */
const opens = (c: Chain, day: Day) => {
  for (let d = mondayOf(day); d < day; d += DAY) if (!offOf(c, d)) return false;
  return true;
};

/** Sıradan günün cümlesi haftanın neresinde olduğunu söyler, her gün aynı şey yazmaz */
const plain = (c: Chain, week: Day, day: Day) => {
  const n = countIn(c, week);
  if (n) return `${n} gün ${c.quit ? 'direndin' : 'oldu'}, bugün ${n + 1 === goalOf(c, week) ? `${c.quit ? 'direnirsen' : 'yaparsan'} halka kapanır` : `${NTH[n]} olur`}.`;
  if (opens(c, day)) return isClosed(c, week - WEEK) ? 'Geçen hafta kapandı. Sıradaki bugün başlıyor.' : 'Yeni halka bugün başlıyor.';
  return 'Bu haftanın ilk parçası bugün olabilir.';
};

/** Gün hatırlatması: halkası açık ve o gün işaretlenmemiş her zincir, kendi saatinde. İş günü zinciri hafta sonu, resmi tatil ve izinde hatırlatmaz */
export const planReminders = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON): Reminder[] => {
  const out: Reminder[] = [];
  if (!notify.daily) return out;
  for (let i = 0; i < HORIZON; i++) {
    const day = today + i * DAY;
    const week = mondayOf(day);
    const open = running(chains, day)
      .filter((c) => !c.days[toISO(day)] && !offOf(c, day))
      .map((c) => ({ c, need: goalOf(c, week) - countIn(c, week), at: atLocalTime(day, c.time), away: isAway(c, day, Math.min(today, toDay(c.start))), own: lineFor(c, day) }))
      // Ara verene ısrar etme: yalnızca haftanın ilk günü hatırlat
      .filter((o) => o.need > 0 && o.at.getTime() > now.getTime() && (!o.away || opens(o.c, day)));
    for (const time of [...new Set(open.map((o) => +o.at))].sort((a, b) => a - b)) {
      const same = open.filter((o) => +o.at === time);
      const base = { day: toISO(day), at: same[0].at, slot: 'daily' as const };
      if (same.length > 1) {
        const own = same.some((o) => o.own);
        out.push({ ...base, chainId: '', kind: 'day', title: `${same.length} zincirin bugünü bekliyor`, body: own ? same.map((o) => (o.own ? `${o.c.name}: ${o.own}` : o.c.name)).join('\n') : `${andList(same.map((o) => o.c.name))}.` });
        continue;
      }
      const { c, need, away, own } = same[0];
      const slipped = slips(c, week, day);
      const daysLeft = freeDays(c, week, day);
      const every = worksIn(c, week) ? goalOf(c, week) === daysIn(c, week) : c.goal === 7;
      // Her gün hedefinde "her gün gerekli" demek her gün sıkıştırmak olur
      // Hiç işaret yoksa dönülecek bir şey de yoktur
      const kind = away && isAway(c, day) ? 'comeback' : !every && !slipped && daysLeft - need <= 1 ? 'risk' : 'day';
      // Zor anda en iyi söz kendi yazdığıdır (ownWord.ts)
      const word = kind === 'comeback' || kind === 'risk' || slipped ? ownWord(c, day) : null;
      const said = word ? `“${word.text}”` : '';
      out.push({
        ...base,
        chainId: c.id,
        kind,
        ...(c.quit ? { quit: true } : null),
        title: own ? c.name : kind === 'comeback' ? 'Sıradaki halka seni bekliyor' : kind === 'risk' ? `Halkana ${need} gün kaldı` : c.name,
        // Kendine bıraktığın satır varsa en iyi hatırlatma odur
        body: own
          ? own
          : kind === 'comeback'
            ? `${c.name}. ${said || 'Bugün yeniden başlayabilirsin.'}`
            : kind === 'risk'
              ? `${c.name}. ${said || (daysLeft > need ? 'Bir gün payın var.' : need === 1 ? `Bugün ${c.quit ? 'direnirsen' : 'yaparsan'} kapanır.` : 'Bugün dahil her gün gerekli.')}`
              : slipped
                ? (word ? `Bugün de sayılır. ${said}` : 'Halka yarım kalsa da bugün sayılır.')
                : plain(c, week, day),
      });
    }
  }
  return out;
};

/** Pazar akşamı haftanın özeti */
export const planSummaries = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON, horizon = 62): Reminder[] => {
  const out: Reminder[] = [];
  if (!notify.weekly) return out;
  for (let day = mondayOf(today) + 6 * DAY; day < today + horizon * DAY; day += WEEK) {
    const week = mondayOf(day);
    // Bütün hafta izinli olan zincir özete girmez, hepsi izinliyse özet de gelmez
    const live = running(chains, day).filter((c) => !restsIn(c, week));
    const at = atLocalTime(day, EVENING);
    if (!live.length || at <= now) continue;
    const done = live.filter((c) => isClosed(c, week)).length;
    const one = live.length === 1 ? live[0] : null;
    const n = live.reduce((sum, c) => sum + countIn(c, week), 0);
    // Süreli zincirin son pazarıysa yeni halka gelmez
    const more = live.some((c) => endOf(c) > day + DAY && !restsIn(c, week + WEEK));
    const fresh = one ? 'Yarın yeni halka' : 'Yarın yeni halkalar';
    const tail = more ? ` ${fresh}.` : '';
    const open = one && !one.days[toISO(day)] && !offOf(one, day);
    // Önce yapılan söylenir, eksik kalan değil
    const [title, body] =
      done === live.length ? [`Bu haftanın ${one ? 'halkası' : 'halkaları'} kapandı`, one ? `${one.name} tamam.${tail}` : `${live.length} zincirde toplam ${n} gün.${tail}`]
      : !n ? [more ? fresh : 'Haftan bitiyor', one ? `${one.name} bu hafta boş kaldı, öyle kalsın.` : 'Bu hafta boş kaldı, öyle kalsın.']
      : one ? [`Bu hafta ${n} gün`, `${one.name}.${open ? (slips(one, week, day) ? ' Bugün de sayılır.' : ` Bugün de ${one.quit ? 'direnirsen' : 'yaparsan'} halka kapanır.`) : ''}${open && !slips(one, week, day) ? '' : tail}`]
      : [done ? `${done} halkan kapandı` : `Bu hafta ${n} gün`, `${live.length} zincirde toplam ${n} gün.${tail}`];
    out.push({ chainId: '', day: toISO(day), at, slot: 'summary', kind: 'weekly', title, body });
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
