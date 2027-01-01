/**
 * Arkadaşlar ve birlikte yürüyen zincirler (VERI.md).
 * arkadaslik/{kod}: iki kişinin arkadaşlığı, zincirden bağımsız durur.
 * birlikte/{kod}: en çok dört kişinin yan yana yürüttüğü zincir. Herkes kendi zincirini tutar ve yalnızca kendi tarafını yazar.
 */
import { basHarf, cogul, iki, kucult, vele } from '../../ortak/dil';
import { kimlik } from '../../ortak/profil';
import { type Aim, type Done, readAim, readDone } from './aim';
import { DAY, Day, daysLong, formatDay, ISODate, mondayOf, months, toDay, toISO, WEEK, weekday } from './calendar';
import { askedIn, BLANK, Chain, countIn, firstWeek, Goal, goalOf, goalText, isLive, restsIn, slips, startsOn } from './chains';
import { roomOf, worksIn } from './workdays';

/** 30 Aralık 2026'da altıdan dörde indi. Daha kalabalık eski grup bozulmaz, yalnızca yeni kişi çağrılamaz */
export const MOST = 4;
export type Card = { ad: string; resim: string };
/** gir: zincire katıldığı haftanın pazartesisi. Öncesi paylaşılmaz */
export type Side = Card & { zincir: string; birakma: boolean; hedef: Goal; gecmis: Record<ISODate, Goal>; bas: ISODate; gunler: Record<ISODate, 1>; gir?: ISODate; /** İş günü zinciriyse (Chain.is) */ is?: Record<ISODate, 0 | 1>; /** Kendi izni olan haftada kalan iş günü, pazartesi -> gün. İzin tarihleri gitmez */ kisa?: Record<ISODate, number>; /** Gönderdiği ışınlar: arkadaşın uid'si -> kapattığı haftanın pazartesisi */ isin?: Record<string, ISODate> };
export type GroupDoc = {
  kisiler: string[];
  /** Zinciri başlatan. Yeni kişiyi yalnızca o çağırır */
  acan: string;
  /** Bağlantıyla katılmanın son anı, milisaniye */
  bitis: number;
  /** İlk haftanın pazartesisi. gir yoksa o geçerlidir */
  ilk: ISODate;
  /** Uygulama içinden çağrılan, daha katılmamış arkadaşlar */
  cagrilan?: string[];
  /** Zincirin ucundaki, herkes yazar. null: kaldırıldı ya da yapıldı, yoksa hiç yazılmadı */
  uc?: Aim | null;
  /** Birlikte yapılanlar */
  yapilan?: Record<string, Done>;
  k: Record<string, Side>;
};
export type Bond = {
  /** İlki bağlantıyı gönderen, ikincisi kabul eden */
  kisiler: string[];
  acan: string;
  bitis: number;
  /** Arkadaş olunan gün, kabul edilene kadar bağlantının günü */
  ilk: ISODate;
  /** Bağlantı bir zincire de çağırıyorsa */
  grup?: string;
  zincir?: { ad: string; hedef: Goal; birakma: boolean };
  /** gordu: arkadaşının geldiği haberini okudu */
  k: Record<string, Card & { gordu?: true }>;
};
/**
 * Zincirde duran bağ. kisi: geldiği görülen arkadaşlar, uid -> ad. hafta: kutlanan son ortak hafta.
 * gitti: biten birlikteliğin adları, haber okununca silinir. ad: iki kişilik eski kayıtlarda arkadaşın adı
 */
export type Tie = { kod?: string; kisi?: Record<string, string>; ad?: string; hafta?: ISODate; gitti?: string; /** Kazanılmış ortak hedefin kopyası: kaydı arkadaşı silerse de kişide kalsın */ uc?: Aim };

