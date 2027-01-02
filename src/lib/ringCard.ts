import { RENK } from '../../ortak/renk';
import { ringArt } from './arcs';
import { wrapName } from './yearPage';

/** Kapanan halkanın paylaşılan görseli: dik, telefon ekranına ve hikâyeye sığar */
export const CARD = { width: 540, height: 675 };
export type CardInfo = { /** Zincirin adı */ name: string; /** Haftanın tarihi */ week: string; /** "Halka kapandı" */ title: string; /** Toplam gün */ sum: string; days: number; goal: number; /** Yılın kaçıncı ışığı */ nth: number; /** Ortadaki sayının altında */ lit: string };
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Kapanma ekranının resmi: koyu zemin, yanan halka, ortasında kaçıncı ışık olduğu. Kişinin adı, arkadaşı ve yazdığı cümle yer almaz */
export const ringCard = ({ name, week, title, sum, days, goal, nth, lit }: CardInfo): string => {
  const [cx, cy, r] = [270, 232, 138];
  const art = ringArt(cx, cy, r, days, goal, false, true);
  const big = wrapName(name, 470, 44, 24);
  const top = 478;
  const row = big.size * 1.12;
  const text = (y: number, size: number, t: string, fill: string, heavy = false) => `<text x="270" y="${y.toFixed(1)}" text-anchor="middle" font-family="${heavy ? 'Outfit_500Medium' : 'Outfit_400Regular'}" font-size="${size}" fill="${fill}">${safe(t)}</text>`;
  const below = top + row * (big.lines.length - 1);
  const glow = [[0, 0.62], [0.3, 0.3], [0.65, 0.08], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${RENK.dolgu}" stop-opacity="${a}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}" viewBox="0 0 ${CARD.width} ${CARD.height}"><defs><radialGradient id="i">${glow}</radialGradient><linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${RENK.acik}"/><stop offset="1" stop-color="${RENK.dolgu}"/></linearGradient></defs><rect width="540" height="675" fill="${RENK.white}"/><circle cx="${cx}" cy="${cy}" r="360" fill="url(#i)"/><path d="${art.lit}" fill="none" stroke="${RENK.dolgu}" stroke-width="${art.pen}" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="88" fill="url(#o)"/>${text(cy + 12, 58, String(nth), RENK.on, true)}${text(cy + 42, 20, lit, RENK.on, true)}${big.lines.map((l, i) => text(top + i * row, big.size, l, RENK.ink, true)).join('')}${text(below + 34, 22, `${week}, ${title}`, RENK.soft)}${text(below + 64, 20, sum, RENK.own)}${text(650, 19, 'Günebakan', RENK.mute, true)}</svg>`;
};
