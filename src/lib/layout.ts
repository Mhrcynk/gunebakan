import { Day, monthOf, months } from './calendar';

/** Halkaların dizilişi. x, y merkeze göre; nx, ny ışınların baktığı dış yön. */
export type Spot = { x: number; y: number; nx: number; ny: number };
export type Layout = { kind: 'one' | 'circle' | 'eight'; upper: number; radius: number; spots: Spot[] };

const eight = (count: number, R: number, D: number, squash: number): Spot[] => {
  const alpha = Math.asin(R / D);
  const L = Math.sqrt(D * D - R * R);
  const S = 900;
  const pts: [number, number][] = [];
  const push = (x: number, y: number) => pts.push([x, y * squash]);
  for (let i = 0; i <= S; i++) push((L * Math.sin(alpha) * i) / S, (-L * Math.cos(alpha) * i) / S);
  for (let i = 1; i <= S; i++) {
    const t = -alpha + ((Math.PI + 2 * alpha) * i) / S;
    push(R * Math.cos(t), -D - R * Math.sin(t));
  }
  for (let i = 1; i <= S; i++) push(-L * Math.sin(alpha) * (1 - i / S), -L * Math.cos(alpha) * (1 - i / S));
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const loop = (n: number, down: boolean): Spot[] => {
    const out: Spot[] = [];
    let k = 1;
    for (let j = 1; j <= n; j++) {
      const target = (len[len.length - 1] * j) / (n + 1);
      while (len[k] < target) k++;
      const tx = pts[k][0] - pts[k - 1][0];
      const ty = pts[k][1] - pts[k - 1][1];
      const m = Math.hypot(tx, ty);
      out.push(down ? { x: pts[k][0], y: -pts[k][1], nx: -ty / m, ny: -tx / m } : { x: pts[k][0], y: pts[k][1], nx: -ty / m, ny: tx / m });
    }
    return out;
  };
  const upper = Math.ceil((count - 1) / 2);
  return [{ x: 0, y: 0, nx: 1, ny: 0 }, ...loop(upper, false), ...loop(count - 1 - upper, true)];
};

const store = new Map<string, Layout>();
/** 1 halka tek, 12 haftaya kadar çember, daha uzunu sekiz. Dikey tutunca kum saati, yatay tutunca sonsuzluk. */
export const layoutFor = (count: number, wide = false): Layout => {
  const key = `${count}${wide}`;
  const hit = store.get(key);
  if (hit) return hit;
  let made: Layout;
  if (count === 1) made = { kind: 'one', upper: 0, radius: 100, spots: [{ x: 0, y: 0, nx: 0, ny: -1 }] };
  else if (count <= 12) {
    const R = 138;
    made = {
      kind: 'circle',
      upper: 0,
      radius: Math.min(36, R * Math.sin(Math.PI / count) * 0.68),
      spots: Array.from({ length: count }, (_, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / count;
        return { x: R * Math.cos(a), y: R * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) };
      }),
    };
  } else {
    const upper = Math.ceil((count - 1) / 2);
    const spots = wide ? eight(count, 150, 211, 1.047).map((s) => ({ x: s.y, y: -s.x, nx: s.ny, ny: -s.nx })) : eight(count, 162, 228, 0.769);
    made = { kind: 'eight', upper, radius: Math.min(20, (12.5 * 27) / (upper + 1)), spots };
  }
  store.set(key, made);
  return made;
};

/** Halkaları bağlayan çizgiler. Sekizde her göz ortadaki ilk halkaya bağlanır. */
export const linksOf = (l: Layout, cx: number, cy: number, /** Yalnızca ucundaki halkası buna uyan çizgiler */ only: (i: number) => boolean = () => true, /** Çizgi halkanın ne kadar dışında başlar */ away = 3): string => {
  const k = Math.min(1.7, l.radius / 12.5);
  const g = l.radius + away * k;
  let d = '';
  const link = (a: Spot, b: Spot) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len <= 2 * g) return;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    d += `M${(cx + a.x + ux * g).toFixed(1)} ${(cy + a.y + uy * g).toFixed(1)}L${(cx + b.x - ux * g).toFixed(1)} ${(cy + b.y - uy * g).toFixed(1)}`;
  };
  l.spots.forEach((s, i) => {
    if (!i || !only(i)) return;
    const eightShape = l.kind === 'eight';
    link(eightShape && i === l.upper + 1 ? l.spots[0] : l.spots[i - 1], s);
    if (eightShape && (i === l.upper || i === l.spots.length - 1)) link(s, l.spots[0]);
  });
  return d;
};

