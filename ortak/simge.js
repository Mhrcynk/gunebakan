import { BOYALI } from './boyali.js';

export { BOYALI };
/** Yol gösteren yalın işaretler, 24 birimlik karede tek çizgi. Anlam taşıyan simge boyalıdır ve araclar/simgeler.mjs içinde çizilir */
export const SIMGELER = {
  ileri: 'M9.5 5.5L16 12l-6.5 6.5',
  geri: 'M14.5 5.5L8 12l6.5 6.5',
};
const cizgi = (d, renk, kalin, ek = '') => `<path d="${d}" fill="none" stroke="${renk}" stroke-width="${kalin}"${ek}/>`;
/** Boyalı simgenin yeri uygulamanın kendi rengiyle düz boyanır (--simgeBoya). kalin yalnızca ok için */
export const simge = (ad, boy = 24, kalin = 2.3) => {
  const b = BOYALI[ad];
  const bas = (kare) => `<svg class="ik" width="${boy}" height="${boy}" viewBox="0 0 ${kare} ${kare}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
  if (!b) return `${bas(24)}${cizgi(SIMGELER[ad], 'currentColor', kalin)}</svg>`;
  const boya = (yer, renk) => `<path d="${yer}" fill="${renk}"/>`;
  return `${bas(480)}${boya(b.boya, 'var(--simgeBoya, var(--tint))')}${b.es ? boya(b.es, 'var(--g-es)') : ''}${cizgi(b.cizgi, 'currentColor', 35)}</svg>`;
};
