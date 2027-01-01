/**
 * Dört uygulamanın boyalı simgelerini çizer, ortak/boyali.js içine yazar: node araclar/simgeler.mjs (npm run build:dock).
 * Dil logonunkidir: kalın, yuvarlak uçlu, elle çizilmiş gibi hafif titrek çizgi ve güneş gibi taranan bir yer. Çevresinde halka yoktur (kullanıcı seçti, 31 Aralık 2026, "Boyalı çizim").
 * Yeni simge buraya biçimiyle eklenir. Bir simge tek anlam taşır.
 */
import { writeFileSync } from 'node:fs';

/** Daire ve köşesi yuvarlak kutu */
const daire = (x, y, r) => `M${x} ${y - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
const kutu = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
/** 48 birimlik kare. f: boyanan yer, g: arkadaşın yeşiliyle boyanan yer, b: boyasız kapalı biçim, i: boyanın üstündeki ayrıntı, o: dışındaki çizgi */
const BICIM = {
  yil: { f: ['M24 24C13 19 12 5 24 5S35 19 24 24Z'], b: ['M24 24C12 29 11 43 24 43S36 29 24 24Z'] },
  bayrak: { f: ['M12 9C19 5 27 13 38 8V26C27 31 19 23 12 27Z'], o: ['M12 6V43'] },
  defter: { f: [kutu(12, 6, 27, 36, 5)], i: ['M21 17H31M21 25H28'], o: ['M7.500 15H14M7.500 24H14M7.500 33H14'] },
  zil: { f: ['M10 34C14 30 13 25 13 20a11 11 0 0 1 22 0C35 25 34 30 38 34Z'], o: ['M19.500 40.500c2 2.600 7 2.600 9 0', 'M24 9V5'] },
  gorunum: { f: ['M24 11a13 13 0 0 1 0 26Z'], b: ['M24 11a13 13 0 0 0 0 26Z'], o: ['M5 24H4M11 11L8.800 8.800M11 37L8.800 39.200', 'M24 4.500V4M24 44V43.500'] },
  sirala: { f: [kutu(5, 8, 23, 11, 5.5)], b: [kutu(5, 28, 23, 11, 5.5)], o: ['M38 9V39M33 14L38 9L43 14M33 34L38 39L43 34'] },
  ses: { f: ['M7 18.500H14L25 9.500V38.500L14 29.500H7Z'], o: ['M32 18a9 9 0 0 1 0 12', 'M37.500 12a17 17 0 0 1 0 24'] },
  yedek: { f: [kutu(9, 19, 30, 22, 4)], b: [kutu(5, 8, 38, 11, 4)], i: ['M20 28H28'] },
  soru: { f: [daire(24, 24, 18)], i: ['M18.500 19.500a5.600 5.600 0 1 1 8.500 4.700c-2 1.300-3 2.300-3 4.300M24 35V35.100'] },
  paylas: { f: ['M42 7L6 20.500L19.500 27.500L27 41Z'], i: ['M42 7L19.500 27.500'] },
  kilit: { f: [kutu(9, 20, 30, 22, 6)], i: ['M24 29V33.500'], o: ['M15.500 19V15a8.500 8.500 0 0 1 17 0V19'] },
  birlikte: { f: [daire(16.5, 24, 11.5)], g: [daire(31.5, 24, 11.5)] },
  uc: { f: [daire(30, 24, 10)], b: [daire(8.5, 40, 4.2)], o: ['M12.500 36.500L20.500 31', 'M30 8.500V4M41 13L44.200 9.800M19 13L15.800 9.800'] },
  zincir: { f: [daire(24, 24, 7.5)], b: [daire(9, 24, 5), daire(39, 24, 5)] },
  kisiler: { f: ['M5 41C5 31 10 27.500 17.500 27.500S30 31 30 41Z'], b: [daire(17.5, 14.5, 7)], o: ['M31.500 8.500a7 7 0 0 1 0 12.500', 'M36 28C41 29.500 43 34 43 40.500'] },
  kisiEkle: { f: ['M5 41C5 31 10 27.500 17.500 27.500S30 31 30 41Z'], b: [daire(17.5, 14.5, 7)], o: ['M37 12V25M30.500 18.500H43.500'] },
  ayar: { f: [daire(30, 15.5, 6)], b: [daire(17, 33, 6)], o: ['M5 15.500H20M40 15.500H43', 'M5 33H7M27 33H43'] },
  ekran: { f: [kutu(12, 5, 24, 38, 6)], i: ['M24 16V28M18 22H30M21.500 36H26.500'] },
  cikis: { f: [kutu(7, 7, 21, 34, 4)], o: ['M19 24H43M35.500 16.500L43 24L35.500 31.500'] },
  cop: { f: ['M11 15L13.500 39a4 4 0 0 0 4 3.500H30.500a4 4 0 0 0 4-3.500L37 15Z'], i: ['M20.500 23.500L21.200 34M27.500 23.500L26.800 34'], o: ['M6 14.500H42', 'M18 13V7.500H30V13'] },
  takvim: { f: [kutu(7, 10, 34, 32, 6)], i: ['M8 20H40', 'M24 30V30.200'], o: ['M16 5.500V13M32 5.500V13'] },
  etiket: { f: ['M7 11a4 4 0 0 1 4-4H22.500L41 25.500a4 4 0 0 1 0 5.600L31 41a4 4 0 0 1-5.600 0L7 22.500Z'], i: ['M16 16V16.100'] },
  kalp: { f: ['M24 41.500C12 34 6 27 6 18.500A9.300 9.300 0 0 1 24 14.500A9.300 9.300 0 0 1 42 18.500C42 27 36 34 24 41.500Z'] },
  dalga: { f: ['M5 18C11.500 8 17.500 8 24 18S36.500 28 43 18V31C36.500 41 30.500 41 24 31S11.500 21 5 31Z'] },
  mik: { f: [kutu(16.5, 4.5, 15, 25, 7.5)], o: ['M9.500 23a14.500 14.500 0 0 0 29 0M24 38V43.500'] },
  tel: { f: ['M12 6.500H18.500L22.500 15.500L18 19.500A23 23 0 0 0 28.500 30L32.500 25.500L41.500 29.500V36A5 5 0 0 1 36.500 41A30 30 0 0 1 7 11.500A5 5 0 0 1 12 6.500Z'] },
  kumbara: { f: ['M8 26C8 17.500 14.500 13 23 13H28L36 7.500V15.500C38 17 39.300 18.800 40.200 21H44V30H40C38.900 32.400 37.500 34 35.500 35.500V41.500H28.500V38H20.500V41.500H13.500V35C10 33 8 30 8 26Z'], i: ['M20 20H27M33.500 22.500V22.600'] },
  nabiz: { f: [daire(24, 24, 18)], i: ['M10 25H16.500L20.500 16.500L27 33L31 25H38'] },
  seviye: { f: [kutu(32, 7, 10, 34, 4)], b: [kutu(6, 27, 10, 14, 4), kutu(19, 17, 10, 24, 4)] },
  test: { f: [kutu(9, 6, 30, 36, 6)], i: ['M16.500 24.500L22 30L31.500 18'] },
  basa: { f: [daire(24, 25, 5.5)], o: ['M10.500 25a13.500 13.500 0 1 0 4.500-10.100', 'M12.500 6.500V15.500H21.500'] },
  kelime: { f: [kutu(6, 15, 27, 27, 5)], i: ['M14 35L19.500 22.500L25 35M16 31H23'], o: ['M15 7.500H37a4.500 4.500 0 0 1 4.500 4.500V34'] },
  raf: { f: [kutu(6, 8, 10, 33, 2.5), 'M29.500 12.500L36.500 10.300L44 38L37 40.300Z'], b: [kutu(16, 14, 10, 27, 2.5)] },
  ara: { f: [daire(20.5, 20.5, 13.5)], o: ['M30.500 30.500L42 42'] },
  kitap: { f: ['M24 13C19 9 12 8 5 9V37C12 36 19 37 24 41Z'], b: ['M24 13C29 9 36 8 43 9V37C36 36 29 37 24 41Z'] },
  tirnak: { f: [kutu(6, 22, 14, 15, 5), kutu(27, 22, 14, 15, 5)], o: ['M6 28C6 18 9 13 15 10.500', 'M27 28C27 18 30 13 36 10.500'] },
  yuru: { f: [daire(28, 8.5, 4.5)], o: ['M25.500 18L20.500 29L28.500 34.500L30.500 43.500M20.500 29L14.500 43M25.500 18L32 24.500L38.500 25.500M25.500 18L17.500 21L14.500 27.500'] },
  halter: { f: [kutu(11, 10, 9, 28, 3.5), kutu(28, 10, 9, 28, 3.5)], o: ['M20 24H28M5 18V30M43 18V30'] },
  saat: { f: [daire(24, 27.5, 15.5)], i: ['M24 27.500V19.500'], o: ['M19.500 4.500H28.500M24 4.500V9'] },
  duzenle: { f: ['M8.500 39.500L11 30L31.500 9.500L38.500 16.500L18 37Z'], i: ['M26 15L33 22'] },
};

// ---- yolu noktalara çevirir ----
const oku = (d) => {
  const t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g);
  const parcalar = [];
  let i = 0, x = 0, y = 0, bx = 0, by = 0, k = '', P = null, sx = 0, sy = 0;
  const s = () => parseFloat(t[i++]);
  const git = (nx, ny) => (P.n.push([nx, ny]), ([x, y] = [nx, ny]));
  const egri = (x1, y1, x2, y2, nx, ny) => {
    const [x0, y0] = [x, y];
    for (let j = 1; j <= 24; j++) {
      const u = j / 24, v = 1 - u;
      P.n.push([v ** 3 * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * nx, v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * ny]);
    }
    [x, y, sx, sy] = [nx, ny, x2, y2];
  };
  /** Bütün yaylar daire yayıdır */
  const yay = (r, buyuk, yon, nx, ny) => {
    const dx = nx - x, dy = ny - y, uz = Math.hypot(dx, dy);
    const R = Math.max(r, uz / 2), h = Math.sqrt(Math.max(0, R * R - (uz * uz) / 4)) * (buyuk === yon ? -1 : 1);
    const cx = (x + nx) / 2 - (dy / uz) * h, cy = (y + ny) / 2 + (dx / uz) * h;
    const a = Math.atan2(y - cy, x - cx);
    let fark = Math.atan2(ny - cy, nx - cx) - a;
    if (yon && fark < 0) fark += 2 * Math.PI;
    if (!yon && fark > 0) fark -= 2 * Math.PI;
    for (let j = 1; j <= 24; j++) P.n.push([cx + R * Math.cos(a + (fark * j) / 24), cy + R * Math.sin(a + (fark * j) / 24)]);
    [x, y] = [nx, ny];
  };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) k = t[i++];
    const g = k === k.toLowerCase() && k !== 'z';
    const [ox, oy] = g ? [x, y] : [0, 0];
    const K = k.toUpperCase();
    if (K === 'M') { P = { n: [], kapali: false }; parcalar.push(P); git(ox + s(), oy + s()); [bx, by] = [x, y]; k = g ? 'l' : 'L'; }
    else if (K === 'L') git(ox + s(), oy + s());
    else if (K === 'H') git(ox + s(), y);
    else if (K === 'V') git(x, oy + s());
    else if (K === 'C') egri(ox + s(), oy + s(), ox + s(), oy + s(), ox + s(), oy + s());
    else if (K === 'S') egri(2 * x - sx, 2 * y - sy, ox + s(), oy + s(), ox + s(), oy + s());
    else if (K === 'A') { const r = s(); s(); s(); const b = s(), yn = s(); yay(r, !!b, !!yn, ox + s(), oy + s()); }
    else if (K === 'Z') { if (Math.hypot(x - bx, y - by) > 0.05) git(bx, by); P.kapali = true; }
    else throw new Error(`Bilinmeyen komut ${k}`);
    if (K !== 'C' && K !== 'S') [sx, sy] = [x, y];
  }
  return parcalar;
};
/** Eşit aralıklı noktalar, köşeler korunur, çizgi boyunca yumuşak sapma */
const titret = ({ n, kapali }, tohum, genlik) => {
  const uz = [0];
  for (let i = 1; i < n.length; i++) uz.push(uz[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
  const L = uz.at(-1);
  if (L < 1.5) return { n, kapali };
  const m = Math.max(1, Math.round(L / 40));
  const f = (t) => Math.sin(t * m * 6.283 + tohum * 1.7);
  const out = [];
  for (let i = 0; i < n.length - 1; i++) {
    const adim = Math.max(1, Math.round((uz[i + 1] - uz[i]) / 1.2));
    for (let j = 0; j < adim; j++) {
      const u = j / adim, t = (uz[i] + (uz[i + 1] - uz[i]) * u) / L;
      out.push([n[i][0] + (n[i + 1][0] - n[i][0]) * u + genlik * f(t), n[i][1] + (n[i + 1][1] - n[i][1]) * u + genlik * f(t + 0.37)]);
    }
  }
  if (!kapali) out.push([n.at(-1)[0] + genlik * f(1), n.at(-1)[1] + genlik * f(1.37)]);
  return { n: out, kapali };
};
/** Çizgiyi bozmayan noktaları atar */
const sadele = (n, pay = 0.05) => {
  if (n.length < 3) return n;
  const [a, b] = [n[0], n.at(-1)], uz = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let en = 0, yer = 0;
  for (let i = 1; i < n.length - 1; i++) {
    const p = n[i], e = uz < 0.01 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / uz;
    if (e > en) [en, yer] = [e, i];
  }
  return en > pay ? [...sadele(n.slice(0, yer + 1), pay).slice(0, -1), ...sadele(n.slice(yer), pay)] : [a, b];
};
/** Onda bir birim, göreli yazılır ki dosya küçük kalsın. Kare 480 birim olur */
const yaz = ({ n, kapali }) => {
  let d = '', x = 0, y = 0;
  sadele(kapali ? [...n, n[0]] : n).forEach(([a, b], i, l) => {
    const X = Math.round(a * 10), Y = Math.round(b * 10);
    if (kapali && i === l.length - 1) return;
    d += i ? `${i > 1 ? (X - x < 0 ? '' : ' ') : 'l'}${X - x}${Y - y < 0 ? '' : ' '}${Y - y}` : `M${X} ${Y}`;
    [x, y] = [X, Y];
  });
  return d + (kapali ? 'z' : n.length < 2 || !/l/.test(d) ? 'l0 0' : '');
};
/** Biçimin içini dolduran eğik tarama. Çizgiler kenarda biter, kırpma gerekmez */
const ARA = 4.92;
const tara = ({ n }) => {
  const EGIM = 43 / 48, len = Math.hypot(EGIM, 1), [ux, uy] = [EGIM / len, -1 / len], [vx, vy] = [-uy, ux];
  const v = n.map(([x, y]) => x * vx + y * vy), u = n.map(([x, y]) => x * ux + y * uy);
  let d = '';
  for (let k = Math.ceil(Math.min(...v) / ARA) * ARA; k < Math.max(...v); k += ARA) {
    const kes = [];
    for (let i = 0; i < n.length; i++) {
      const j = (i + 1) % n.length;
      if (v[i] < k !== v[j] < k) kes.push(u[i] + ((k - v[i]) / (v[j] - v[i])) * (u[j] - u[i]));
    }
    kes.sort((a, b) => a - b);
    for (let i = 0; i + 1 < kes.length; i += 2) if (kes[i + 1] - kes[i] > 1.5) d += [kes[i], kes[i + 1]].map((q, z) => `${z ? 'L' : 'M'}${Math.round((q * ux + k * vx) * 10)} ${Math.round((q * uy + k * vy) * 10)}`).join('');
  }
  return d;
};

const cikti = Object.fromEntries(
  Object.entries(BICIM).map(([ad, g]) => {
    const tohum = ad.length + ad.charCodeAt(0);
    const cevir = (l = [], genlik = 0.3, ek = 0) => l.flatMap(oku).map((p) => titret(p, tohum + ek, genlik));
    const [f, y] = [cevir(g.f), cevir(g.g, 0.3, 2)];
    const cizgi = [...f, ...y, ...cevir(g.b, 0.3, 1), ...cevir(g.i, 0.2), ...cevir(g.o, 0.2)];
    return [ad, { boya: f.map(yaz).join(''), tara: f.map(tara).join(''), ...(y.length && { es: y.map(yaz).join(''), esTara: y.map(tara).join('') }), cizgi: cizgi.map(yaz).join('') }];
  }),
);
writeFileSync(new URL('../ortak/boyali.js', import.meta.url), `/** Boyalı simgeler, 480 birimlik karede. Elle değiştirilmez, araclar/simgeler.mjs yazar. boya: turuncu yer, tara: taraması, es: arkadaşın yeşil yeri, cizgi: koyu çizgi */\nexport const BOYALI = ${JSON.stringify(cikti, null, 2)};\n`);