export const INVITE_DAYS = 7;
/** Sohbette görünen önizleme gönderenin dilindedir (public/davet/en/), sayfanın kendisi açanın dilinde */
export const inviteUrl = () => `https://mhrcynk.github.io/gunebakan/davet/${iki('', 'en/')}#`;
const isISO = (v: unknown): v is ISODate => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const newGroup = (uid: string, side: Side, called: string[], today: Day, now: number): GroupDoc => ({ kisiler: [uid], acan: uid, bitis: now, ilk: toISO(mondayOf(today)), cagrilan: called, k: { [uid]: side } });
export const newBond = (uid: string, me: Card, today: Day, now: number, to?: { kod: string; chain: Chain }): Bond => ({
  kisiler: [uid],
  acan: uid,
  bitis: now + INVITE_DAYS * 864e5,
  ilk: toISO(today),
  ...(to ? { grup: to.kod, zincir: { ad: to.chain.name, hedef: to.chain.goal, birakma: !!to.chain.quit } } : null),
  k: { [uid]: { ad: me.ad, resim: me.resim } },
});

const recent = <T,>(map: Record<ISODate, T> | undefined, from: ISODate) => Object.fromEntries(Object.entries(map ?? {}).filter(([k]) => k >= from)) as Record<ISODate, T>;
/** Kişinin kendi izniyle değişen haftalar. Resmi tatili arkadaşın uygulaması da bilir, yalnızca izin olan haftanın kalan günü gider */
const shortWeeks = (c: Chain, from: ISODate): Record<ISODate, number> => {
  const weeks = [...new Set(Object.keys(c.izin ?? {}).map((k) => mondayOf(toDay(k))))].filter((w) => toISO(w) >= from && worksIn(c, w)).sort((a, b) => a - b);
  const bare = { ...c, days: {} };
  return Object.fromEntries(weeks.map((w) => [toISO(w), roomOf(bare, w)]).filter(([w, n]) => n !== roomOf({ ...bare, izin: {} }, toDay(w as ISODate))));
};
/**
 * Dönüş halkası arkadaşa o haftanın hedefi olarak gider: onun uygulaması da halkayı aynı günde kapanmış görür, ortak kayda yeni alan eklenmez.
 * gecmis'te sayı, pazartesisinden önceki haftalarda geçerlidir (Chain.past)
 */
const pastFor = (c: Chain): Record<ISODate, Goal> | undefined => {
  if (!c.donus) return c.past;
  const past = { ...c.past };
  for (const [week, n] of Object.entries(c.donus)) {
    past[week] ??= askedIn(c, toDay(week));
    past[toISO(toDay(week) + WEEK)] = Math.min(n, askedIn(c, toDay(week))) as Goal;
  }
  return past;
};
/** Zincirden arkadaşlara giden kısım. Not, neden, saat ve from haftasından eski günler girmez. */
export const sideOf = (c: Chain, me: Card, from: ISODate, dated = true): Side => ({
  ad: me.ad,
  resim: me.resim,
  zincir: c.name,
  birakma: !!c.quit,
  hedef: c.goal,
  gecmis: recent(pastFor(c), from),
  bas: c.start > from ? c.start : from,
  gunler: recent(c.days, from),
  ...(dated ? { gir: from } : null),
  ...(c.is ? { is: c.is, ...some({ kisa: shortWeeks(c, from) }) } : null),
});
/** Boş liste yazılmaz */
const some = <T extends Record<string, object>>(o: T): Partial<T> => Object.fromEntries(Object.entries(o).filter(([, v]) => Object.keys(v).length)) as Partial<T>;
/** Kendi tarafımın olması gereken hâli */
export const mySide = (c: Chain, me: Card, p: GroupDoc, uid: string): Side => {
  const old = p.k[uid]?.gir;
  const isin = p.k[uid]?.isin;
  return { ...sideOf(c, me, old ?? p.ilk, !!old), ...(isin ? { isin } : null) };
};
/** Aynı hesapta açık duran eski sürüm iş günü alanlarını ve dönüş halkasını bilmez, onlarsız yazar. Fark yalnızca buysa ikisi birbirinin üstüne yazıp durmasın */
export const onlyWork = (side: Side, there: Side | undefined, /** Zincirin dönüş halkası var */ back = false): boolean => {
  const plain = ({ is: _is, kisa: _kisa, gecmis, ...rest }: Side) => (back ? rest : { ...rest, gecmis });
  return (!!side.is || back) && !!there && !(there.is && !back) && sameSide(plain(side), plain(there));
};
/** Arkadaşın tarafı bir zincir gibi okunur, böylece halka hesabı tek yerde kalır. Gelen kayıt bozuksa null */
export const chainOf = (s: Side | undefined): Chain | null => {
  if (!s || typeof s !== 'object' || typeof s.zincir !== 'string' || !isISO(s.bas)) return null;
  const goal = (Number.isInteger(s.hedef) && s.hedef >= 1 && s.hedef <= 7 ? s.hedef : 4) as Goal;
  const days = Object.fromEntries(Object.entries(s.gunler ?? {}).filter(([k, v]) => v === 1 && isISO(k))) as Record<ISODate, 1>;
  return { ...BLANK, id: 'arkadas', name: s.zincir, ...(s.birakma ? { quit: true } : null), goal, past: s.gecmis ?? {}, start: s.bas, ...(s.is && typeof s.is === 'object' ? { is: s.is, kisa: s.kisa ?? {} } : null), days };
};

