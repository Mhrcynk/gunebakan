import { useSyncExternalStore } from 'react';

import { ACIK, BUYUK, KOYU } from '../../ortak/renk';
import type { Choice, Look } from './look';

export type { Choice, Look };
/** public/ortak/gorunum.js sayfanın başında kurar */
type Page = { simdi: () => Choice & { koyu: boolean }; dinle: (f: () => void) => () => void; sec: (v: Partial<Choice>) => void };
const page = (globalThis as { Gorunum?: Page }).Gorunum;
const NONE: Choice & { koyu: boolean } = { g: 'cihaz', y: 'normal', koyu: false };

export const canGrow = true;
export const setLook = (v: Partial<Choice>) => page?.sec(v);
const now = () => page?.simdi() ?? NONE;
const listen = (f: () => void) => page?.dinle(f) ?? (() => {});
export const textScale = () => (now().y === 'buyuk' ? BUYUK.yazi : 1);
export const useLook = (): Look => {
  const v = useSyncExternalStore(listen, now, () => NONE);
  return { g: v.g, y: v.y, dark: v.koyu, scale: v.y === 'buyuk' ? BUYUK.yazi : 1 };
};
export const useShades = () => (useLook().dark ? KOYU : ACIK);
