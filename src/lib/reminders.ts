import { cogul, iki } from '../../ortak/dil';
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
  const last = n + 1 === goalOf(c, week);
  if (n)
    return iki(
      `${n} gün ${c.quit ? 'direndin' : 'oldu'}, bugün ${last ? `${c.quit ? 'direnirsen' : 'yaparsan'} halka kapanır` : `${NTH[n]} olur`}.`,
      `${cogul(n, 'day')} ${c.quit ? 'resisted' : 'done'}, today ${last ? 'closes the ring' : `makes ${n + 1}`}.`,
    );
  if (opens(c, day)) return isClosed(c, week - WEEK) ? iki('Geçen hafta kapandı. Sıradaki bugün başlıyor.', 'Last week closed. The next ring starts today.') : iki('Yeni halka bugün başlıyor.', 'A new ring starts today.');
  return iki('Bu haftanın ilk parçası bugün olabilir.', 'Today could be the first piece of this week.');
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
        out.push({ ...base, chainId: '', kind: 'day', title: iki(`${same.length} zincirin bugünü bekliyor`, `${same.length} chains are waiting for today`), body: own ? same.map((o) => (o.own ? `${o.c.name}: ${o.own}` : o.c.name)).join('\n') : `${andList(same.map((o) => o.c.name))}.` });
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
        title: own ? c.name : kind === 'comeback' ? iki('Sıradaki halka seni bekliyor', 'The next ring is waiting for you') : kind === 'risk' ? iki(`Halkana ${need} gün kaldı`, `${cogul(need, 'day')} left for your ring`) : c.name,
        // Kendine bıraktığın satır varsa en iyi hatırlatma odur
        body: own
          ? own
          : kind === 'comeback'
            ? `${c.name}. ${said || iki('Bugün yeniden başlayabilirsin.', 'You can start again today.')}`
            : kind === 'risk'
              ? `${c.name}. ${said || (daysLeft > need ? iki('Bir gün payın var.', 'You have one day to spare.') : need === 1 ? iki(`Bugün ${c.quit ? 'direnirsen' : 'yaparsan'} kapanır.`, c.quit ? 'Resist today and it closes.' : 'Do it today and it closes.') : iki('Bugün dahil her gün gerekli.', 'It needs every day, starting today.'))}`
              : slipped
                ? (word ? iki(`Bugün de sayılır. ${said}`, `Today still counts. ${said}`) : iki('Halka yarım kalsa da bugün sayılır.', 'The ring won’t close, but today still counts.'))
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
    const fresh = one ? iki('Yarın yeni halka', 'New ring tomorrow') : iki('Yarın yeni halkalar', 'New rings tomorrow');
    const tail = more ? ` ${fresh}.` : '';
    const total = iki(`${live.length} zincirde toplam ${n} gün.${tail}`, `${cogul(n, 'day')} across ${live.length} chains.${tail}`);
    const week1 = iki(`Bu hafta ${n} gün`, `${cogul(n, 'day')} this week`);
    const open = one && !one.days[toISO(day)] && !offOf(one, day);
    // Önce yapılan söylenir, eksik kalan değil
    const [title, body] =
      done === live.length ? [iki(`Bu haftanın ${one ? 'halkası' : 'halkaları'} kapandı`, one ? 'This week’s ring closed' : 'This week’s rings closed'), one ? iki(`${one.name} tamam.${tail}`, `${one.name}: done.${tail}`) : total]
      : !n ? [more ? fresh : iki('Haftan bitiyor', 'Your week is ending'), one ? iki(`${one.name} bu hafta boş kaldı, öyle kalsın.`, `${one.name} stayed empty this week, and that’s fine.`) : iki('Bu hafta boş kaldı, öyle kalsın.', 'This week stayed empty, and that’s fine.')]
      : one ? [week1, `${one.name}.${open ? (slips(one, week, day) ? iki(' Bugün de sayılır.', ' Today still counts.') : iki(` Bugün de ${one.quit ? 'direnirsen' : 'yaparsan'} halka kapanır.`, one.quit ? ' Resist today too and the ring closes.' : ' Do it today too and the ring closes.')) : ''}${open && !slips(one, week, day) ? '' : tail}`]
      : [done ? iki(`${done} halkan kapandı`, `${cogul(done, 'ring')} closed`) : week1, total];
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
export const aimWords = (ad: string, name: string) => ({ title: iki(`Bugün: ${ad}`, `Today: ${ad}`), body: iki(`${name} zincirinin ucundaki gün geldi.`, `The day at the end of your “${name}” chain is here.`) });

export const planAll = (chains: Chain[], now: Date, today: Day, notify: Notify = ALL_ON) =>
  [...planReminders(chains, now, today, notify), ...planSummaries(chains, now, today, notify), ...planAims(chains, now, today, notify)].sort((a, b) => +a.at - +b.at);
