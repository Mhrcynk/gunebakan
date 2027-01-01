import { iki } from '../../ortak/dil';
import { Day, formatWeek, mondayOf, toDay } from './calendar';
import { allPages, Chain } from './chains';

/** Zor anda geri gelen kendi sözü: en son yazılan haftanın cümlesi, yoksa başlarken yazılan neden. Bu haftanınki daha yeni yazıldı, sayılmaz. Hiç yazılmadıysa null, yerine bir şey uydurulmaz */
export const ownWord = (c: Chain, today: Day, /** Haftan'da yazılanlar. Zincirin kendi sözü yoksa en yenisi */ week: Record<string, string> = {}): { text: string; from: string } | null => {
  const page = allPages(c).find((p) => p.line.trim() && p.week < mondayOf(today));
  if (page) return { text: page.line.trim(), from: iki(`${formatWeek(page.week)} haftasında yazmıştın`, `You wrote this the week of ${formatWeek(page.week)}`) };
  if (c.why.trim()) return { text: c.why.trim(), from: iki('Başlarken yazmıştın', 'You wrote this when you started') };
  const last = Object.keys(week).filter((k) => week[k].trim() && toDay(k) < mondayOf(today)).sort().pop();
  return last ? { text: week[last].trim(), from: iki(`${formatWeek(toDay(last))} haftasında yazmıştın`, `You wrote this the week of ${formatWeek(toDay(last))}`) } : null;
};
