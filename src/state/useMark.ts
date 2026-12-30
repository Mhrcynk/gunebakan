import { router } from 'expo-router';

import { mondayOf, toISO } from '@/lib/calendar';
import { Chain, goalOf, isWaiting, nightAsk } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { playDrawing } from '@/lib/sound';
import { useStore } from './store';

/**
 * "Bugün yaptım": işaretler, halka kapandıysa kutlamayı, değilse gün sayfasını açar.
 * inPlace: gün sayfası açılmaz, parça olduğu yerde karalanır (ana ekrandaki güneş).
 */
export const useMark = (inPlace = false) => {
  const { state, today, markDay } = useStore();
  // Zincirin içinden açılan gün sayfasında "Zincire git" durmaz
  const from = inPlace ? null : { zincir: '1' };
  /** sure: hangi gün olduğu belli, gece de sorulmaz */
  return (c: Chain, sure = false) => {
    if (isWaiting(c, today)) return;
    const to = (more: Record<string, string>) => ({ pathname: '/day/[id]' as const, params: { id: c.id, ...more, ...from } });
    if (c.days[toISO(today)]) return router.push(to({}));
    // Gece yarısı geçtiyse "bugün" dünü de anlatabilir: önce hangi gün olduğu sorulur
    if (!sure && nightAsk(c, new Date(), today)) return router.push(to({ sor: '1' }));
    const r = markDay(c.id, 1);
    if (inPlace && !r.closes && !r.comeback) return playDrawing(r.index, false, state.sound, arcsOf(goalOf(c, mondayOf(today))));
    router.push({ ...to({ play: String(r.index), comeback: r.comeback ? '1' : '' }), pathname: r.closes ? '/closing/[id]' : '/day/[id]' });
  };
};
