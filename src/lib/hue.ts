import { Platform } from 'react-native';

import { color } from '@/theme';
import type { SisterId } from './sisters';

/**
 * Yan uygulamaya bağlı zincirin kutusu o uygulamanın renginde durur: sarmalayan kutuda güneşin turuncusu uygulamanın boyasına çevrilir.
 * Bağ yalnızca tarayıcıda kurulur, renk değişkenleri de orada vardır
 */
export const hueOf = (id?: SisterId): object | undefined =>
  Platform.OS !== 'web' || !id ? undefined : {
    '--g-tint': color[`${id}Boya`], '--g-dolgu': color[`${id}Boya`], '--g-simgeBoya': color[`${id}Boya`],
    '--g-sun': color[`${id}Tara`], '--g-hatch': `color-mix(in srgb, ${color[`${id}Tara`]} 28%, ${color[`${id}Boya`]})`, '--g-hatchDeep': `color-mix(in srgb, ${color[`${id}Tara`]} 45%, ${color[`${id}Boya`]})`,
  };
