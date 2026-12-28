import { router } from 'expo-router';

import { Day, toISO } from '@/lib/calendar';
import { Chain, isWaiting, Mark } from '@/lib/chains';
import { useStore } from './store';

/** "Bugün yaptım": işaretler, halka kapandıysa kutlamayı, değilse gün sayfasını açar */
export const useMark = () => {
  const { today, markDay } = useStore();
  return (c: Chain, mark: Mark = 1, day: Day = today) => {
    if (isWaiting(c, today)) return;
    if (c.days[toISO(day)]) return router.push({ pathname: '/day/[id]', params: { id: c.id } });
    const r = markDay(c.id, mark, day);
    if (day !== today) return;
    router.push({ pathname: r.closes ? '/closing/[id]' : '/day/[id]', params: { id: c.id, play: String(r.index), comeback: r.comeback ? '1' : '' } });
  };
};