/** Zincirde yan yana yürünen kişi. since: halkası grubun halkasına bu haftadan sonra girer */
export type Mate = Card & { uid: string; chain: Chain; since: Day; /** Zincire katıldığı hafta */ met: Day; /** Bana en son hangi haftam için ışın gönderdi */ ray?: ISODate };
export type Group = { kod: string; mates: Mate[]; called: string[]; /** Zinciri ben başlattım, çağırabilirim */ mine: boolean; since: Day; aim: Aim | null; /** Ortak kayda daha hiç hedef yazılmadı */ blank: boolean; did: Record<string, Done>; /** Benim gönderdiğim ışınlar */ sent: Record<string, ISODate> };
export const groupIn = (kod: string, p: GroupDoc | null | undefined, uid: string): Group | null => {
  if (!p || !p.kisiler.includes(uid)) return null;
  const from = (id: string) => toDay(isISO(p.k[id]?.gir) ? p.k[id].gir! : p.ilk);
  const rays = (id: string): Record<string, ISODate> => Object.fromEntries(Object.entries(p.k[id]?.isin ?? {}).filter(([, w]) => isISO(w)));
  const mates = p.kisiler.flatMap((id): Mate[] => {
    const chain = id === uid ? null : chainOf(p.k[id]);
    return chain ? [{ ...kimlik(p.k[id], null), uid: id, chain, since: Math.max(from(id), firstWeek(chain)), met: from(id), ray: rays(id)[uid] }] : [];
  });
  return { kod, mates, called: (p.cagrilan ?? []).filter((id) => !p.kisiler.includes(id)), mine: p.acan === uid, since: from(uid), aim: readAim(p.uc), blank: p.uc === undefined, did: readDone(p.yapilan), sent: rays(uid) };
};
/** Boş yer: katılan ve çağrılan herkes sayılır */
export const roomIn = (g: Group) => Math.max(0, MOST - 1 - g.mates.length - g.called.length);

export type Friend = Card & { uid: string; /** arkadaslik kaydı. Yalnızca ortak zincirden tanınıyorsa boş */ kod: string; since: Day | null; /** Kabul ettiği daha görülmedi */ fresh: boolean };
/** Kişi kişi arkadaşlar, ada göre. Eskiden iki kişilik zincirle başlayanlar da görünür */
export const friendsFrom = (bonds: Record<string, Bond>, groups: Group[], uid: string): Friend[] => {
  const all = new Map<string, Friend>();
  for (const [kod, b] of Object.entries(bonds)) {
    const other = b.kisiler.length === 2 && b.kisiler.includes(uid) ? b.kisiler.find((id) => id !== uid) : undefined;
    if (!other || all.has(other)) continue;
    all.set(other, { ...kimlik(b.k[other], null), uid: other, kod, since: isISO(b.ilk) ? toDay(b.ilk) : null, fresh: b.acan === uid && !b.k[uid]?.gordu });
  }
  for (const g of groups) if (g.mates.length === 1 && !all.has(g.mates[0].uid)) all.set(g.mates[0].uid, { uid: g.mates[0].uid, ad: g.mates[0].ad, resim: g.mates[0].resim, kod: '', since: Math.max(g.since, g.mates[0].met), fresh: false });
  return [...all.values()].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
};
/** Gönderilmiş, daha kabul edilmemiş bağlantı */
export type Link = { kod: string; until: number; grup?: string; zincir?: string };
export const linksFrom = (bonds: Record<string, Bond>, uid: string): Link[] =>
  Object.entries(bonds).filter(([, b]) => b.kisiler.length === 1 && b.kisiler[0] === uid).map(([kod, b]) => ({ kod, until: b.bitis, grup: b.grup, zincir: b.zincir?.ad })).sort((a, b) => b.until - a.until);

