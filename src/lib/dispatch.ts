import { localToday } from './calendar';
import { Chain, doneLabel } from './chains';
import { ALL_ON, Notify, planAll, Reminder } from './reminders';

/**
 * Tarayıcı bildirimlerini gönderen görevin karar kısmı (bildirim/gonder.ts kullanır).
 * Saat dilimi çağırandan gelir: süreç kullanıcının diliminde çalıştırılır.
 */
export type Account = { chains?: Record<string, Partial<Chain>>; notify?: Partial<Notify>; gonderilen?: Record<string, string> };
const LATE = 90 * 60_000;

export const chainsOf = (a: Account): Chain[] =>
  Object.values(a.chains ?? {})
    .filter((c): c is Partial<Chain> & { id: string; name: string; start: string } => !!c?.id && !!c.name && !!c.start)
    .map((c) => ({ time: '20:00', why: '', titles: {}, goal: 4, weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...c }) as Chain);

export const keyOf = (r: Reminder) => `${r.day}-${r.slot}`;
/** Şimdiden "ahead" sonrasına kadar gönderilecekler. Görev geç başladıysa en çok 90 dakika öncesi yakalanır. */
export const due = (a: Account, now: Date, ahead: number): Reminder[] =>
  planAll(chainsOf(a), new Date(now.getTime() - LATE), localToday(now), { ...ALL_ON, ...a.notify }).filter((r) => r.at.getTime() <= now.getTime() + ahead && !a.gonderilen?.[keyOf(r)]);

export const payloadOf = (r: Reminder, base: string) => {
  const daily = r.slot === 'daily';
  return {
    title: r.title,
    body: r.body,
    tag: keyOf(r),
    url: r.chainId ? `${base}?ac=${r.chainId}` : base,
    actions: daily ? [{ action: 'full', title: doneLabel(r), url: `${base}?isaret=${r.chainId}~${r.day}~1` }] : [],
  };
};
/** 40 günden eski gönderim kayıtları silinir */
export const stale = (a: Account, now: Date) => Object.entries(a.gonderilen ?? {}).filter(([, at]) => now.getTime() - Date.parse(at) > 40 * 86_400_000).map(([k]) => k);
