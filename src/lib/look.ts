import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { coz, YER } from '../../ortak/gorunum';
import { ACIK, KOYU } from '../../ortak/renk';

/** g: cihaza uy, açık ya da koyu. y: yazı boyu, yalnızca tarayıcıda; telefon uygulaması telefonun yazı ayarına uyar */
export type Choice = { g: 'cihaz' | 'acik' | 'koyu'; y: 'normal' | 'buyuk' };
export type Look = Choice & { dark: boolean; /** Yazıların çarpanı */ scale: number };
export const canGrow = false;

let choice: Choice = { g: Platform.OS === 'ios' ? 'cihaz' : 'acik', y: 'normal' };
const listeners = new Set<() => void>();
const apply = () => {
  // Android'de koyu renkler henüz yok
  if (Platform.OS === 'ios') Appearance.setColorScheme(choice.g === 'cihaz' ? 'unspecified' : choice.g === 'koyu' ? 'dark' : 'light');
  listeners.forEach((f) => f());
};
AsyncStorage.getItem(YER).then((raw) => {
  if (!raw) return;
  choice = coz(raw) as Choice;
  apply();
}).catch(() => {});
export const setLook = (v: Partial<Choice>) => {
  choice = { ...choice, ...v };
  AsyncStorage.setItem(YER, JSON.stringify(choice)).catch(() => {});
  apply();
};
export const useLook = (): Look => {
  const c = useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => choice, () => choice);
  const dark = useColorScheme() === 'dark' && Platform.OS === 'ios';
  return { ...c, dark, scale: 1 };
};
export const textScale = () => 1;
/** Renk değişimi canlandırılan yerler için geçerli görünümün renk kodları */
export const useShades = () => (useLook().dark ? KOYU : ACIK);
