/* Spor Yap: vücut çizimi, önden ve arkadan. Çalışan yer yanar, düzeyi arttıkça parlar. Kayıt bilmez.
   Noktalar orta çizgiden uzaklık ve yükseklik: sağ yarı yazılır, sol yarı aynasıdır. */
(function (kok) {
  'use strict';
  const M = 100;
  const DIS = [[9, 42], [10, 58], [24, 68], [41, 73], [53, 83], [58, 100], [60, 122], [63, 143], [69, 166], [73, 190], [75, 209], [80, 222], [79, 238], [72, 245], [66, 236], [65, 214], [60, 192], [53, 170], [48, 149], [44, 128], [41, 112], [39, 134], [35, 158], [33, 176], [37, 196], [43, 216], [46, 242], [45, 272], [40, 302], [36, 322], [39, 342], [38, 364], [31, 392], [28, 408], [35, 420], [33, 427], [14, 427], [13, 408], [12, 388], [9, 362], [10, 338], [11, 320], [9, 296], [6, 264], [2, 234]];
  const ONKOL = [[[52, 152], [62, 152], [69, 176], [72, 203], [67, 205], [60, 185]]];
  const YUZ = {
    on: {
      omuz: [[[36, 75], [49, 80], [56, 95], [55, 111], [48, 104], [42, 90]]],
      gogus: [[[3, 82], [20, 77], [35, 80], [41, 94], [40, 108], [28, 116], [12, 115], [3, 109]]],
      pazi: [[[46, 109], [54, 115], [58, 134], [58, 146], [51, 147], [46, 130]]],
      onkol: ONKOL,
      karin: [[[2, 119], [15, 119], [17, 132], [2, 132]], [[2, 136], [17, 136], [17, 150], [2, 150]], [[2, 154], [17, 154], [15, 170], [2, 170]], [[2, 174], [15, 174], [10, 196], [2, 206]]],
      yankarin: [[[21, 121], [35, 115], [33, 140], [30, 170], [33, 190], [22, 184], [21, 150]]],
      onbacak: [[[16, 212], [34, 200], [41, 222], [42, 254], [38, 286], [30, 306], [22, 298], [18, 262]], [[6, 246], [14, 232], [17, 266], [20, 300], [14, 306], [10, 284]]],
    },
    arka: {
      trapez: [[[2, 62], [9, 62], [26, 71], [34, 76], [22, 88], [12, 108], [2, 122]]],
      omuz: [[[38, 75], [49, 80], [56, 95], [55, 110], [47, 102], [38, 88]]],
      sirt: [[[16, 106], [26, 90], [36, 92], [40, 110], [37, 136], [31, 158], [20, 166], [6, 150], [6, 126]]],
      arkakol: [[[45, 108], [55, 114], [59, 134], [59, 147], [51, 148], [45, 128]]],
      onkol: ONKOL,
      bel: [[[2, 128], [4, 154], [17, 172], [28, 166], [29, 182], [16, 190], [2, 188]]],
      kalca: [[[3, 194], [18, 194], [33, 190], [41, 208], [42, 226], [30, 239], [12, 241], [3, 230]]],
      arkabacak: [[[22, 246], [40, 236], [43, 260], [40, 288], [33, 310], [25, 302], [22, 272]], [[6, 248], [18, 247], [18, 280], [20, 306], [13, 310], [9, 286]]],
      baldir: [[[23, 326], [34, 326], [37, 344], [35, 366], [28, 384], [23, 366]], [[12, 328], [19, 326], [20, 366], [17, 384], [12, 366], [10, 344]]],
    },
  };
  /** Noktalardan yumuşak eğri */
  const egri = (p, t) => {
    const n = p.length;
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
      d += `C${(b[0] + ((c[0] - a[0]) * t) / 3).toFixed(1)} ${(b[1] + ((c[1] - a[1]) * t) / 3).toFixed(1)} ${(c[0] - ((e[0] - b[0]) * t) / 3).toFixed(1)} ${(c[1] - ((e[1] - b[1]) * t) / 3).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
    }
    return `${d}Z`;
  };
  const yan = (p, s) => p.map(([x, y]) => [M + s * x, y]);
  const SINIR = egri([...yan(DIS, 1), ...yan(DIS, -1).reverse()], 0.9);
  const YOL = Object.fromEntries(Object.entries(YUZ).map(([t, l]) => [t, Object.entries(l).map(([kas, p]) => [kas, p.flatMap((x) => [1, -1].map((s) => egri(yan(x, s), 0.72))).join('')])]));
  /** Çalışan yer yanar: 1 kor, 2 orta, 3 tam ışık */
  const renk = (z) => ['var(--g-vucutBos)', 'var(--g-kor)', 'color-mix(in srgb, var(--g-dolgu) 62%, var(--g-kor))', 'var(--g-dolgu)'][z || 0];
  let no = 0;
  /**
   * taraf: 'on' ya da 'arka'. duzey: yer -> 1 açık, 2 orta, 3 koyu. sec: seçili yer, çevresi çizgili.
   * canli: ışığı sonradan belirir. etiket: yer -> okunacak ad, verilirse yerler düğme olur
   */
  const ciz = (taraf, duzey = {}, { sec = null, canli = false, etiket = null } = {}) => {
    const id = `v${++no}`;
    const L = YOL[taraf];
    const d = (kas) => duzey[kas] || 0;
    const boya = (k) => renk(d(k));
    let o = `<circle cx="100" cy="28" r="21" fill="var(--g-vucut)"/><path d="${SINIR}" fill="var(--g-vucut)"/><clipPath id="${id}"><path d="${SINIR}"/></clipPath><g clip-path="url(#${id})"${canli ? ' class="bel" style="animation-delay:.35s"' : ''}>`;
    // Seçili yer en üsttedir, çevresi belirgindir
    o += [...L].sort((a, b) => (a[0] === sec) - (b[0] === sec) || !!d(a[0]) - !!d(b[0])).map(([k, y]) => `<path data-kas="${k}" d="${y}" fill="${boya(k)}" stroke="${sec === k ? 'var(--ink)' : 'var(--g-vucut)'}" stroke-width="${sec === k ? 3.6 : 1.8}" stroke-linejoin="round"${etiket ? ` role="button" tabindex="0" aria-pressed="${sec === k}" aria-label="${etiket(k)}"` : ''}/>`).join('');
    o += '</g>';
    // Yanan yerlerin bulanık eşi vücudun çevresine ışık vurur
    const isik = L.filter(([k]) => d(k) > 1).map(([k, y]) => `<path d="${y}" fill="${boya(k)}"/>`).join('');
    return `${isik ? `<svg class="isik" viewBox="12 0 176 436" aria-hidden="true">${isik}</svg>` : ''}<svg class="govde" viewBox="12 0 176 436"${etiket ? '' : ' aria-hidden="true"'}>${o}</svg>`;
  };
  const icinde = (p, x, y) => p.reduce((v, [ax, ay], i) => { const [bx, by] = p[(i + p.length - 1) % p.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !v : v; }, false);
  const uzak = (p, x, y) => Math.min(...p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y); }));
  /** Parmak ince kası ıskalayabilir: içinde olduğu yer, yoksa 16 birim yakınındaki en yakın yer */
  const bul = (taraf, x, y) => {
    const ic = Math.abs(x - M);
    const l = Object.entries(YUZ[taraf]).map(([kas, p]) => [kas, Math.min(...p.map((q) => (icinde(q, ic, y) ? 0 : uzak(q, ic, y))))]).sort((a, b) => a[1] - b[1]);
    return l[0][1] <= 16 ? l[0][0] : null;
  };
  const Vucut = { YUZ, ciz, renk, bul };
  if (typeof module !== 'undefined' && module.exports) module.exports = Vucut;
  else kok.Vucut = Vucut;
})(typeof globalThis !== 'undefined' ? globalThis : this);
