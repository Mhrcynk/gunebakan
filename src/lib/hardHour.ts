import { dil, iki } from '../../ortak/dil';
import Kayit from '../../public/gecer/kayit.js';

import { localToday, toISO } from './calendar';

/** Geç kalan haber "yaklaşıyor" diyemez */
const WINDOW = 15 * 60_000;

/** Sigarayı Bırak'ta "Önceden haber ver" açıksa en zor saatin on beş dakika öncesi. Göndericinin duvar saatiyle çalışır (bildirim/gonderici.ts). Yoksa null */
export const hardHour = (raw: unknown, sent: Record<string, string> | undefined, wall: Date, base: string) => {
  const s = Kayit.onar(raw);
  const tek = s.tek as { birak?: { g: string }; haber?: { d: number } };
  const today = toISO(localToday(wall));
  const quit = tek.birak?.g;
  if (!tek.haber?.d || !quit || quit > today) return null;
  const minute = Kayit.haberSaati(s, today);
  const key = `${today}-zor`;
  if (minute === null || sent?.[key]) return null;
  const late = wall.getTime() - (new Date(wall).setHours(0, 0, 0, 0) + minute * 60_000);
  if (late < 0 || late > WINDOW) return null;
  return { key, topic: 'zor', body: { title: iki('Zor saatin yaklaşıyor', 'Your hard hour is coming'), body: Kayit.haberSozu(s, today), tag: key, url: `${base}gecer/`, lang: dil(), actions: [] } };
};
