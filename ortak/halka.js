/**
 * Yan uygulamaların haftalık halkası: Günebakan'daki halkanın aynısı, aynı çizim (src/lib/arcs.ts). Dock.halkaSvg ile gelir, elle ayrıca çizilmez.
 * Renkler uygulamanın kendi tonudur: dolgu yapılan, kor sıradaki, template kalan. Parıltı, yanan parçaların bulanık eşidir (.isik, dugme.css).
 */
import { dayStroke, penWidth } from '../src/lib/arcs';

const R = 135;
/**
 * Yan uygulamanın haftasında sıradaki parça, yoksa -1: halka kapandıysa, zincir başlamadıysa ya da haftada yapılabilecek gün kalmadıysa (chains.ts, nextIn ile aynı).
 * gunler: pazartesiden pazara 1 yapıldı, 0 açık, null istenmiyor. bugun: sırası
 */
export const siradaki = ({ gunler, hedef, dolu }, bugun) => (dolu < hedef && gunler.some((d, i) => d === 0 && i >= bugun) ? dolu : -1);
/** parca: 1 yapıldı, ötekiler yapılmadı. sirada: sıradaki parça. yeni: kendi kendine yanan parça. sade: küçük halka, parıltısız ve kalın */
export const halkaSvg = (parca, { sirada = -1, yeni = -1, sade = false } = {}) => {
  const n = parca.length;
  const pen = sade ? 44 : penWidth(R) * 1.25;
  const kare = sade ? '18 18 324 324' : '0 0 360 360';
  const svg = (ic, ek = '') => `<svg${ek} viewBox="${kare}" aria-hidden="true">${ic}</svg>`;
  // Bütün hafta izin ya da tatil: boş, ince halka
  if (!n) return svg(`<circle cx="180" cy="180" r="${R}" fill="none" stroke="var(--g-template)" stroke-width="6" stroke-dasharray=".1 15" stroke-linecap="round"/>`);
  const yay = (i, boya, ek = '') => `<path d="${dayStroke(180, 180, R, i, n, 1, 0, pen).d}" pathLength="1" fill="none" stroke="${boya}" stroke-width="${pen}" stroke-linecap="round"${ek}/>`;
  const canli = yeni >= 0;
  const taban = parca.map((d, i) => (d === 1 && i !== yeni ? '' : yay(i, i === sirada || i === yeni ? 'var(--g-kor)' : 'var(--g-template)', i === sirada && canli ? ' class="bel" style="animation-delay:.6s"' : ''))).join('');
  const yanan = parca.map((d, i) => (d === 1 ? yay(i, 'var(--g-dolgu)', i === yeni ? ' class="ciz"' : '') : '')).join('');
  return `${sade || !yanan ? '' : svg(yanan, ' class="isik"')}${svg(taban + yanan)}`;
};
