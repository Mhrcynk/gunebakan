/** Ayın sayfası: bir ayın halkaları ve o ay yan uygulamalarda yapılan iş. Hafta, pazartesisinin ayına sayılır */
import { cogul, iki } from '../../ortak/dil';
import { Day, mondayOf, monthOf, months, toDay, toISO, WEEK, yearOf } from './calendar';
import { allPages, Chain, countIn, endOf, firstWeek, isClosed, restsIn, Seen } from './chains';
import { type SisterId, type SisterNotes, noteOf, sisterOf } from './sisters';

/** '2027-03' */
export type Month = string;
export const monthKey = (day: Day): Month => toISO(mondayOf(day)).slice(0, 7);
const start = (m: Month) => toDay(`${m}-01`);
/** delta: 1 sonraki, -1 önceki */
const step = (m: Month, delta: number): Month => toISO(Date.UTC(yearOf(start(m)), monthOf(start(m)) + delta, 1)).slice(0, 7);
export const weeksOfMonth = (m: Month): Day[] => {
  const first = mondayOf(start(m)) < start(m) ? mondayOf(start(m)) + WEEK : start(m);
  const out: Day[] = [];
  for (let w = first; w < start(step(m, 1)); w += WEEK) out.push(w);
  return out;
};

const at = (m: Month) => monthOf(start(m));
const IN = ['Ocakta', 'Şubatta', 'Martta', 'Nisanda', 'Mayısta', 'Haziranda', 'Temmuzda', 'Ağustosta', 'Eylülde', 'Ekimde', 'Kasımda', 'Aralıkta'];
const TO = ['Ocağa', 'Şubata', 'Marta', 'Nisana', 'Mayısa', 'Hazirana', 'Temmuza', 'Ağustosa', 'Eylüle', 'Ekime', 'Kasıma', 'Aralığa'];
export const monthName = (m: Month) => months()[at(m)];
/** Yılı gerekiyorsa yanında yazar */
export const monthTitle = (m: Month, today: Day) => (yearOf(start(m)) === yearOf(mondayOf(today)) ? monthName(m) : `${monthName(m)} ${yearOf(start(m))}`);
export const inMonth = (m: Month) => iki(IN[at(m)], `In ${monthName(m)}`);
export const toNext = (m: Month) => iki(`${TO[at(step(m, 1))]} geç`, `Go to ${monthName(step(m, 1))}`);

export type MonthRow = { chain: Chain; weeks: Day[]; days: number; /** O ay ne yapıldı */ note: string; sister: SisterId | null };
export type MonthPage = { rows: MonthRow[]; rings: number; closed: number; days: number; /** O ay yazılan son cümle */ line: string };
export const monthPage = (chains: Chain[], sisters: SisterNotes, m: Month, /** Haftan'da yazılan cümleler */ lines: Record<string, string> = {}): MonthPage => {
  const all = weeksOfMonth(m);
  const rows = chains.flatMap((chain): MonthRow[] => {
    const weeks = all.filter((w) => w >= firstWeek(chain) && w < endOf(chain) && !restsIn(chain, w));
    const days = weeks.reduce((t, w) => t + countIn(chain, w), 0);
    // Bitirilen zincir o ay hiç yapılmadıysa boş halkalarıyla durmaz
    if (!weeks.length || (chain.archived && !days)) return [];
    const link = sisterOf(sisters, chain.id);
    const work = link && noteOf(sisters[link.sister.id], 'aylar', m);
    const waves = Object.entries(chain.waves ?? {}).reduce((t, [day, n]) => (monthKey(toDay(day)) === m ? t + n : t), 0);
    const said = [days && iki(`${days} gün${chain.quit ? ' direndin' : ''}`, `${cogul(days, 'day')}${chain.quit ? ' resisted' : ''}`), waves && iki(`${waves} dalga geçti`, `${cogul(waves, 'wave')} passed`)].filter(Boolean).join(', ');
    return [{ chain, weeks, days, note: work || said || iki('İşaret yok', 'No marks'), sister: work ? link!.sister.id : null }];
  });
  const pages = [...chains.flatMap(allPages), ...Object.entries(lines).map(([k, line]) => ({ week: toDay(k), line }))].filter((p) => p.line && all.includes(p.week)).sort((a, b) => a.week - b.week);
  return {
    rows,
    rings: rows.reduce((t, r) => t + r.weeks.length, 0),
    closed: rows.reduce((t, r) => t + r.weeks.filter((w) => isClosed(r.chain, w)).length, 0),
    days: rows.reduce((t, r) => t + r.days, 0),
    line: pages[pages.length - 1]?.line ?? '',
  };
};
/** Önce yapılan söylenir: hiç halka kapanmadıysa gün sayısı */
export const monthSum = (p: Pick<MonthPage, 'rings' | 'closed' | 'days'>) =>
  !p.closed ? iki(`Toplam ${p.days} gün`, `${cogul(p.days, 'day')} in total`) : p.rings === 1 ? iki('Halkan kapandı', 'Your ring closed') : p.closed === p.rings ? iki(`${p.rings} halkanın hepsi kapandı`, `All ${p.rings} rings closed`) : iki(`${p.rings} halkanın ${p.closed} tanesi kapandı`, `${p.closed} of ${p.rings} rings closed`);

const lived = (chains: Chain[], m: Month) => monthPage(chains, {}, m).days > 0;
/** Son halkası da geçmiş, içinde en az bir gün olan aylar. Eskiden yeniye */
export const monthsOf = (chains: Chain[], today: Day): Month[] => {
  if (!chains.length) return [];
  const now = monthKey(today);
  const out: Month[] = [];
  for (let m = monthKey(Math.min(...chains.map(firstWeek))); m < now; m = step(m, 1)) if (lived(chains, m)) out.push(m);
  return out;
};
/** Ayın son halkasından sonra uygulama açılınca bir kez gösterilecek ay. Boş geçen ay gösterilmez, yılın son ayını yeni yıl ekranı anlatır */
export const dueMonth = (chains: Chain[], seen: Seen, today: Day): Month | null => {
  const m = step(monthKey(today), -1);
  return (seen.month ?? '') >= m || at(m) === 11 || !lived(chains, m) ? null : m;
};
