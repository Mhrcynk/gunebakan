/** Dört yan uygulamanın ortak bulut dosyası: public/ortak/bulut.js. Derleme: npm run build:bulut */
import { kur } from './bulut.mjs';

window.BulutKur = kur;
window.dispatchEvent(new Event('bulut-hazir'));
