/**
 * Kurşun kalem çizimi. Aynı tohum hep aynı çizgiyi verir: her yay biraz farklıdır ama ekran yenilenince değişmez.
 * Boş yerler basılı takvim gibi düz (template), yapılan günler kalemle çizilir.
 */
export type Point = [number, number];
export type Stroke = { d: string; length: number; width: number; /** Rengin adı (ortak/renk.js), görünüme göre çizen yer çözer */ color: Tone; opacity: number };
export type Tone = 'ink' | 'sun' | 'deep' | 'hatch' | 'hatchDeep';

const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
type Rnd = () => number;
const wave = (r: Rnd) => {
  const p = [r() * 6.3, r() * 6.3, r() * 6.3];
  return (x: number) => 0.55 * Math.sin(x * 1.7 + p[0]) + 0.3 * Math.sin(x * 3.9 + p[1]) + 0.15 * Math.sin(x * 9.1 + p[2]);
};
const round = (n: number) => Math.round(n * 10) / 10;

const stroke = (pts: Point[], width: number, color: Tone, opacity = 1): Stroke => {
  let length = 0;
  let d = '';
  pts.forEach(([x, y], i) => {
    if (i) length += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    d += `${i ? 'L' : 'M'}${round(x)} ${round(y)}`;
  });
  return { d, length, width, color, opacity };
};

const polar = (cx: number, cy: number, r: number, deg: number): Point => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const arc = (cx: number, cy: number, r: number, k: number, arcs: number, over: number, amp: number, off: number, rnd: Rnd): Point[] => {
  const n = wave(rnd);
  const span = 360 / arcs;
  // Tek parça kendi ucuyla birleşir, çok parçada aralık kalır
  const reach = arcs === 1 ? over : over * 0.2 - gapOf(r, span);
  const from = k * span - reach * (0.9 + 0.2 * rnd());
  const to = k * span + span + reach * (0.9 + 0.2 * rnd());
  const steps = Math.round(((r < 16 ? 9 : 20) * 4) / arcs);
  return Array.from({ length: steps + 1 }, (_, i) => polar(cx, cy, r + off + amp * n((i * 24) / arcs / steps), from + ((to - from) * i) / steps));
};
const zigzag = (cx: number, cy: number, r: number, gap: number, deg: number, jitter: number, rnd: Rnd): Point[] => {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const n = wave(rnd);
  const out: Point[] = [];
  const steps = r < 20 ? 3 : 8;
  let side = 1;
  for (let y = -r + gap * 0.35; y < r; y += gap * (0.85 + 0.3 * rnd())) {
    const h = Math.sqrt(Math.max(0, r * r - y * y)) + jitter * (rnd() - 0.6);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = side * h * (2 * t - 1);
      const yy = y + gap * 0.5 * t + jitter * 0.35 * n(y / 9 + t * 2);
      out.push([cx + x * c - yy * s, cy + x * s + yy * c]);
    }
    side = -side;
  }
  return out;
};

/** Büyük halkanın kalemi Bugün'deki güneşinkini geçmez: halka büyüdükçe çizgi kalınlaşmaz (2 Ocak 2027, kullanıcı istedi) */
export const penWidth = (r: number) => (r < 16 ? 1.4 : r < 34 ? 2.3 : Math.min(r * 0.13, 5.8));
const spread = (r: number) => (r < 34 ? Math.max(0.55, 2.8 * (r / 92)) : Math.min(r * 0.026, 1.2));
const rayFrom = (r: number) => r + 22 * Math.max(r / 92, 0.18);
const rayTo = (r: number) => r + 40 * Math.max(r / 92, 0.23);

/** Halka hedef gün sayısı kadar parçaya bölünür: 4 gün 4 parça, 3 gün 3 parça */
export const arcsOf = (goal: number) => Math.max(1, Math.min(7, goal));
/** Parçalar tek tek sayılabilsin diye aralarında kalan boşluğun yarısı, derece */
const gapOf = (r: number, span: number) => Math.min(Math.max(r < 34 ? 5.5 : 8.5, 230 / r), span * 0.2);
/** Yaylardan artan günlerin ışın açıları, yukarının iki yanına eşit dağılır */
const rayAt = (arcs: number, i: number, days: number) => (i - (days - 1 - arcs) / 2) * 38;

