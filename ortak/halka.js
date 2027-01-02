/**
 * Yan uygulamaların haftalık halkası: Günebakan'daki halkanın aynısı, aynı kalem (src/lib/pencil.ts).
 * Yalnızca yan uygulamalar kullanır, docktan (Dock.halkaSvg) gelir. Elle ayrıca çizilmez.
 */
import { dayStroke, hatchStrokes } from '../src/lib/pencil';

const R = 135;
/** 360 birimlik çizim ekranda üçte ikiye iner: Bugün'deki güneşin çizgisiyle aynı kalınlıkta görünür */
const KALEM = 11;
const nokta = (a) => `${(180 + R * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(180 - R * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
/**
 * parca: 1 dolu, 0 noktalı, null ince çizgi. sirada: sıradaki parça, uygulamanın renginde durur, yapılınca koyulaşır. yeni: kendi kendine çizilen parça.
 * Hepsi doluysa içi boyanır, bütün parçalar koyulaşır.
 */
/**
 * Yan uygulamanın haftasında sıradaki parça, yoksa -1: halka kapandıysa, zincir başlamadıysa ya da haftada yapılabilecek gün kalmadıysa (chains.ts, nextIn ile aynı).
 * gunler: pazartesiden pazara 1 yapıldı, 0 açık, null istenmiyor. bugun: sırası
 */
export const siradaki = ({ gunler, hedef, dolu }, bugun) => (dolu < hedef && gunler.some((d, i) => d === 0 && i >= bugun) ? dolu : -1);
export const halkaSvg = (parca, { sirada = -1, yeni = -1, renk, acik, tarama = renk }) => {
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
  const cizgi = (i, boya, ek = '') => `<path d="${dayStroke(180, 180, R, i, 0, 5, n).d}" pathLength="1" fill="none" stroke="${boya}" stroke-width="${KALEM}" stroke-linecap="round" stroke-linejoin="round"${ek}/>`;
  parca.forEach((d, i) => {
    // Yeni parça, sırası gelmişken duran renkli parçanın üstüne çizilir
    if (d === 1) o += (i === yeni ? cizgi(i, renk) : '') + cizgi(i, 'var(--g-ink)', i === yeni ? ' class="ciz"' : '');
    else if (i === sirada) o += cizgi(i, renk, canli ? ' class="ciz" style="animation-delay:.5s"' : '');
    else o += `<path d="M${nokta(i * s + bosluk)}A${R} ${R} 0 ${s - 2 * bosluk > 180 ? 1 : 0} 1 ${nokta((i + 1) * s - bosluk)}" fill="none" stroke="var(--g-template)" stroke-width="${d === 0 ? 7 : 5}" stroke-linecap="round"${d === 0 ? ' stroke-dasharray=".1 17"' : ''}/>`;
  });
  return `<svg viewBox="14 14 332 332" aria-hidden="true">${o}</svg>`;
};
/** Ana ekrandaki halkanın ardındaki gök ve ufuk: halka ufuktan doğan güneştir. Günebakan'daki eşi Sky.tsx */
export const gokSvg = () => '<svg viewBox="0 0 390 18" preserveAspectRatio="none"><path d="M0 9C50 3 90 14 150 9S250 2 300 8S360 13 390 7V18H0Z"/><path d="M0 9C50 3 90 14 150 9S250 2 300 8S360 13 390 7"/></svg>';
