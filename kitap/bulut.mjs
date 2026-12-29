/** Sayfa Arası'nın bulut katmanı: ortak/bulut.mjs. Derleme: npm run build:kitap */
import { kur } from '../ortak/bulut.mjs';

window.KitapBulut = kur('kitap');
window.dispatchEvent(new Event('bulut-hazir'));
