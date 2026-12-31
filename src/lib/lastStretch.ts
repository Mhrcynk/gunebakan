import { type AimState } from './aim';
import { type Day, WEEK } from './calendar';

/** Son düzlük: zincirin ucuna en çok bu kadar halka kalınca yılın sekizi yerine yalnızca son halkalar çizilir (31 Aralık 2026) */
export const NEAR = 4;
/** Çizimin kutusu */
export const STRETCH = { width: 390, height: 545 };
/** Arkada duran kapanmış halka sayısı */
export const BEHIND = 3;
/** Halkaların yeri ve yarıçapı: üç eski hafta, bu hafta, kalanlar, en sonda uç. Uca doğru büyür. Anahtar: bu haftadan sonra kaç hafta var */
const WAY: Record<number, [number, number, number][]> = {
  0: [[22, 508, 17], [62, 472, 20], [118, 424, 25], [195, 262, 84]],
  1: [[22, 508, 17], [64, 474, 20], [124, 424, 25], [236, 348, 45], [178, 150, 74]],
  2: [[22, 508, 17], [64, 474, 20], [124, 426, 25], [214, 374, 38], [290, 288, 33], [184, 126, 67]],
  3: [[22, 508, 17], [66, 474, 20], [128, 428, 24], [212, 392, 35], [292, 326, 31], [246, 254, 31], [186, 118, 62]],
  4: [[22, 508, 17], [66, 474, 20], [128, 430, 23], [202, 406, 31], [280, 362, 28], [312, 288, 28], [256, 226, 28], [176, 104, 61]],
};
export type Stop = { week: Day; x: number; y: number; r: number };
/** Uca az kaldıysa durakları verir, değilse null. İzinli hafta araya girip yolu uzatırsa sekiz durur */
export const stretchOf = (s: AimState | null, end: Day | null, current: Day): Stop[] | null => {
  if (!s || end === null || s.kind !== 'going' || s.left > NEAR) return null;
  const way = WAY[(end - current) / WEEK];
  return way ? way.map(([x, y, r], i) => ({ week: current + (i - BEHIND) * WEEK, x, y, r })) : null;
};
/** Halkaların arasındaki noktalı yol */
export const wayBetween = (stops: Stop[], sun: number): string =>
  stops.slice(1).map((b, i) => {
    const a = stops[i];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [(b.x - a.x) / long, (b.y - a.y) / long];
    const stop = b.r + (i === stops.length - 2 ? sun : 7);
    const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    return `M${p(a.x + ux * (a.r + 7), a.y + uy * (a.r + 7))}L${p(b.x - ux * stop, b.y - uy * stop)}`;
  }).join('');
