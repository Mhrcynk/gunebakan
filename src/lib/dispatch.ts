import { dil } from '../../ortak/dil';
import { localToday } from './calendar';
import { Chain, doneLabel } from './chains';
import { type Leave, readLeave } from './workdays';
import { sisterOf, SisterNotes } from './sisters';
import { ALL_ON, Notify, planAll, Reminder } from './reminders';

/**
 * Tarayıcı bildirimlerini gönderen görevin karar kısmı (bildirim/gonder.ts kullanır).
 * Saat dilimi çağırandan gelir: süreç kullanıcının diliminde çalıştırılır.
 */
export type Account = { chains?: Record<string, Partial<Chain>>; notify?: Partial<Notify>; gonderilen?: Record<string, string>; yan?: SisterNotes; izin?: Leave };
const LATE = 90 * 60_000;

export const chainsOf = (a: Account): Chain[] =>
  Object.values(a.chains ?? {})
    .filter((c): c is Partial<Chain> & { id: string; name: string; start: string } => !!c?.id && !!c.name && !!c.start)
    .map((c) => ({ time: '20:00', why: '', titles: {}, goal: 4, weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...c, ...(c.is ? { izin: readLeave(a.izin) } : null) }) as Chain);

const two = (n: number) => String(n).padStart(2, '0');
/** Günlük hatırlatma saatiyle ayrılır: aynı saatteki zincirlerden biri işaretlense de o saat yeniden gitmez */
export const keyOf = (r: Pick<Reminder, 'day' | 'slot' | 'aim'> & { at?: Date }) => `${r.day}-${r.slot}${r.aim ? `-${r.aim}` : r.slot === 'daily' && r.at ? `-${two(r.at.getHours())}${two(r.at.getMinutes())}` : ''}`;
/** Şimdiden "ahead" sonrasına kadar gönderilecekler. Görev geç başladıysa en çok 90 dakika öncesi yakalanır. */
export const due = (a: Account, now: Date, ahead: number): Reminder[] =>
  planAll(chainsOf(a), new Date(now.getTime() - LATE), localToday(now), { ...ALL_ON, ...a.notify }).filter((r) => r.at.getTime() <= now.getTime() + ahead && !a.gonderilen?.[keyOf(r)]);

/** Yan uygulamaya bağlı zincirin günlük hatırlatması orayı açar, düğmesi yine Günebakan'da işaretler */
export const payloadOf = (r: Reminder, base: string, yan: SisterNotes = {}) => {
  // Birkaç zinciri birden hatırlatan bildirim ana ekranı açar, hangisi olduğu belli olmadığı için düğmesi yoktur
  const daily = r.slot === 'daily' && !!r.chainId;
  const link = daily ? sisterOf(yan, r.chainId) : null;
  return {
    title: r.title,
    body: r.body,
    tag: keyOf(r),
    url: r.slot === 'aim' ? `${base}?uc=${r.chainId}` : r.slot === 'summary' ? `${base}?hafta=1` : link ? `${base}${link.sister.path}${link.sister.work ? '?is=1' : ''}` : r.chainId ? `${base}?ac=${r.chainId}` : base,
    lang: dil(),
    actions: daily ? [{ action: 'full', title: doneLabel(r), url: `${base}?isaret=${r.chainId}~${r.day}~1` }] : [],
  };
};
/** 40 günden eski gönderim kayıtları silinir */
export const stale = (a: Account, now: Date) => Object.entries(a.gonderilen ?? {}).filter(([, at]) => now.getTime() - Date.parse(at) > 40 * 86_400_000).map(([k]) => k);