/** İlk halkadan ikinciye giden yön oku */
export const arrowOf = (l: Layout, cx: number, cy: number): string => {
  if (l.spots.length < 2) return '';
  const [a, b] = l.spots;
  const k = Math.min(1.7, l.radius / 12.5);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const mx = cx + (a.x + b.x) / 2;
  const my = cy + (a.y + b.y) / 2;
  const p = (f: number, s: number) => `${(mx + ux * f - uy * s).toFixed(1)} ${(my + uy * f + ux * s).toFixed(1)}`;
  return `M${p(4.5 * k, 0)}L${p(-4 * k, 4.5 * k)}L${p(-4 * k, -4.5 * k)}Z`;
};

export type MonthLabel = { label: string; x: number; y: number; /** Ayın ilk haftasının sırası */ i: number };
export const monthLabels = (l: Layout, weeks: Day[], cx: number, cy: number, wide = false, /** Yazı boyu: büyüdükçe ad halkalardan içeri kayar */ size = 12): MonthLabel[] => {
  const big = size / 12;
  if (l.kind === 'one') return [];
  const seen = new Set<number>();
  const out: MonthLabel[] = [];
  weeks.forEach((w, i) => {
    const m = monthOf(w);
    if (seen.has(m)) return;
    seen.add(m);
    const s = l.spots[i];
    const half = months()[m].length * 3.3 * big;
    let x: number;
    let y: number;
    if (l.kind === 'eight' && i === 0) [x, y] = wide ? [0, -46] : [50 + (big - 1) * 24, 0];
    else if (l.kind === 'eight' && i === l.upper && weeks.length > 40) [x, y] = wide ? [-66, 0] : [0, -56];
    else {
      [x, y] = [s.x - s.nx * (l.radius + 7 * big + half * Math.abs(s.nx)), s.y - s.ny * (l.radius + 7 * big + 6 * big * Math.abs(s.ny))];
      // Çemberde çapraz duran halkada yazının köşesi parçalara değmesin: değmeyene kadar içeri kayar
      const clear = () => Math.hypot(Math.max(0, Math.abs(x - s.x) - half), Math.max(0, Math.abs(y - s.y) - 6));
      while (l.kind === 'circle' && clear() < l.radius + 12) [x, y] = [x - s.nx, y - s.ny];
    }
    out.push({ label: months()[m], x: cx + x, y: cy + y + 5, i });
  });
  return out;
};

/** Ekrandaki sekizde seçili halka bu kadar büyür, çevresindeki boya da bu kadar taşar */
export const PICKED = 6;
export const PICKED_HALO = 7;
/** Ay adları, ekrandaki sekizde. Seçili halka büyüyünce yanındaki ad, yazı boyaya değmeyene kadar gözün içine çekilir */
export const screenMonths = (l: Layout, weeks: Day[], cx: number, cy: number, wide: boolean, sel: number, /** Ortadaki halkalarda arkadaşın küçük halkası var: ilk ayın adı ona değmesin */ busy = false): MonthLabel[] => {
  const k = l.radius / 12.5;
  const at = sel < 0 ? null : l.spots[sel];
  return monthLabels({ ...l, radius: l.radius + 3 * k }, weeks, cx, cy, wide).map((m) => {
    const s = l.spots[m.i];
    // Ocak ortadaki halkanın yanında, yılın ortasındaki ay üstünde durur: ikisi kendi boşluğuna doğru kayar
    const [ux, uy] = !m.i ? (wide ? [0, -1] : [1, 0]) : m.i === l.upper && weeks.length > 40 ? (wide ? [-1, 0] : [0, -1]) : [-s.nx, -s.ny];
    const far = busy && !m.i ? 13 * k : 0;
    let [x, y] = [m.x + ux * far, m.y + uy * far];
    if (at) {
      const half = m.label.length * 3.3;
      const gap = () => Math.hypot(Math.max(0, Math.abs(x - cx - at.x) - half), Math.max(0, Math.abs(y - 4 - cy - at.y) - 4.5));
      for (let i = 0; i < 40 && gap() < l.radius + PICKED + PICKED_HALO + 1; i++) [x, y] = [x + ux, y + uy];
    }
    return { ...m, x: x + ux * 2.5, y: y + uy * 2.5 };
  });
};