export type InviteState = 'open' | 'mine' | 'joined' | 'used' | 'late';
/** Bağlantıyı açan kişi için davetin hâli */
export const inviteState = (p: Pick<Bond, 'kisiler' | 'bitis'>, uid: string, now: number): InviteState =>
  p.kisiler.includes(uid) ? (p.kisiler.length === 1 ? 'mine' : 'joined') : p.kisiler.length > 1 ? 'used' : now >= p.bitis ? 'late' : 'open';

/** Bu hafta ortak halkada payı yok. İzinlidir, ya da iki haftadır hiç işareti yok ve bu hafta da başlamadı: ara vermiştir, işaretleyince kendiliğinden döner. İzinli haftalar araya sayılmaz */
export const isResting = (c: Chain, week: Day): boolean => {
  if (restsIn(c, week)) return true;
  if (countIn(c, week)) return false;
  let empty = 0;
  for (let w = week - WEEK; w >= firstWeek(c); w -= WEEK) {
    if (restsIn(c, w)) continue;
    if (countIn(c, w)) return false;
    if (++empty === 2) return true;
  }
  return false;
};

/** Grup halkasında bir pay. uid boşsa benimki. q: haftasının dolan kısmı, 1 kapandı. hot: dolanın bugün eklenen kısmı, turuncu çizilir */
export type Part = { uid: string; pic: string; ad: string; chain: Chain; q: number; hot: number };
/** O hafta zincirde olanların payları. İlk pay benim; ara verenin, izinli haftada benim de payım yoktur. day: bugün */
export const partsOf = (mine: Chain, me: Card, g: Group, week: Day, day?: Day): Part[] =>
  [{ uid: '', ...me, chain: mine, since: Math.max(g.since, firstWeek(mine)) }, ...g.mates]
    .filter((m) => week >= m.since && !(m.uid ? isResting(m.chain, week) : restsIn(m.chain, week)))
    .map((m) => {
      const goal = goalOf(m.chain, week);
      const q = Math.min(1, countIn(m.chain, week) / goal);
      return { uid: m.uid, ad: m.ad, pic: m.resim, chain: m.chain, q, hot: q < 1 && day !== undefined && m.chain.days[toISO(day)] ? 1 / goal : 0 };
    });
