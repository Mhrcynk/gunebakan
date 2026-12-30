import { router } from 'expo-router';

import { Day, mondayOf, toISO } from '@/lib/calendar';
import { Chain, goalOf, isWaiting, Mark } from '@/lib/chains';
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
  return (c: Chain, mark: Mark = 1, day: Day = today) => {
    if (isWaiting(c, today)) return;
    if (c.days[toISO(day)]) return router.push({ pathname: '/day/[id]', params: { id: c.id, ...from } });
    const r = markDay(c.id, mark, day);
    if (day !== today) return;
    if (inPlace && !r.closes && !r.comeback) return playDrawing(r.index, false, state.sound, arcsOf(goalOf(c, mondayOf(today))));
    router.push({ pathname: r.closes ? '/closing/[id]' : '/day/[id]', params: { id: c.id, play: String(r.index), comeback: r.comeback ? '1' : '', ...from } });
  };
};
