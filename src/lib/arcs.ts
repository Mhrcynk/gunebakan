/** Halkanın çizimi: her gün bir parça, uçları yuvarlak düz yaylar. Parçanın rengini çizen yer verir: yapılan yanar, sıradaki kordur, kalan boş durur */
export type Point = [number, number];
export type Stroke = { d: string; length: number; width: number };

const round = (n: number) => Math.round(n * 10) / 10;
const p2 = ([x, y]: Point) => `${round(x)} ${round(y)}`;
/** Açı yukarıdan saat yönünde */
const polar = (cx: number, cy: number, r: number, deg: number): Point => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const bend = (cx: number, cy: number, r: number, from: number, to: number, width: number): Stroke => ({
  // Tam daire tek yayla çizilemez, ortasından ikiye bölünür
  d: `M${p2(polar(cx, cy, r, from))}A${round(r)} ${round(r)} 0 0 1 ${p2(polar(cx, cy, r, (from + to) / 2))}A${round(r)} ${round(r)} 0 0 1 ${p2(polar(cx, cy, r, to))}`,
  length: (r * (to - from) * Math.PI) / 180,
  width,
});

/** Halkanın kalınlığı. Büyük halkada biraz incelir ki ekranı ağırlaştırmasın */
export const penWidth = (r: number) => round(Math.min(r * 0.2, 9 + r * 0.06));
/** İki parça arasında, yuvarlak uçlar dahil, boş kalan açı */
const gapOf = (r: number, pen = penWidth(r)) => ((pen * 1.75) / r) * 57.3;

/** Halka hedef gün sayısı kadar parçaya bölünür: 4 gün 4 parça, 3 gün 3 parça */
export const arcsOf = (goal: number) => Math.max(1, Math.min(7, goal));
/** Hedeften fazla yapılan günler: halkanın üstünde kısa ışınlar, yukarının iki yanına eşit dağılır. dir: baktığı yön, 0 yukarı */
const ray = (cx: number, cy: number, r: number, i: number, many: number, dir: number, pen: number): Stroke => {
  const a = dir + (i - (many - 1) / 2) * 30;
  const [from, to] = [r + pen * 1.5, r + pen * 1.5 + r * 0.14];
  return { d: `M${p2(polar(cx, cy, from, a))}L${p2(polar(cx, cy, to, a))}`, length: to - from, width: round(pen * 0.62) };
};

/** k. günün çizgisi: ilk günler halkanın parçası, hedeften fazlası ışın */
export const dayStroke = (cx: number, cy: number, r: number, k: number, arcs = 4, extra = 1, dir = 0, pen = penWidth(r)): Stroke => {
  if (k >= arcs) return ray(cx, cy, r, k - arcs, extra, dir, pen);
  const span = 360 / arcs;
  const gap = Math.min(gapOf(r, pen), span * 0.45) / 2;
  return bend(cx, cy, r, k * span + gap, (k + 1) * span - gap, pen);
};
export type RingArt = { /** Yapılanlar, ışınlarıyla */ lit: string; /** Sıradaki parça */ next: string; /** Kalan parçalar */ rest: string; pen: number };
/** Durağan halka. next: sıradaki parça kor durur. bare: fazla günler çizilmez */
export const ringArt = (cx: number, cy: number, r: number, n: number, goal: number, next = false, bare = false, dir = 0, pen = penWidth(r)): RingArt => {
  const arcs = arcsOf(goal);
  const extra = Math.max(0, n - arcs);
  const all = Array.from({ length: arcs }, (_, i) => dayStroke(cx, cy, r, i, arcs, 1, dir, pen).d);
  const rays = bare ? [] : Array.from({ length: extra }, (_, i) => dayStroke(cx, cy, r, arcs + i, arcs, extra, dir, pen).d);
  return { lit: [...all.slice(0, n), ...rays].join(''), next: next ? all[n] ?? '' : '', rest: all.slice(next ? n + 1 : n).join(''), pen };
};

/** Grup halkasında kişi payı. İlk pay üstte ortalanır */
const shareSpan = (r: number, k: number, parts: number, pen: number): [number, number] => {
  const gap = gapOf(r, pen) / 2;
  if (parts < 2) return [gap, 360 - gap];
  const span = 360 / parts;
  const g = Math.min(gap, span * 0.3);
  return [(k - 0.5) * span + g, (k + 0.5) * span - g];
};
/** Payın a ile b arası (0-1) */
export const shareStroke = (cx: number, cy: number, r: number, k: number, parts: number, a: number, b: number, pen = penWidth(r)): Stroke => {
  const [start, end] = shareSpan(r, k, parts, pen);
  return bend(cx, cy, r, start + (end - start) * a, start + (end - start) * b, pen);
};
/** k. kişinin halkadaki yeri */
export const sharePoint = (cx: number, cy: number, r: number, k: number, parts: number): Point => polar(cx, cy, r, (k * 360) / parts);

/** 0-1 arası, i için hep aynı sayı */
export const steady = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Yılın haftaları halkanın çevresinde birer ışık: kapanan yanar, kapanmayan ve gelmeyen küçük durur */
export const yearDot = (cx: number, cy: number, r: number, i: number, total: number): Point => polar(cx, cy, r, (i * 360) / total);
