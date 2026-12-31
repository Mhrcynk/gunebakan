import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { kimlik } from '../../ortak/profil';
import { type Aim, carry, type Done, kept } from '@/lib/aim';
import { Day, mondayOf, toISO } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import type { Cloud } from '@/lib/cloud';
import { andList, Bond, Card, Friend, friendsFrom, Group, GroupDoc, groupIn, INVITE_DAYS, inviteUrl, Link, linksFrom, type Mate, mySide, newBond, newGroup, onlyWork, sameSide, shortNames, sideOf, tieNames, withRay } from '@/lib/together';
import type { Action, AppState } from './model';
import { iki } from '../../ortak/dil';

/** Bir arkadaştan gelen, daha yanıtlanmamış çağrı */
export type Call = { kod: string; from: Card; doc: GroupDoc };
/** Açılan bağlantı: arkadaşlık, istenirse bir zincire de çağırır. old: bir önceki sürümün iki kişilik daveti */
export type Opened = { bond: Bond; old?: GroupDoc };
export type Together = {
  /** Ekranlarda görünen ad soyad ve resim */
  me: Card;
  /** Girilmediyse boş: arkadaş için Google hesabı gerekir */
  uid: string;
  /** null: daha gelmedi */
  friends: Friend[] | null;
  /** Arkadaş listesi okunamıyor */
  closed: boolean;
  links: Link[];
  calls: Call[];
  groupOf: (c: Chain) => Group | null;
  /** Yalnızca birlikte yürüyen biri varsa */
  withOthers: (c: Chain) => Group | null;
  /** Bağlantı hazırlar. c verilirse kabul eden o zincire de çağrılır */
  invite: (c?: Chain) => Promise<string>;
  unlink: (l: Link) => Promise<void>;
  read: (kod: string) => Promise<Opened | null>;
  /** Bağlantıyı kabul eder, arkadaş olunur */
  befriend: (kod: string, b: Bond) => Promise<void>;
  /** Çağrıya bu zincirle katılır. Zincir yeniyse add, katılım kabul edilince işlenir */
  join: (kod: string, c: Chain, add?: Action) => Promise<void>;
  refuse: (kod: string) => void;
  call: (c: Chain, uids: string[]) => Promise<void>;
  uncall: (c: Chain, uid: string) => void;
  /** Zinciri başlatan birini çıkarır */
  drop: (c: Chain, uid: string) => void;
  /** Birlikte yapmayı bitirir. Zincir ve günler durur */
  end: (c: Chain) => void;
  /** Zincirin ucundakini yazar, null kaldırır. Birlikte yürüyorsa herkeste değişir */
  setAim: (c: Chain, aim: Aim | null) => Promise<void>;
  /** Ucundaki yapıldı */
  didAim: (c: Chain, aim: Aim, gun: string) => Promise<void>;
  /** Arkadaşın kapattığı haftaya ışın gönderir */
  sendRay: (c: Chain, m: Mate, week: Day) => Promise<void>;
  unfriend: (f: Friend) => void;
  /** Arkadaşın geldiği haberi okundu */
  greet: (f: Friend) => void;
};
type Props = { cloud: { current: Cloud | null }; uid: string | undefined; account: { name: string; photo: string; email: string }; state: AppState; today: Day; dispatch: (a: Action) => void };

/** İnternetsiz yazma sırada bekler, cevabı gelmez: hata hemen gelmediyse yazılmış sayılır */
const soon = (job: Promise<void>) => Promise.race([job, new Promise<void>((ok) => setTimeout(ok, 2500))]);
const quiet = (what: string) => (e: unknown) => console.warn(what, (e as { code?: string })?.code ?? e);

