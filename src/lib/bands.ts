/** Haftanın günlerinde yazan tatil ve izin şeritleri (OffBand.tsx çizer) */
import { iki } from '../../ortak/dil';
import { DAY, Day, toISO } from './calendar';
import { type Chain, endOf } from './chains';
import { holidayOf, longHoliday, offOf } from './workdays';

export type Band = { /** Haftanın kaçıncı günü */ i: number; n: number; kind: 'tatil' | 'izin'; word: string };
/** Haftanın iş günlerindeki tatil ve izinler, arka arkaya olanlar tek şerit. İşaretlenen gün şeride girmez. Zincir başlamadan önceki tatil de yazar */
export const bandsOf = (chain: Chain, week: Day): Band[] => {
  const out: Band[] = [];
  for (let i = 0; i < 5; i++) {
    const day = week + i * DAY;
    const kind = day >= endOf(chain) || chain.days[toISO(day)] ? null : offOf(chain, day);
    if (kind !== 'tatil' && kind !== 'izin') continue;
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.i + last.n === i) last.n++;
    else out.push({ i, n: 1, kind, word: '' });
  }
  return out.map((b) => {
    const name = holidayOf(week + b.i * DAY) ?? '';
    const feast = longHoliday(week + b.i * DAY);
    return { ...b, word: b.kind === 'izin' ? (b.n > 2 ? iki('yıllık izin', 'annual leave') : iki('izin', 'off')) : feast && b.n > 1 ? (b.n > 3 ? name : iki('bayram', 'holiday')) : iki('tatil', b.n > 1 ? 'holiday' : 'off') };
  });
};
