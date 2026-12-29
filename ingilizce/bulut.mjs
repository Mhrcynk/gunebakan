/** Dile Gel'in bulut katmanı: ortak/bulut.mjs. Derleme: npm run build:ingilizce */
import { kur } from '../ortak/bulut.mjs';

window.DileGelBulut = kur('ingilizce', 'dilegel');
window.dispatchEvent(new Event('bulut-hazir'));
