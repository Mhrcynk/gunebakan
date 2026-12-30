import { chainYear, Day, toDay, WEEK } from './calendar';
import { Chain, closedCount, firstWeek, ringsOf, totalOf, totalText, yearAt } from './chains';
import { layoutFor } from './layout';

/** A4, bir birim bir punto */
export const PAPER = { width: 595, height: 842 };
/** Bir kâğıda sığan zincir. Fazlası ikinci kâğıda geçer */
export const PER_PAPER = 4;

/** Zincirin halkasının bulunduğu yıllar */
export const yearsOf = (c: Chain, today: Day): number[] => {
  // Yılbaşını aşan süreli zincir bölünmez, çoğunun geçtiği yıldadır
  if (c.weeks) return [chainYear(firstWeek(c) + Math.floor((c.weeks - 1) / 2) * WEEK)];
  const marks = Object.keys(c.days).map(toDay);
  const first = yearAt(c, toDay(c.start));
  const last = c.archived ? Math.max(first, ...marks.map((d) => yearAt(c, d))) : Math.max(first, yearAt(c, today));
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
};
/** Yılın sayfasındaki zincirler. Bitirilen zincir ancak kapanmış halkası varsa yer alır */
export const chainsIn = (chains: Chain[], year: number, today: Day): Chain[] =>
  chains.filter((c) => yearsOf(c, today).includes(year) && (!c.archived || closedCount(c, year) > 0));
export const paperYears = (chains: Chain[], today: Day): number[] =>
  [...new Set(chains.flatMap((c) => yearsOf(c, today)))].filter((y) => chainsIn(chains, y, today).length > 0).sort((a, b) => a - b);
/** İlk açılan yıl: içinde halka kapanan son yıl. Yılbaşında biten yılın sayfası açılır, yeni yılın ilk halkası kapanınca ona geçer */
export const openYear = (chains: Chain[], today: Day): number | undefined => {
  const years = paperYears(chains, today);
  return [...years].reverse().find((y) => chainsIn(chains, y, today).some((c) => closedCount(c, y) > 0)) ?? years[0];
};
export const papersOf = (chains: Chain[]): Chain[][] =>
  Array.from({ length: Math.ceil(chains.length / PER_PAPER) }, (_, i) => chains.slice(i * PER_PAPER, (i + 1) * PER_PAPER));

/** Bütün zincirlerde aynıysa yılın adı */
export const titleOf = (chains: Chain[], year: number): string => {
  const names = new Set(chains.filter((c) => !c.weeks).map((c) => c.titles[String(year)] ?? ''));
  return names.size === 1 ? [...names][0] : '';
};
export const sumOf = (c: Chain, year: number): string => {
  // Yılın son haftasında başlayan zincirin o haftası da sayılır, çizimde yeri yoktur
  const n = closedCount(c, year);
  return `${totalText(totalOf(c, year))}, ${n} halka`;
};

/** Harf sayısından tahmini en. Kâğıtta yazı kendiliğinden bölünmez */
const WIDE_LETTER = 0.6;
/** Adı en çok iki satıra böler, sığmazsa küçültür, en küçükte de sığmazsa kısaltır */
export const wrapName = (name: string, width: number, size: number, min = 9): { lines: string[]; size: number } => {
  const words = name.trim().split(/\s+/);
  for (let s = size; s >= min; s -= 0.5) {
    const max = Math.floor(width / (s * WIDE_LETTER));
    if (name.length <= max) return { lines: [name.trim()], size: s };
    // İki satırın boyu birbirine en yakın olan bölünme
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    const long = (l: string[]) => Math.max(l[0].length, l[1].length);
    const best = cuts.sort((a, b) => long(a) - long(b))[0];
    if (best && long(best) <= max) return { lines: best, size: s };
  }
  const max = Math.floor(width / (min * WIDE_LETTER));
  return { lines: [`${name.trim().slice(0, max - 1).trimEnd()}…`], size: min };
};

export type Cell = { chain: Chain; weeks: Day[]; /** Çizimin yeri ve ölçeği */ x: number; y: number; scale: number; /** Tarih yazacak kadar büyük mü, ay adının boyu */ nums: boolean; month: number; textX: number; textY: number; name: { lines: string[]; size: number }; note: number };
const TOP = 118;
const BOTTOM = 782;
const SIDE = 34;
/** Zincirlerin kâğıttaki yerleri: bir zincir kâğıdı kaplar, iki zincir yan yana, üç ve dört zincir iki sıra */
export const cellsOf = (chains: Chain[], year: number, titled = false): Cell[] => {
  const top = titled ? TOP + 16 : TOP;
  const cols = chains.length === 1 ? 1 : 2;
  const rows = Math.ceil(chains.length / 2);
  const w = (PAPER.width - SIDE * 2) / cols;
  const h = (BOTTOM - top) / rows;
  const [size, note] = chains.length === 1 ? [30, 14] : chains.length === 2 ? [21, 12] : [16, 10.5];
  const names = chains.map((c) => wrapName(c.name, w - 24, size));
  // Yan yana duran iki çizim aynı boyda olsun diye satırdaki en uzun ada yer ayrılır
  const room = (row: number) => 16 + Math.max(...names.slice(row * 2, row * 2 + 2).map((n) => n.lines.length * n.size * 1.2)) + note * 1.5;
  return chains.map((chain, i) => {
    const weeks = ringsOf(chain, year);
    const l = layoutFor(weeks.length);
    // Çizimin gerçek sınırı: halkalar ve ışınları
    const pad = l.radius * 1.55;
    const halfW = Math.max(...l.spots.map((s) => Math.abs(s.x))) + pad;
    const halfH = Math.max(...l.spots.map((s) => Math.abs(s.y))) + pad;
    const row = Math.floor(i / 2);
    const name = names[i];
    const text = room(row);
    const scale = Math.min((w - 12) / (halfW * 2), (h - text - 14) / (halfH * 2), 0.95);
    const alone = cols === 2 && i === chains.length - 1 && i % 2 === 0;
    const cx = cols === 1 || alone ? PAPER.width / 2 : SIDE + w * (i % 2) + w / 2;
    const cy = top + h * row + (h - text) / 2;
    return { chain, weeks, x: cx, y: cy, scale, nums: scale >= 0.55, month: Math.max(12, Math.min(17, 7.4 / scale)), textX: cx, textY: cy + halfH * scale + 14 + name.size * 0.8, name, note };
  });
};
