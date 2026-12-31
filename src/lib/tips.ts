/**
 * Bir kez çıkan ipuçları. Ana ekranda aynı anda en çok biri durur, "Tamam" deyince bir daha gelmez (seen.tips).
 * Sıra: önce kaydın güvende olması, ilk halka kapanınca zincirin ucu.
 */
import { Day, mondayOf, WEEK } from './calendar';
import { Chain, countIn, firstWeek, isClosed, isLive, Seen } from './chains';

/** ilk: ilk zinciri kurma sayfası bir kez kendiliğinden açıldı */
export type TipId = 'ilk' | 'kur' | 'giris' | 'guven' | 'zincir' | 'uc';
export type HomeTip = { id: 'kur' | 'giris' | 'guven' } | { id: 'uc'; chain: string };
type Facts = {
  chains: Chain[];
  seen: Seen;
  today: Day;
  /** iPhone'da Safari: ana ekrana eklenebilir */
  install: boolean;
  /** Google ile girilebilir ama girilmemiş */
  out: boolean;
};
export const isSeen = (seen: Seen, id: TipId) => !!seen.tips?.[id];

export const homeTip = ({ chains, seen, today, install, out }: Facts): HomeTip | null => {
  // İlk gün işaretlenmeden hiçbir şey anlatılmaz
  if (!chains.some((c) => Object.keys(c.days).length)) return null;
  if (install && !isSeen(seen, 'kur')) return { id: 'kur' };
  const closed = (c: Chain) => {
    for (let w = firstWeek(c); w <= mondayOf(today); w += WEEK) if (countIn(c, w) && isClosed(c, w)) return true;
    return false;
  };
  // Biri ilk günden sonra, öteki kaybedilecek bir halka birikince. Art arda çıkmazlar
  const loss = chains.some(closed) ? 'guven' : 'giris';
  if (out && !isSeen(seen, loss)) return { id: loss };
  if (isSeen(seen, 'uc') || chains.some((c) => c.uc || c.ortak?.uc || c.yapilan)) return null;
  const chain = chains.find((c) => isLive(c, today) && c.weeks !== 1 && !c.ortak?.kod && closed(c));
  return chain ? { id: 'uc', chain: chain.id } : null;
};
