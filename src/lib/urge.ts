import { cogul, iki } from '../../ortak/dil';
import { router } from 'expo-router';

import { DALGA_BEKLER } from '../../ortak/dalga';
import type { Chain } from './chains';
import { openWave } from './openSister';
import { sisterOf, type SisterNotes } from './sisters';

/** Süren dalga. t: başladığı an, turn: bu turun başı, n: kaçıncı tur */
export type Wave = { id: string; t: number; turn: number; n: number };
let live: Wave | null = null;
/** Yarıda kalan dalga kaldığı yerden sürer */
export const startWave = (id: string, now = Date.now()): Wave => (live = live && live.id === id && now - live.t < DALGA_BEKLER ? live : { id, t: now, turn: now, n: 1 });
/** Hâlâ sürüyor: yeni ve daha alçak bir dalga */
export const nextWave = (w: Wave, now = Date.now()): Wave => (live = { ...w, turn: now, n: w.n + 1 });
export const endWave = () => { live = null; };

/** Bütün geçen dalgalar */
export const waveCount = (c: Chain) => Object.values(c.waves ?? {}).reduce((t, n) => t + n, 0);
export const urgeNote = (c: Chain, gecer: boolean) => (gecer ? iki('Sigarayı Bırak’ın dalgasını açar', 'Opens the wave in Quit Smoking') : waveCount(c) ? iki(`Şimdiye kadar ${waveCount(c)} dalga geçti`, `${cogul(waveCount(c), 'wave')} passed so far`) : iki('O an buraya dokun, dalgayı izle', 'Tap here and watch the wave'));

/** Zincir Sigarayı Bırak'a bağlıysa onun dalgası açılır, istek orada sayılır */
export const openUrge = (id: string, sisters: SisterNotes) => {
  const link = sisterOf(sisters, id);
  if (link?.sister.id === 'gecer') openWave(link.sister);
  else router.push({ pathname: '/urge/[id]', params: { id } });
};