/** Bir günün çizgisi: ilk günler yay, artanlar ışın. dir, ışınların baktığı yön (0 yukarı). */
export const dayStroke = (cx: number, cy: number, r: number, k: number, dir: number, seed: number, arcs = 4, days = 7): Stroke => {
  const s = r / 92;
  const rnd = rng(seed * 97 + k * 13 + 6);
  const off = spread(r);
  const amp = Math.min(Math.max(0.35, 1.9 * s), 0.9);
  if (k < arcs) {
    const pts = arc(cx, cy, r, k, arcs, 5, amp, 0, rnd).concat(arc(cx, cy, r, k, arcs, 7, amp, off, rnd).reverse(), arc(cx, cy, r, k, arcs, 6, amp, -off, rnd));
    return stroke(pts, k < arcs ? penWidth(r) : Math.min(penWidth(r), 3.8), 'ink', r < 34 ? 0.92 : 1);
  }
  const a = ((dir + rayAt(arcs, k - arcs, days) - 90) * Math.PI) / 180;
  const pts: Point[] = [];
  [0, off, -off].forEach((f, j) => {
    const n = wave(rnd);
    const row = Array.from({ length: 6 }, (_, i): Point => {
      const R = rayFrom(r) + ((rayTo(r) - rayFrom(r)) * i) / 5;
      const x = f + amp * 0.6 * n(i / 2);
      return [cx + R * Math.cos(a) - x * Math.sin(a), cy + R * Math.sin(a) + x * Math.cos(a)];
    });
    pts.push(...(j === 1 ? row.reverse() : row));
  });
  return stroke(pts, k < arcs ? penWidth(r) : Math.min(penWidth(r), 3.8), 'ink', r < 34 ? 0.92 : 1);
};

/** Grup halkasında kişi payı. İlk pay üstte ortalanır. trim: basılı izin çizgiden kısa kalan payı */
const shareSpan = (r: number, k: number, parts: number, trim = 0): [number, number] => {
  if (parts < 2) return [0.5, 359.5];
  const span = 360 / parts;
  const gap = Math.min(gapOf(r, span) + trim, span * 0.3);
  return [(k - 0.5) * span + gap, (k + 0.5) * span - gap];
};
/** Payın a ile b arası kalemle çizilir. Sıradaki parça turuncudur */
export const shareStroke = (cx: number, cy: number, r: number, k: number, parts: number, a: number, b: number, seed: number, next = false): Stroke => {
  const rnd = rng(seed * 97 + k * 13 + 6);
  const off = spread(r);
  const amp = Math.min(Math.max(0.35, 1.9 * (r / 92)), 0.9);
  const [start, end] = shareSpan(r, k, parts);
  const q = b - a;
  const from = start + (end - start) * a;
  const to = start + (end - start) * b;
  const steps = Math.max(4, Math.round((((r < 16 ? 9 : 20) * 4) / parts) * q));
  const pass = (o: number) => {
    const n = wave(rnd);
    return Array.from({ length: steps + 1 }, (_, i) => polar(cx, cy, r + o + amp * n(((i * 24) / parts / steps) * q), from + ((to - from) * i) / steps));
  };
  return stroke(pass(0).concat(pass(off).reverse(), pass(-off)), penWidth(r), next ? 'sun' : 'ink', r < 34 && !next ? 0.92 : 1);
};
export const shareTrack = (cx: number, cy: number, r: number, k: number, parts: number): string => {
  const [a, b] = shareSpan(r, k, parts, 50 / r);
  return `M${p2(polar(cx, cy, r, a))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p2(polar(cx, cy, r, b))}`;
};
/** k. kişinin halkadaki yeri */
export const sharePoint = (cx: number, cy: number, r: number, k: number, parts: number): Point => polar(cx, cy, r, (k * 360) / parts);