/** Ekranda çizilecek paylar. Henüz iki kişi başlamadıysa halka boş kalmaz: başlamayı bekleyenlerin yeri de durur */
export const seatsOf = (mine: Chain, me: Card, g: Group, week: Day, day?: Day): Part[] => {
  const parts = partsOf(mine, me, g, week, day);
  if (parts.length > 1) return parts;
  return [{ uid: '', ...me, chain: mine }, ...g.mates].flatMap((m) => {
    const part = parts.find((p) => p.uid === m.uid);
    return part ? [part] : (m.uid ? isResting(m.chain, week) : restsIn(m.chain, week)) ? [] : [{ uid: m.uid, ad: m.ad, pic: m.resim, chain: m.chain, q: 0, hot: 0 }];
  });
};
const NOBODY: Card = { ad: '', resim: '' };
const together = (parts: Part[]) => parts.length > 1 && parts.every((p) => p.q >= 1);
/** Halkanın iki kişi olduğu ilk hafta */
export const firstShared = (mine: Chain, g: Group): Day | undefined => [Math.max(g.since, firstWeek(mine)), ...g.mates.map((m) => m.since)].sort((a, b) => a - b)[1];
/** Ortak halka daha başlamadıysa ne zaman başlayacağı, başladıysa boş */
export const startsLine = (mine: Chain, g: Group, week: Day): string => {
  const from = firstShared(mine, g);
  return from !== undefined && from > week ? iki(`halkanız ${formatDay(from)} haftasında başlıyor`, `your ring starts the week of ${formatDay(from)}`) : '';
};
/** İki kişi olunan haftadan bugüne bütün haftalar */
export const weeksOf = (mine: Chain, g: Group, today: Day): Day[] => {
  const from = firstShared(mine, g);
  const out: Day[] = [];
  if (from !== undefined) for (let w = from; w <= mondayOf(today); w += WEEK) out.push(w);
  return out;
};
/** Verilen haftaların sonuna kadar birlikte yürümeye başlamış olanlar. Kimse yoksa null: arkadaşla geçmeyen yılda adı da yazmaz */
export const weeksWith = (mine: Chain, g: Group | null, weeks: Day[]): Group | null => {
  const last = weeks[weeks.length - 1];
  if (!g || Math.max(g.since, firstWeek(mine)) > last) return null;
  const mates = g.mates.filter((m) => m.since <= last);
  return mates.length ? { ...g, mates } : null;
};
/** Herkesin kapattığı haftalar. Benim izinli olduğum hafta grubun halkası bensiz kapanır, birlikte kapattığımız sayılmaz */
export const sharedWeeks = (mine: Chain, g: Group, today: Day): Day[] => weeksOf(mine, g, today).filter((w) => !restsIn(mine, w) && together(partsOf(mine, NOBODY, g, w)));

/** "Elif de", "Can da" */
export const too = (name: string) => (/[eiöü][^aeıioöuü]*$/.test(name.toLocaleLowerCase('tr')) ? 'de' : 'da');

/** Arkadaşın haftası tek satırda. Yapmadığı söylenmez, yalnızca yaptığı ve kalanı */
export const friendLine = (c: Chain, week: Day, day: Day, past = false): string => {
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  const on = !!c.days[toISO(day)];
  // Bu hafta işareti yoksa düzeni söylenir
  const rule = kucult(worksIn(c, week) ? goalText(askedIn(c, week), true) : goalText(goalOf(c, week)));
  const usual = iki(`${rule} ${c.quit ? 'direniyor' : 'yapıyor'}`, `${c.quit ? 'resists' : 'aims for'} ${rule}`);
  if (toDay(c.start) > day) return past ? iki('daha başlamamıştı', 'hadn’t started yet') : iki(startsOn(c), kucult(startsOn(c).charAt(0)) + startsOn(c).slice(1));
  if (past) return on ? (c.quit ? iki('o gün direndi', 'resisted that day') : iki('o gün yaptı', 'did it that day')) : iki('o gün boş', 'nothing that day');
  if (restsIn(c, week)) return iki('bu hafta izinli', 'off this week');
  if (isResting(c, week)) return iki('ara verdi', 'taking a break');
  if (left <= 0) return iki('halkasını kapattı', 'closed their ring');
  const did = iki(`bugün ${c.quit ? 'direndi' : 'yaptı'}`, c.quit ? 'resisted today' : 'did it today');
  // Kapanamayacak halkada kalan gün söylenmez, yalnızca yaptığı
  if (slips(c, week, day)) return on ? did : n ? iki(`${n} gün oldu`, `${cogul(n, 'day')} done`) : usual;
  if (on) return iki(`${did}, ${left}\u00A0günü\u00A0kaldı`, `${did}, ${left}\u00A0to\u00A0go`);
  return n ? iki(`${n} gün oldu, ${left}\u00A0kaldı`, `${cogul(n, 'day')} done, ${left}\u00A0to\u00A0go`) : usual;
};
/**
 * Aynı güne denk geldik (31 Aralık 2026): halka daha kapanmadan bu haftanın ortak günü. Hedefi farklı olanlar da burada buluşur.
 * Yalnızca benim de yaptığım gün sayılır, kimin yapmadığı ve kimin adı olduğu yazmaz. Ortak gün yoksa ya da halka kapandıysa boştur
 */
