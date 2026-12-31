/**
 * Yan uygulamaların haftalık halkası: Günebakan'daki halkanın aynısı, aynı kalem (src/lib/pencil.ts).
 * Yalnızca yan uygulamalar kullanır, docktan (Dock.halkaSvg) gelir. Elle ayrıca çizilmez.
 */
import { dayStroke, hatchStrokes } from '../src/lib/pencil';

const R = 135;
const nokta = (a) => `${(180 + R * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(180 - R * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
/**
 * parca: 1 dolu, 0 noktalı, null ince çizgi. bugun: bugünün parçası, uygulamanın renginde. yeni: kendi kendine çizilen parça.
 * Hepsi doluysa içi boyanır, bütün parçalar koyulaşır.
 */
export const halkaSvg = (parca, { bugun = -1, yeni = -1, renk, acik, tarama = renk }) => {
  const n = parca.length;
  // Bütün hafta izin ya da tatil: Günebakan'daki gibi yumuşak bir leke
  if (!n) return `<svg viewBox="14 14 332 332" aria-hidden="true"><circle cx="180" cy="180" r="${R}" fill="var(--g-sand)"/></svg>`;
  const s = 360 / n;
  const tam = parca.every((d) => d === 1);
  const canli = yeni >= 0;
  let o = '';
  if (tam) {
    o += `<circle cx="180" cy="180" r="${R - 12}" fill="${acik}"${canli ? ' class="bel" style="animation-delay:.8s"' : ''}/>`;
    o += hatchStrokes(180, 180, R, 5).map((h, i) => `<path d="${h.d}" pathLength="1" fill="none" stroke="${tarama}" stroke-width="${i ? 4 : 6.4}" stroke-linecap="round" stroke-linejoin="round"${canli ? ` class="ciz" style="animation-delay:${0.9 + i * 0.4}s"` : ''}/>`).join('');
  }
  const bosluk = n === 1 ? 1 : Math.min(9, s * 0.2) + 2;
  parca.forEach((d, i) => {
    if (d === 1) o += `<path d="${dayStroke(180, 180, R, i, 0, 5, n).d}" pathLength="1" fill="none" stroke="${i === bugun && !tam ? renk : 'var(--g-ink)'}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"${i === yeni ? ' class="ciz"' : ''}/>`;
    else o += `<path d="M${nokta(i * s + bosluk)}A${R} ${R} 0 ${s - 2 * bosluk > 180 ? 1 : 0} 1 ${nokta((i + 1) * s - bosluk)}" fill="none" stroke="var(--g-template)" stroke-width="${d === 0 ? 9 : 7}" stroke-linecap="round"${d === 0 ? ' stroke-dasharray=".1 17"' : ''}/>`;
  });
  return `<svg viewBox="14 14 332 332" aria-hidden="true">${o}</svg>`;
};