/** Halkanın içini tarayan iki katman */
export const hatchStrokes = (cx: number, cy: number, r: number, seed: number, /** Üstünde sayı ya da yazı duruyor: koyuda tarama geri çekilir */ under = false): Stroke[] => {
  const s = r / 92;
  const m = r < 16 ? 0.4 : Math.max(s, 0.5);
  const rnd = rng(seed * 31 + 7);
  return [
    stroke(zigzag(cx, cy, r - 4 * s - 0.8, 9 * m, -42, 7 * s, rnd), Math.max(1.5, 4.2 * m), 'hatch'),
    stroke(zigzag(cx, cy, r - 9 * s - 0.8, 17 * m, 28, 6 * s, rnd), 2.6 * m, 'hatchDeep', 0.6),
  ];
};

/** Gün kutusunun küçük karalaması */
export const scribble = (cx: number, cy: number, r: number, seed: number): string => scribbled(cx, cy, r, seed).d;
/** Aynı karalama, çizilerek gelebilsin diye boyuyla */
export const scribbled = (cx: number, cy: number, r: number, seed: number): Stroke => zigzagCached(cx, cy, r, seed);
const memo = new Map<string, unknown>();
const cached = <T,>(key: string, make: () => T): T => {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key) as T;
};
const zigzagCached = (cx: number, cy: number, r: number, seed: number) =>
  cached(`z${cx},${cy},${r},${seed}`, () => stroke(zigzag(cx, cy, r, 4.6, -42, 1.6, rng(seed * 41 + 3)), 1, 'sun'));

const p2 = ([x, y]: Point) => `${round(x)} ${round(y)}`;
/** Basılı şablon: henüz yapılmamış günlerin ince yayları ve ışınları */
export const templatePath = (cx: number, cy: number, r: number, n: number, dir: number, arcs = 4, rays = true, days = 7): string => {
  const from = rayFrom(r);
  const to = rayTo(r);
  let d = '';
  const span = 360 / arcs;
  const gap = Math.min(gapOf(r, span) + 50 / r, span * 0.3);
  for (let i = Math.min(n, arcs); i < arcs; i++) d += `M${p2(polar(cx, cy, r, i * span + gap))}A${r} ${r} 0 ${span - 2 * gap > 180 ? 1 : 0} 1 ${p2(polar(cx, cy, r, i * span + span - gap))}`;
  if (rays) for (let i = Math.max(0, n - arcs); i < days - arcs; i++) d += `M${p2(polar(cx, cy, from, dir + rayAt(arcs, i, days)))}L${p2(polar(cx, cy, to, dir + rayAt(arcs, i, days)))}`;
  return d;
};

export type RingArt = { template: string; /** Işın izleri olmadan */ track: string; ink: string; hatch: Stroke[]; pen: number };
/** Durağan halka: çizilmiş hâli. days, o hafta işaretlenebilecek gün: ışın sayısı buradan çıkar. */
export const ringArt = (cx: number, cy: number, r: number, n: number, goal: number, dir: number, seed: number, days = 7): RingArt =>
  cached(['r', cx, cy, r, n, goal, Math.round(dir), seed, days].join('|'), () => ({
    template: templatePath(cx, cy, r, n, dir, arcsOf(goal), true, days),
    track: templatePath(cx, cy, r, n, dir, arcsOf(goal), false),
    ink: Array.from({ length: n }, (_, i) => dayStroke(cx, cy, r, i, dir, seed, arcsOf(goal), days).d).join(''),
    hatch: n >= goal ? hatchStrokes(cx, cy, r, seed) : [],
    pen: penWidth(r),
  }));

/** 0-1 arası, i için hep aynı sayı */
export const steady = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
export type Ray = { x1: number; y1: number; x2: number; y2: number; length: number; width: number };
/** Yılın güneşindeki i. ışın: kazanılan kalın ve uzun, sıradaki ince ve kısa */
export const yearRay = (cx: number, cy: number, r: number, i: number, total: number, won: boolean): Ray => {
  const a = (i / total) * Math.PI * 2 - Math.PI / 2 + (won ? (steady(i) - 0.5) * 0.016 : 0);
  const from = r * 1.34;
  const length = r * (won ? 0.33 + 0.16 * steady(i + 5) : 0.19);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { x1: cx + c * from, y1: cy + s * from, x2: cx + c * (from + length), y2: cy + s * (from + length), length, width: Math.max(won ? 1.2 : 0.8, r * (won ? 0.066 : 0.032)) };
};