export const metLine = (parts: Part[], week: Day, day: Day, short = false): string => {
  if (parts.length < 2 || parts[0].uid || parts.every((p) => p.q >= 1)) return '';
  const days = Array.from({ length: 7 }, (_, i) => week + i * DAY).filter((d) => d <= day && parts[0].chain.days[toISO(d)]);
  const n = (d: Day) => parts.filter((p) => p.chain.days[toISO(d)]).length;
  const most = Math.max(0, ...days.map(n));
  if (most < 2) return '';
  const met = days.filter((d) => n(d) === most);
  const all = most === parts.length;
  const quit = parts.every((p) => p.chain.quit);
  const did = iki(!all ? `${most} kişi denk geldiniz` : `${most === 2 ? 'ikiniz de' : 'hepiniz'} ${quit ? 'direndiniz' : 'yaptınız'}`, `${!all ? `${most} of you` : most === 2 ? 'You both' : 'You all'} ${quit ? 'resisted' : 'did it'}`);
  // Üç günden sonra adlar uzar, sayısı yazar. Bir kısmınız denk geldiyse son günler
  if (all && met.length > (short ? 1 : 2)) return iki(`${met.length} gün ${did}`, `${did} on ${cogul(met.length, 'day')}`);
  const named = met.slice(short ? -1 : -2);
  const names = vele(named.map((d, i) => (d === day ? iki('bugün', 'today') : iki(kucult(daysLong()[weekday(d)]), daysLong()[weekday(d)]))));
  return iki(`${basHarf(names)} ${did}`, `${did} ${named[0] === day ? '' : 'on '}${names}`);
};
/** Işın: arkadaşın kapattığı haftaya bir dokunuşluk karşılık. Kapatmayana gitmez, bildirimi ve sayısı yoktur */
export const closedIn = (c: Chain, week: Day) => week >= firstWeek(c) && !restsIn(c, week) && countIn(c, week) >= goalOf(c, week);
/** Işın gönderilebilecek haftası. Halkası pazar gecesi kapanan için pazartesi ve salı geçen hafta da sayılır */
export const rayWeek = (m: Mate, g: Group, today: Day): Day | null => {
  const week = mondayOf(today);
  if (closedIn(m.chain, week)) return week;
  const last = week - WEEK;
  return today < week + 2 * DAY && last >= Math.max(g.since, m.met) && closedIn(m.chain, last) ? last : null;
};
export const raySent = (m: Mate, g: Group, week: Day) => (g.sent[m.uid] ?? '') >= toISO(week);
/** Gönderilince yazılacak liste. Ayrılanların ve eski haftaların kaydı durmaz */
export const withRay = (g: Group, uid: string, week: Day): Record<string, ISODate> => {
  const old = toISO(week - WEEK);
  return { ...Object.fromEntries(Object.entries(g.sent).filter(([id, w]) => w >= old && g.mates.some((m) => m.uid === id))), [uid]: toISO(week) };
};
/** Bana gelen ışın tek satırda, yoksa boş. Geçen haftanınki çarşambaya kadar bu haftanın kutusunda da görünür */
export const rayLine = (mine: Chain, g: Group | null, week: Day, today: Day): string => {
  const from = (w: Day) => (g && closedIn(mine, w) ? andList(shortNames(g.mates.filter((m) => m.ray === toISO(w)).map((m) => m.ad))) : '');
  const now = from(week);
  if (now) return iki(`${now} ışın gönderdi`, `${now} sent you a ray`);
  const last = week === mondayOf(today) && today < week + 3 * DAY ? from(week - WEEK) : '';
  return last ? iki(`${last} ışın gönderdi`, `${last} sent you a ray`) : '';
};
const OF = ['', '1’i', '2’si', '3’ü', '4’ü', '5’i', '6’sı'];
/** Grubun haftası tek satırda. Kapatmayan değil, kapatan sayılır. day boşsa hafta bitmiştir */
export const groupLine = (parts: Part[], day: Day | null, past = false): string => {
  if (parts.length < 2) return iki('ötekiler ara verdi', 'the others are on a break');
  const all = parts.filter((p) => p.q >= 1).length;
  if (day === null) return all === parts.length ? iki('hepiniz kapattınız', 'you all closed it') : all ? iki(`${OF[all]} halkasını kapattı`, `${all} of you closed the ring`) : iki('yarım kaldı', 'didn’t close');
  const did = parts.filter((p) => p.chain.days[toISO(day)]).length;
  if (past) return did === parts.length ? iki('o gün hepiniz', 'all of you that day') : did ? iki(`o gün ${OF[did]}`, `${did} of you that day`) : iki('o gün boş', 'nothing that day');
  if (all) return groupLine(parts, null);
  return did === parts.length ? iki('bugün hepiniz yaptınız', 'you all did it today') : did ? iki(`bugün ${OF[did]} yaptı`, `${did} of you did it today`) : iki('halkanız sürüyor', 'your ring is under way');
};

