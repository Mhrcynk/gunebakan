import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { coz, YER } from '../../ortak/gorunum';
import { RENK } from '../../ortak/renk';

/** y: yazı boyu, yalnızca tarayıcıda; telefon uygulaması telefonun yazı ayarına uyar. Renk seçimi şimdilik yoktur, tek ton koyudur */
export type Choice = { y: 'normal' | 'buyuk' };
export type Look = Choice & { /** Yazıların çarpanı */ scale: number };
export const canGrow = false;

let choice: Choice = { y: 'normal' };
const listeners = new Set<() => void>();
AsyncStorage.getItem(YER).then((raw) => {
  if (!raw) return;
  choice = coz(raw) as Choice;
  listeners.forEach((f) => f());
}).catch(() => {});
export const setLook = (v: Partial<Choice>) => {
  choice = { ...choice, ...v };
  AsyncStorage.setItem(YER, JSON.stringify(choice)).catch(() => {});
  listeners.forEach((f) => f());
};
export const useLook = (): Look => ({ ...useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => choice, () => choice), scale: 1 });
export const textScale = () => 1;
/** Renk değişimi canlandırılan yerler için renk kodları */
export const shades = RENK;
