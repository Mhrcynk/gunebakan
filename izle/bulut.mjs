/** Devamı Var'ın bulut katmanı: ortak/bulut.mjs. Derleme: npm run build:izle */
import { kur } from '../ortak/bulut.mjs';

window.IzleBulut = kur('izle');
window.dispatchEvent(new Event('bulut-hazir'));
