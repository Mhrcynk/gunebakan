import { ACIK } from '../../ortak/renk';
import { ringArt, yearRay } from './pencil';
import { wrapName } from './yearPage';

/** Kapanan halkanın paylaşılan görseli: dik, telefon ekranına ve hikâyeye sığar */
export const CARD = { width: 540, height: 675 };
export type CardInfo = { /** Zincirin adı */ name: string; /** Haftanın tarihi */ week: string; /** "Halka kapandı" */ title: string; /** Toplam gün ve ışın */ sum: string; days: number; goal: number; of: number; /** Yılın güneşi */ rays: number; total: number; seed: number };
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Renkler hep açık görünümündür. Görselde kişinin adı, arkadaşı ve yazdığı cümle yer almaz */
export const ringCard = ({ name, week, title, sum, days, goal, of, rays, total, seed }: CardInfo): string => {
  const [cx, cy, r] = [270, 250, 118];
  const art = ringArt(cx, cy, r, days, goal, 0, seed, of);
  const sun = Array.from({ length: total }, (_, i) => {
    const won = i < rays;
    const a = yearRay(cx, cy, r, i, total, won);
    const last = i === rays - 1;
    return `<line x1="${a.x1.toFixed(1)}" y1="${a.y1.toFixed(1)}" x2="${a.x2.toFixed(1)}" y2="${a.y2.toFixed(1)}" stroke="${last ? ACIK.sun : won ? ACIK.ink : ACIK.faint}" stroke-width="${(a.width * (last ? 1.2 : 1)).toFixed(1)}"/>`;
  }).join('');
  const hatch = art.hatch.map((h) => `<path d="${h.d}" stroke="${ACIK[h.color as keyof typeof ACIK]}" stroke-width="${h.width}" stroke-opacity="${h.opacity}"/>`).join('');
  const big = wrapName(name, 470, 44, 24);
  const top = 490;
  const row = big.size * 1.12;
  const text = (y: number, size: number, t: string, fill: string, heavy = false) => `<text x="270" y="${y.toFixed(1)}" text-anchor="middle" font-family="${heavy ? 'Nunito_900Black' : 'Nunito_600SemiBold'}" font-size="${size}" fill="${fill}">${safe(t)}</text>`;
  const below = top + row * (big.lines.length - 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}" viewBox="0 0 ${CARD.width} ${CARD.height}"><rect width="540" height="675" fill="${ACIK.sand}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${sun}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ACIK.tint}"/>${hatch}<path d="${art.ink}" stroke="${ACIK.ink}" stroke-width="${art.pen}"/></g>${big.lines.map((l, i) => text(top + i * row, big.size, l, ACIK.ink, true)).join('')}${text(below + 34, 22, `${week}, ${title}`, ACIK.ink)}${text(below + 64, 20, sum, ACIK.mute)}${text(650, 19, 'Günebakan', ACIK.own, true)}</svg>`;
};
