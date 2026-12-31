import { aimState, seenKey } from './aim';
import { formatDayLong, localToday, mondayOf, toISO, WEEK, weekday } from './calendar';
import { goalText } from './chains';
import { type Account, chainsOf, keyOf } from './dispatch';
import { aimWords, ALL_ON, MORNING } from './reminders';
import { andList, type Bond, friendsFrom, type Group, type GroupDoc, groupIn, shortNames, toCelebrate } from './together';

/** Arkadaştan gelen haberin bildirimi. Aynı haber uygulamada kart olarak da durur (News.tsx); burada yalnızca görülmemiş olanlar vardır */
export type News = { key: string; title: string; body: string; /** Günebakan adresine eklenen kısım */ go: string };
/** Gece bekletilir, sabah gider */
export const QUIET = { from: 23, to: 8 };
export const isQuiet = (wall: Date) => wall.getHours() >= QUIET.from || wall.getHours() < QUIET.to;
/** Günler geçtikten sonra eski haber gönderilmez */
const FRESH_DAYS = 3;

/** now: kişinin duvar saati. Gönderilmiş olanlar listeye girmez */
export const newsFor = (uid: string, a: Account, bonds: Record<string, Bond>, docs: Record<string, GroupDoc>, now: Date): News[] => {
  if (!{ ...ALL_ON, ...a.notify }.friends) return [];
  const today = localToday(now);
  const shared = chainsOf(a).flatMap((c) => {
    const g: Group | null = c.ortak?.kod ? groupIn(c.ortak.kod, docs[c.ortak.kod], uid) : null;
    return g ? [{ c, g }] : [];
  });
  const tied = shared.filter((t) => t.g.mates.length);
  const friends = friendsFrom(bonds, tied.map((t) => t.g), uid);
  const out: News[] = [];

  const joined = new Set<string>();
  for (const { c, g } of tied) {
    // Eski iki kişilik kayıtta kimin görüldüğü yazmaz
    if (c.archived || c.ortak?.ad || c.ortak?.gitti) continue;
    for (const m of g.mates) {
      if (c.ortak?.kisi?.[m.uid] || m.met < mondayOf(today) - WEEK) continue;
      joined.add(m.uid);
      out.push({ key: `katildi-${g.kod}-${m.uid}`, title: `${m.ad} katıldı`, body: g.mates.length > 1 ? `${c.name} zincirinde ${g.mates.length + 1} kişisiniz.` : `${c.name} zincirinde artık yan yanasınız.`, go: `?birlikte=${c.id}` });
    }
  }
  for (const f of friends)
    if (f.fresh && !joined.has(f.uid) && f.since !== null && today - f.since <= FRESH_DAYS * 864e5)
      out.push({ key: `arkadas-${f.kod}`, title: `${f.ad} arkadaşın oldu`, body: 'Onu istediğin zincirine çağırabilirsin.', go: `?kisi=${f.uid}` });
  for (const [kod, d] of Object.entries(docs)) {
    const side = d.k?.[d.acan];
    // Yalnızca arkadaşından gelen çağrı haber verilir
    const from = friends.find((f) => f.uid === d.acan);
    if (!side || !from || !d.cagrilan?.includes(uid) || d.kisiler.includes(uid)) continue;
    out.push({ key: `cagri-${kod}`, title: `${from.ad} seni çağırıyor`, body: `${side.zincir} zinciri, ${goalText(side.hedef, !!side.is).toLocaleLowerCase('tr')}.`, go: `?cagri=${kod}` });
  }
  for (const { c, g } of tied) {
    const week = c.archived ? null : toCelebrate(c, g, today);
    const s = aimState(c, g, today);
    // Geçen haftanın halkası yalnızca pazartesi haber verilir
    if (week === null || (week < mondayOf(today) && weekday(today) !== 0)) continue;
    if (s?.kind === 'ready') {
      out.push({ key: `halka-${g.kod}-${toISO(week)}`, title: 'Zamanı geldi', body: `${s.aim.ad}. ${s.aim.n} halkayı birlikte kapattınız, gününü seçin.`, go: '' });
      continue;
    }
    out.push({ key: `halka-${g.kod}-${toISO(week)}`, title: 'Halkanız kapandı', body: g.mates.length > 1 ? `${c.name}. ${andList(shortNames(g.mates.map((m) => m.ad)))} ile hep birlikte kapattınız.` : `${c.name}. ${g.mates[0].ad.split(' ')[0]} de haftasını kapattı.`, go: '' });
  }
  // Zincirin ucundakinin günü: seçilince ötekilere, o sabah herkese
  for (const { c, g } of shared) {
    const s = aimState(c, g, today);
    if (!s?.day) continue;
    if (s.kind === 'today' && now.getHours() >= Number(MORNING.slice(0, 2))) out.push({ key: keyOf({ day: s.aim.gun!, slot: 'aim', aim: s.aim.id }), ...aimWords(s.aim.ad, c.name), go: `?uc=${c.id}` });
    if (s.kind === 'set' && c.ucGordu !== seenKey(s.aim)) out.push({ key: `gun-${s.aim.id}-${s.aim.gun}`, title: `Gün belli: ${formatDayLong(s.day)}`, body: `${s.aim.ad}. ${c.name} zinciri.`, go: `?uc=${c.id}` });
  }
  return out.filter((n) => !a.gonderilen?.[n.key]);
};
/** Geri çekilen ya da yanıtlanan çağrının kaydı silinir ki yeniden çağrılınca yine haber gitsin */
export const goneCalls = (uid: string, a: Account, docs: Record<string, GroupDoc>) => Object.keys(a.gonderilen ?? {}).filter((k) => k.startsWith('cagri-') && !docs[k.slice(6)]?.cagrilan?.includes(uid));
/** Aynı konudaki bekleyen bildirim yenisiyle değişir. En çok 32 harf olabilir */
export const topicOf = (key: string) => key.replace(/^[\d-]+-aim-/, 'uc-').replace(/[^A-Za-z0-9_-]/g, '').replace(/^([a-z])[a-z]*-/, '$1-').replace(/^(.{20}).*(.{12})$/, '$1$2').slice(0, 32);
export const newsPayload = (n: News, base: string) => ({ title: n.title, body: n.body, tag: n.key, url: base + n.go, actions: [] });
