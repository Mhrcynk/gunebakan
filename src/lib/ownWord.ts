import { Day, formatWeek, mondayOf } from './calendar';
import { allPages, Chain } from './chains';

/** Zor anda geri gelen kendi sözü: en son yazılan haftanın cümlesi, yoksa başlarken yazılan neden. Bu haftanınki daha yeni yazıldı, sayılmaz. Hiç yazılmadıysa null, yerine bir şey uydurulmaz */
export const ownWord = (c: Chain, today: Day): { text: string; from: string } | null => {
  const page = allPages(c).find((p) => p.line.trim() && p.week < mondayOf(today));
  if (page) return { text: page.line.trim(), from: `${formatWeek(page.week)} haftasında yazmıştın` };
  return c.why.trim() ? { text: c.why.trim(), from: 'Başlarken yazmıştın' } : null;
};