/** Kalabalık grubun haftası, izinli olan varsa onu da bilerek */
export const groupSay = (mine: Chain, me: Card, g: Group, week: Day, day: Day): string => {
  if (restsIn(mine, week)) return iki('bu hafta izinlisin', 'you’re off this week');
  const parts = partsOf(mine, me, g, week, day);
  return parts.length < 2 && g.mates.some((m) => restsIn(m.chain, week)) ? iki('ötekiler bu hafta yok', 'the others are off this week') : groupLine(parts, day);
};

/** Bu hafta ya da geçen hafta herkes kapattıysa ve daha kutlanmadıysa o hafta */
export const toCelebrate = (mine: Chain, g: Group, today: Day): Day | null => {
  const week = mondayOf(today);
  const w = sharedWeeks(mine, g, today).pop();
  if (w === undefined || w < week - WEEK) return null;
  return !mine.ortak?.hafta || toISO(w) > mine.ortak.hafta ? w : null;
};
/** Çağrıya katılabilecek zincirler: süren ve başkalarıyla yürümeyen */
export const freeChains = (chains: Chain[], today: Day) => chains.filter((c) => isLive(c, today) && !c.ortak?.kod);

/** "Elif, Deniz ve Mert" */
export const andList = (names: string[]): string => vele(names);
/** Bir kişiyse tam adı, kalabalıksa ilk adlar. İki kişinin ilk adı aynıysa ikisi de tam yazılır */
export const shortNames = (names: string[]) => {
  if (names.length < 2) return names;
  const first = names.map((n) => n.split(' ')[0]);
  return names.map((n, i) => (first.filter((x) => x === first[i]).length > 1 ? n : first[i]));
};
/** Bulut gelmeden de bilinen adlar: zincirin kendi bağından */
export const tieNames = (t: Tie | undefined): string[] => (t?.kisi ? Object.values(t.kisi) : t?.ad ? [t.ad] : []);
/** Arkadaşların ilk adları: Elif, Deniz ve Mert */
export const namesOf = (g: Group) => andList(shortNames(g.mates.map((m) => m.ad)));
export const withNames = (t: Tie | undefined) => andList(shortNames(tieNames(t)));
/** "Mart 2027’den beri" */
export const sinceMonth = (d: Day) => {
  const year = String(new Date(d).getUTCFullYear());
  const tail: Record<string, string> = { '0': 'dan', '1': 'den', '2': 'den', '3': 'ten', '4': 'ten', '5': 'ten', '6': 'dan', '7': 'den', '8': 'den', '9': 'dan' };
  const month = `${months()[new Date(d).getUTCMonth()]} ${year}`;
  return iki(`${month}’${tail[year[3]]} beri`, `since ${month}`);
};
export const sinceWeek = (d: Day) => iki(`${formatDay(d)} haftasından beri`, `since the week of ${formatDay(d)}`);

const flat = (v: unknown): string => (v && typeof v === 'object' ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${flat(x)}`).join()}}` : JSON.stringify(v) ?? '');
export const sameSide = (a: unknown, b: unknown) => flat(a) === flat(b);
