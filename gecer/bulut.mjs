/** Geçer'in bulut katmanı: ortak/bulut.mjs. Derleme: npm run build:gecer */
import { kur } from '../ortak/bulut.mjs';

window.GecerBulut = kur('gecer', 'gecer');
window.dispatchEvent(new Event('bulut-hazir'));
