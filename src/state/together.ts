import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { kimlik } from '../../ortak/profil';
import { Day, mondayOf, toISO } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import type { Cloud } from '@/lib/cloud';
import { Friend, friendIn, INVITE_URL, newInvite, Pair, sameSide, sideOf } from '@/lib/together';
import type { Action, AppState } from './model';

export type Together = {
  /** Ekranlarda görünen ad soyad ve resim */
  me: { ad: string; resim: string };
  /** Girilmediyse boş: davet için Google hesabı gerekir */
  uid: string;
  friendOf: (c: Chain) => Friend | null;
  pairOf: (c: Chain) => Pair | null;
  /** Bağlantıyı döner. Zincirin eski daveti varsa silinir */
  invite: (c: Chain) => Promise<string>;
  read: (kod: string) => Promise<Pair | null>;
  /** Davete bu zincirle katılır. Zincir yeniyse add, katılım kabul edilince işlenir */
  join: (kod: string, c: Chain, friend: string, add?: Action) => Promise<void>;
  /** Birlikte yapmayı bitirir ya da daveti geri çeker. Zincir ve günler durur */
  end: (c: Chain) => void;
};
type Props = { cloud: { current: Cloud | null }; uid: string | undefined; account: { name: string; photo: string; email: string }; state: AppState; today: Day; dispatch: (a: Action) => void };

/** Ortak kayıtları dinler, kendi tarafını güncel tutar */
export function useTogether({ cloud, uid, account, state, today, dispatch }: Props): Together {
  const [pairs, setPairs] = useState<Record<string, Pair | null>>({});
  const me = useMemo(() => kimlik(state.profile, { ad: account.name, resim: account.photo, eposta: account.email }), [state.profile, account.name, account.photo, account.email]);
  const codes = [...new Set(state.chains.flatMap((c) => c.ortak?.kod ?? []))].sort().join();
  const chains = useRef(state.chains);
  chains.current = state.chains;

  useEffect(() => {
    if (!uid || !codes || !cloud.current) return setPairs({});
    const all = codes.split(',').map((kod) => cloud.current!.pairs.watch(kod, (p) => setPairs((x) => ({ ...x, [kod]: p }))));
    return () => all.forEach((stop) => stop());
  }, [uid, codes, cloud]);

  // Kayıt silindiyse arkadaş ayrılmış ya da davet başka cihazda geri çekilmiştir
  useEffect(() => {
    for (const c of state.chains) {
      const kod = c.ortak?.kod;
      if (!kod || !(kod in pairs)) continue;
      const p = pairs[kod];
      if (!p || !uid || !p.kisiler.includes(uid)) dispatch({ type: 'together', id: c.id, tie: c.ortak?.ad ? { gitti: c.ortak.ad } : null });
      else {
        // Arkadaş adını değiştirdiyse burada da değişir
        const f = friendIn(p, uid);
        if (f && c.ortak?.ad && c.ortak.ad !== f.ad) dispatch({ type: 'together', id: c.id, tie: { ...c.ortak, ad: f.ad } });
      }
    }
  }, [pairs, state.chains, uid, dispatch]);

  // Kendi tarafım değiştiyse gönder. Kısa beklenir ki başka cihazdaki işaret önce buraya gelsin
  useEffect(() => {
    if (!uid) return;
    const late = state.chains.flatMap((c) => {
      const kod = c.ortak?.kod;
      const p = kod ? pairs[kod] : null;
      if (!kod || !p || !p.kisiler.includes(uid)) return [];
      const kept = p.k[uid]?.izle;
      const side = { ...sideOf(c, me, p.ilk), ...(kept ? { izle: kept } : null) };
      return sameSide(side, p.k[uid]) ? [] : [() => cloud.current?.pairs.write(kod, uid, side).catch((e) => console.warn('Ortak kayıt yazılamadı', e))];
    });
    if (!late.length) return;
    const timer = setTimeout(() => late.forEach((send) => send()), 900);
    return () => clearTimeout(timer);
  }, [state.chains, pairs, me, uid, cloud]);

  const invite = useCallback(
    async (c: Chain) => {
      if (!uid || !cloud.current) throw { code: 'unavailable' };
      const kod = cloud.current.pairs.newCode();
      const p = newInvite(uid, sideOf(c, me, toISO(mondayOf(today))), today, Date.now());
      await cloud.current.pairs.create(kod, p);
      const old = chains.current.find((x) => x.id === c.id)?.ortak?.kod;
      if (old) cloud.current.pairs.remove(old).catch(() => {});
      setPairs((x) => ({ ...x, [kod]: p }));
      dispatch({ type: 'together', id: c.id, tie: { kod } });
      return INVITE_URL + kod;
    },
    [uid, cloud, me, today, dispatch],
  );
  const join = useCallback(
    async (kod: string, c: Chain, friend: string, add?: Action) => {
      if (!uid || !cloud.current) throw { code: 'unavailable' };
      const ilk = toISO(mondayOf(today));
      await cloud.current.pairs.join(kod, uid, sideOf(c, me, ilk), ilk);
      if (add) dispatch(add);
      dispatch({ type: 'together', id: c.id, tie: { kod, ad: friend } });
    },
    [uid, cloud, me, today, dispatch],
  );
  const end = useCallback(
    (c: Chain) => {
      if (!c.ortak) return;
      if (c.ortak.kod) cloud.current?.pairs.remove(c.ortak.kod).catch(() => {});
      dispatch({ type: 'together', id: c.id, tie: null });
    },
    [cloud, dispatch],
  );
  const read = useCallback((kod: string) => cloud.current?.pairs.read(kod) ?? Promise.reject({ code: 'unavailable' }), [cloud]);

  return useMemo(() => {
    const pairOf = (c: Chain) => (c.ortak?.kod ? (pairs[c.ortak.kod] ?? null) : null);
    return { me, uid: uid ?? '', pairOf, friendOf: (c) => (uid ? friendIn(pairOf(c), uid) : null), invite, read, join, end };
  }, [me, uid, pairs, invite, read, join, end]);
}
/** Hata kodunu cümleye çevirir */
export const whyNot = (e: unknown): string => {
  const code = (e as { code?: string })?.code ?? '';
  return code === 'unavailable' ? 'İnternet bağlantısı yok. Bağlanınca yeniden dene.' : code === 'permission-denied' ? 'Bu şu an yapılamadı. Biraz sonra yeniden dene.' : `Olmadı, yeniden dene.${code ? ` (${code})` : ''}`;
};
