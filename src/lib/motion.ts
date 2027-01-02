import { Easing, ReduceMotion } from 'react-native-reanimated';

/**
 * Hareket ölçüleri tek yerde. Yay değerleri beUI Native'den (MIT, github.com/starc007/beui-native),
 * süre ve yumuşatmalar transitions.dev'den uyarlandı.
 */
const reduceMotion = ReduceMotion.System;
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);
export const SPRING = {
  /** Düğmeye basınca */
  press: { stiffness: 500, damping: 30, mass: 0.6, reduceMotion },
  /** Bir yerden bir yere kayan seçim */
  glide: { stiffness: 360, damping: 32, mass: 0.6, reduceMotion },
  /** Alttan açılan sayfa: kararlı, geri sekmez */
  sheet: { stiffness: 380, damping: 40, mass: 0.8, reduceMotion },
  /** Anahtarın ağır başlığı */
  thumb: { stiffness: 800, damping: 80, mass: 4, reduceMotion },
} as const;
export const TIME = {
  quick: { duration: 150, easing: EASE, reduceMotion },
  fast: { duration: 250, easing: EASE, reduceMotion },
  /** Dockun açılışı */
  open: { duration: 280, easing: EASE, reduceMotion },
  /** Kapanışı açılıştan kısadır */
  close: { duration: 220, easing: EASE, reduceMotion },
  slow: { duration: 500, easing: EASE, reduceMotion },
  /** Halkadan fırlayan ışıklar */
  burst: { duration: 900, easing: Easing.out(Easing.quad), reduceMotion },
  leave: { duration: 220, easing: Easing.bezier(0.32, 0, 0.67, 0), reduceMotion },
} as const;