/** Arkadaşlıkları, birlikte yürüyen zincirleri ve çağrıları dinler; kendi tarafını güncel tutar */
export function useTogether({ cloud, uid, account, state, today, dispatch }: Props): Together {
  const [docs, setDocs] = useState<Record<string, GroupDoc | null>>({});
  /** Kaydı bana kapanan zincirler */
  const [shut, setShut] = useState<Record<string, true>>({});
  const [bonds, setBonds] = useState<Record<string, Bond> | null>(null);
  const [closed, setClosed] = useState(false);
  const [asked, setAsked] = useState<Record<string, GroupDoc>>({});
  const me = useMemo(() => kimlik(state.profile, { ad: account.name, resim: account.photo, eposta: account.email }), [state.profile, account.name, account.photo, account.email]);
  const codes = [...new Set(state.chains.flatMap((c) => c.ortak?.kod ?? []))].sort().join();
  const tidied = useRef(new Set<string>());
  const seeded = useRef(new Set<string>());
  /** İş günü alanlarıyla en son gönderilen taraf */
  const sentWork = useRef(new Map<string, string>());
  const latest = useRef({ chains: state.chains, docs });
  latest.current = { chains: state.chains, docs };

  useEffect(() => {
    if (!uid || !codes || !cloud.current) return setDocs({});
    const all = codes.split(',').map((kod) =>
      cloud.current!.groups.watch(
        kod,
        (p) => setDocs((x) => ({ ...x, [kod]: p })),
        (code) => (code === 'permission-denied' ? setShut((x) => ({ ...x, [kod]: true })) : quiet('Ortak kayıt okunamadı')(code)),
      ),
    );
    return () => all.forEach((stop) => stop());
  }, [uid, codes, cloud]);
  useEffect(() => {
    setBonds(null);
    setAsked({});
    setShut({});
    setClosed(false);
    if (!uid || !cloud.current) return;
    const stops = [cloud.current.bonds.watch(uid, (all) => (setBonds(all), setClosed(false)), (code) => (quiet('Arkadaşlar okunamadı')(code), setClosed(true))), cloud.current.groups.calls(uid, setAsked)];
    return () => stops.forEach((stop) => stop());
  }, [uid, cloud]);

  // Kayıt silindiyse birliktelik bitmiştir. Kapandıysa da öyledir, ama önce kuralların yayımlandığı arkadaş listesinden anlaşılmalı
  useEffect(() => {
    if (!uid) return;
    for (const c of state.chains) {
      const kod = c.ortak?.kod;
      if (!kod) continue;
      const lost = !!shut[kod] && !!bonds;
      if (!lost && !(kod in docs)) continue;
      const p = docs[kod];
      if (lost || !p || !p.kisiler.includes(uid)) {
        const names = tieNames(c.ortak);
        dispatch({ type: 'together', id: c.id, tie: names.length ? { gitti: andList(shortNames(names)) } : null });
        // Zincirin ucundaki kişide kalır
        if (c.ortak!.uc && !c.yapilan?.[c.ortak!.uc.id]) dispatch({ type: 'aim', id: c.id, aim: c.ortak!.uc });
        continue;
      }
      const g = groupIn(kod, p, uid)!;
      if (p.kisiler.length === 1 && !g.called.length && p.bitis <= Date.now()) {
        // Çağrılan herkes hayır dediyse boş kayıt durmasın. Elimdeki kopya eski olabilir, önce sunucuya sorulur
        if (tidied.current.has(kod)) continue;
        tidied.current.add(kod);
        const groups = cloud.current?.groups;
        groups?.read(kod).then(async (now) => {
          if (now && (now.kisiler.length > 1 || now.cagrilan?.length || now.bitis > Date.now())) return tidied.current.delete(kod);
          if (now) await groups.remove(kod);
          dispatch({ type: 'together', id: c.id, tie: null });
          const uc = c.ortak?.uc ?? kept(c, g, today);
          if (uc && !c.yapilan?.[uc.id]) dispatch({ type: 'aim', id: c.id, aim: uc });
        }).catch((e) => (tidied.current.delete(kod), quiet('Boş kayıt silinemedi')(e)));
        continue;
      }
      // Arkadaş adını değiştirdiyse burada da değişir. Eski kayıtta yalnızca ad vardı
      const old = c.ortak!.kisi ?? {};
      const kisi = { ...old };
      if (c.ortak!.ad && g.mates[0]) kisi[g.mates[0].uid] = g.mates[0].ad;
      for (const m of g.mates) if (kisi[m.uid]) kisi[m.uid] = m.ad;
      if ((c.ortak!.ad && g.mates[0]) || !sameSide(kisi, old)) {
        const { ad: _old, ...tie } = c.ortak!;
        dispatch({ type: 'together', id: c.id, tie: { ...tie, kisi } });
        continue;
      }
      // Birlikte yapılanlar kişinin kendi kaydına da geçer: birliktelik bitse de silinmez
      const fresh = Object.entries(g.did).filter(([key, d]) => !c.yapilan?.[key] && d.gun >= toISO(g.since));
      if (fresh.length) {
        for (const [key, done] of fresh) dispatch({ type: 'did', id: c.id, key, done });
        continue;
      }
      // Tek başınayken yazılan hedef, zincir birlikte yürümeye başlayınca ortak kayda taşınır
      if (g.blank && g.mine && c.uc && !seeded.current.has(kod)) {
        seeded.current.add(kod);
        cloud.current?.groups.aim(kod, carry(c.uc, c, null, today)).catch(quiet('Hedef ortak kayda yazılamadı'));
      }
      // Yanında yürüyen varken: birliktelik bir anda biterse hedef de sayımı da kişide kalsın
      const keep = kept(c, g, today);
      if (!sameSide(keep ?? undefined, c.ortak!.uc)) {
        const { uc: _uc, ...tie } = c.ortak!;
        dispatch({ type: 'together', id: c.id, tie: keep ? { ...tie, uc: keep } : tie });
      }
    }
  }, [docs, shut, bonds, state.chains, uid, dispatch, cloud, today]);

  // Kendi tarafım değiştiyse gönder. Kısa beklenir ki başka cihazdaki işaret önce buraya gelsin
  useEffect(() => {
    if (!uid) return;
    const late = state.chains.flatMap((c) => {
      const kod = c.ortak?.kod;
      const p = kod ? docs[kod] : null;
      if (!kod || !p || !p.kisiler.includes(uid)) return [];
      const side = mySide(c, me, p, uid);
      if (sameSide(side, p.k[uid])) return [];
      const text = JSON.stringify(side);
      // Eski sürüm sildiyse bir kez daha yazılmaz, uygulama yeniden açılınca ya da kayıt değişince gider
      if (onlyWork(side, p.k[uid], !!c.donus) && sentWork.current.get(kod) === text) return [];
      return [() => {
        sentWork.current.set(kod, text);
        cloud.current?.groups.write(kod, uid, side).catch(quiet('Ortak kayıt yazılamadı'));
      }];
    });
    for (const [kod, b] of Object.entries(bonds ?? {})) {
      const mine = b.k[uid];
      if (mine && (mine.ad !== me.ad || mine.resim !== me.resim)) late.push(() => cloud.current?.bonds.write(kod, uid, { ...me, ...(mine.gordu ? { gordu: true } : null) }).catch(quiet('Ad gönderilemedi')));
    }
    if (!late.length) return;
    const timer = setTimeout(() => late.forEach((send) => send()), 900);
    return () => clearTimeout(timer);
  }, [state.chains, docs, bonds, me, uid, cloud]);

  const need = useCallback(() => {
    if (!uid || !cloud.current) throw { code: 'unavailable' };
    return { uid, c: cloud.current };
  }, [uid, cloud]);

  /** Zincirin ortak kaydı yoksa açar */
  const groupFor = useCallback(
    async (chain: Chain, called: string[]): Promise<{ kod: string; made: boolean }> => {
      const { uid: id, c } = need();
      const now = latest.current.chains.find((x) => x.id === chain.id)?.ortak?.kod;
      if (now) return { kod: now, made: false };
      const kod = c.newCode();
      const p = newGroup(id, sideOf(chain, me, toISO(mondayOf(today))), called, today, Date.now());
      await c.groups.create(kod, p);
      setDocs((x) => ({ ...x, [kod]: p }));
      return { kod, made: true };
    },
    [need, me, today],
  );
  const invite = useCallback(
    async (chain?: Chain) => {
      const { uid: id, c } = need();
      const group = chain && (await groupFor(chain, []));
      const b = newBond(id, me, today, Date.now(), group && { kod: group.kod, chain: chain! });
      const kod = c.newCode();
      if (group) {
        await c.groups.open(group.kod, b.bitis);
        setDocs((x) => (x[group.kod] ? { ...x, [group.kod]: { ...x[group.kod]!, bitis: b.bitis } } : x));
      }
      await c.bonds.create(kod, b);
      setBonds((x) => ({ ...x, [kod]: b }));
      if (group?.made) dispatch({ type: 'together', id: chain!.id, tie: { kod: group.kod } });
      return kod;
    },
    [need, groupFor, me, today, dispatch],
  );
  const call = useCallback(
    async (chain: Chain, uids: string[]) => {
      const { c } = need();
      const { kod, made } = await groupFor(chain, uids);
      if (made) dispatch({ type: 'together', id: chain.id, tie: { kod } });
      else {
        await c.groups.call(kod, uids);
        setDocs((x) => (x[kod] ? { ...x, [kod]: { ...x[kod]!, cagrilan: [...new Set([...(x[kod]!.cagrilan ?? []), ...uids])] } } : x));
      }
    },
    [need, groupFor, dispatch],
  );
  const unlink = useCallback(
    async (l: Link) => {
      const { c } = need();
      await c.bonds.remove(l.kod);
      setBonds((x) => (x ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== l.kod)) : x));
      // Aynı zincire açık başka bağlantı kalmadıysa giriş de kapanır
      if (!l.grup || linksFrom(bonds ?? {}, uid!).some((x) => x.kod !== l.kod && x.grup === l.grup && x.until > Date.now())) return;
      await c.groups.open(l.grup, Date.now() - 1000).catch(quiet('Bağlantı kapatılamadı'));
    },
    [need, bonds, uid],
  );
  const read = useCallback(
    async (kod: string): Promise<Opened | null> => {
      if (!cloud.current) throw { code: 'unavailable' };
      const bond = await cloud.current.bonds.read(kod);
      if (bond) return { bond };
      const old = await cloud.current.groups.read(kod);
      const s = old?.k[old.acan];
      if (!old || !s) return null;
      return { old, bond: { kisiler: old.kisiler, acan: old.acan, bitis: old.bitis, ilk: old.ilk, grup: kod, zincir: { ad: s.zincir, hedef: s.hedef, birakma: s.birakma }, k: { [old.acan]: { ad: s.ad, resim: s.resim } } } };
    },
    [cloud],
  );
  const befriend = useCallback(
    async (kod: string, b: Bond) => {
      const { uid: id, c } = need();
      await c.bonds.join(kod, id, me, toISO(today));
      // Zaten arkadaşsanız ikinci kayıt durmaz
      const twice = Object.entries(bonds ?? {}).some(([k, x]) => k !== kod && x.kisiler.includes(b.acan) && x.kisiler.length === 2);
      if (twice) c.bonds.remove(kod).catch(quiet('İkinci kayıt silinemedi'));
    },
    [need, me, today, bonds],
  );
  const join = useCallback(
    async (kod: string, chain: Chain, add?: Action) => {
      const { uid: id, c } = need();
      await c.groups.join(kod, id, sideOf(chain, me, toISO(mondayOf(today))));
      const p = await c.groups.read(kod).catch(() => null);
      const kisi = Object.fromEntries((p ? (groupIn(kod, p, id)?.mates ?? []) : []).map((m) => [m.uid, m.ad]));
      if (p) setDocs((x) => ({ ...x, [kod]: p }));
      setAsked(({ [kod]: _in, ...x }) => x);
      if (add) dispatch(add);
      dispatch({ type: 'together', id: chain.id, tie: { kod, kisi } });
    },
    [need, me, today, dispatch],
  );
  const end = useCallback(
    (chain: Chain) => {
      const kod = chain.ortak?.kod;
      if (!chain.ortak) return;
      if (kod && uid && cloud.current) {
        const { groups } = cloud.current;
        const p = latest.current.docs[kod];
        const next = p?.acan === uid ? p.kisiler.find((k) => k !== uid) : undefined;
        (p && p.kisiler.length > 2 ? groups.leave(kod, uid, next) : groups.remove(kod).catch((e) => (p ? Promise.reject(e) : groups.leave(kod, uid)))).catch(quiet('Ayrılma gönderilemedi'));
        for (const l of linksFrom(bonds ?? {}, uid)) if (l.grup === kod) cloud.current.bonds.remove(l.kod).catch(quiet('Bağlantı silinemedi'));
      }
      dispatch({ type: 'together', id: chain.id, tie: null });
      const p = kod ? latest.current.docs[kod] : null;
      const keep = p && uid ? kept(chain, groupIn(kod!, p, uid), today) : null;
      if (keep) dispatch({ type: 'aim', id: chain.id, aim: keep });
    },
    [cloud, uid, bonds, dispatch, today],
  );

  return useMemo(() => {
    const groupOf = (c: Chain) => (uid && c.ortak?.kod ? groupIn(c.ortak.kod, docs[c.ortak.kod], uid) : null);
    const withOthers = (c: Chain) => {
      const g = groupOf(c);
      return g?.mates.length ? g : null;
    };
    const groups = state.chains.flatMap((c) => withOthers(c) ?? []);
    const friends = uid && bonds ? friendsFrom(bonds, groups, uid) : uid && closed ? friendsFrom({}, groups, uid) : null;
    const known = new Map((friends ?? []).map((f) => [f.uid, f]));
    const drop = (c: Chain, who: string) => {
      const kod = c.ortak?.kod;
      if (kod) cloud.current?.groups.leave(kod, who).catch(quiet('Çıkarılamadı'));
      // Kendisi çıkardı, "ayrıldı" haberi gelmesin
      const { [who]: _gone, ...kisi } = c.ortak?.kisi ?? {};
      dispatch({ type: 'together', id: c.id, tie: { ...c.ortak, kisi } });
    };
    return {
      me,
      uid: uid ?? '',
      friends,
      closed,
      links: uid && bonds ? linksFrom(bonds, uid) : [],
      // Yalnızca arkadaşlarımdan geleni göster
      calls: Object.entries(asked).flatMap(([kod, doc]) => (known.has(doc.acan) && doc.k[doc.acan] ? [{ kod, doc, from: kimlik(doc.k[doc.acan], null) }] : [])),
      groupOf,
      withOthers,
      invite,
      unlink,
      read,
      befriend,
      join,
      refuse: (kod) => {
        setAsked(({ [kod]: _no, ...x }) => x);
        if (uid) cloud.current?.groups.uncall(kod, uid).catch(quiet('Yanıt gönderilemedi'));
      },
      call,
      uncall: (c, who) => {
        if (c.ortak?.kod) cloud.current?.groups.uncall(c.ortak.kod, who).catch(quiet('Çağrı geri çekilemedi'));
      },
      drop,
      end,
      setAim: async (c, aim) => {
        const kod = c.ortak?.kod;
        if (!kod) return dispatch({ type: 'aim', id: c.id, aim });
        const old = groupOf(c)?.aim;
        await soon(need().c.groups.aim(kod, aim));
        // Kendi kaydındaki eski kopya da kalkar, yoksa birliktelik bitince geri gelirdi
        if (!aim && c.uc && c.uc.id === old?.id) dispatch({ type: 'aim', id: c.id, aim: null });
      },
      didAim: async (c, aim, gun) => {
        const done: Done = { ad: aim.ad, n: aim.n, gun };
        const kod = c.ortak?.kod;
        if (kod) await soon(need().c.groups.did(kod, aim.id, done));
        dispatch({ type: 'did', id: c.id, key: aim.id, done });
      },
      sendRay: async (c, m, week) => {
        const g = groupOf(c);
        if (g) await soon(need().c.groups.ray(g.kod, need().uid, withRay(g, m.uid, week)));
      },
      unfriend: (f) => {
        for (const c of state.chains) {
          const g = withOthers(c);
          if (g && g.mates.length === 1 && g.mates[0].uid === f.uid) end(c);
          else if (g?.called.includes(f.uid)) cloud.current?.groups.uncall(g.kod, f.uid).catch(quiet('Çağrı geri çekilemedi'));
        }
        if (f.kod) cloud.current?.bonds.remove(f.kod).catch(quiet('Arkadaşlık silinemedi'));
      },
      greet: (f) => {
        if (uid && f.kod) cloud.current?.bonds.write(f.kod, uid, { ...me, gordu: true }).catch(quiet('Haber işaretlenemedi'));
      },
    };
  }, [me, uid, docs, bonds, closed, asked, state.chains, invite, unlink, read, befriend, join, call, end, need, cloud, dispatch]);
}
export const linkUrl = (kod: string) => inviteUrl() + kod;
export { INVITE_DAYS };
/** Hata kodunu cümleye çevirir */
export const whyNot = (e: unknown): string => {
  const code = (e as { code?: string })?.code ?? '';
  return code === 'unavailable' ? iki('İnternet bağlantısı yok. Bağlanınca yeniden dene.', 'There’s no internet connection. Try again when you’re connected.') : code === 'permission-denied' ? iki('Bu şu an yapılamadı. Biraz sonra yeniden dene.', 'This couldn’t be done right now. Try again in a while.') : iki(`Olmadı, yeniden dene.${code ? ` (${code})` : ''}`, `It didn’t work, try again.${code ? ` (${code})` : ''}`);
};
