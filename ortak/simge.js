import { BOYALI } from './boyali.js';

export { BOYALI };
/** Yol gösteren yalın işaretler, 24 birimlik karede tek çizgi. Anlam taşıyanlar araclar/simgeler.mjs içinde çizilir */
export const SIMGELER = {
  ileri: 'M9.5 5.5L16 12l-6.5 6.5',
  geri: 'M14.5 5.5L8 12l6.5 6.5',
};
/** Simge tek çizgidir, içi boyanmaz. kalin yalnızca ok için */
export const simge = (ad, boy = 24, kalin = 2.2) => {
  const b = BOYALI[ad];
  const kare = b ? 480 : 24;
  return `<svg class="ik" width="${boy}" height="${boy}" viewBox="0 0 ${kare} ${kare}" fill="none" stroke="currentColor" stroke-width="${b ? 34 : kalin}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${b ? b.cizgi : SIMGELER[ad]}"/></svg>`;
};
