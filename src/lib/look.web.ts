import { useSyncExternalStore } from 'react';

import { BUYUK, RENK } from '../../ortak/renk';
import type { Choice, Look } from './look';

export type { Choice, Look };
/** public/ortak/gorunum.js sayfanın başında kurar */
type Page = { simdi: () => Choice; dinle: (f: () => void) => () => void; sec: (v: Partial<Choice>) => void };
const page = (globalThis as { Gorunum?: Page }).Gorunum;
const NONE: Choice = { y: 'normal' };

export const canGrow = true;
export const setLook = (v: Partial<Choice>) => page?.sec(v);
const now = () => page?.simdi() ?? NONE;
const listen = (f: () => void) => page?.dinle(f) ?? (() => {});
export const textScale = () => (now().y === 'buyuk' ? BUYUK.yazi : 1);
export const useLook = (): Look => {
  const v = useSyncExternalStore(listen, now, () => NONE);
  return { y: v.y, scale: v.y === 'buyuk' ? BUYUK.yazi : 1 };
};
export const shades = RENK;
