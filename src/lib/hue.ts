import { Platform } from 'react-native';

import { color } from '@/theme';
import type { SisterId } from './sisters';

/**
 * Yan uygulamaya bağlı zincirin kutusu o uygulamanın renginde durur: sarmalayan kutuda güneşin turuncusu uygulamanın boyasına çevrilir.
 * Bağ yalnızca tarayıcıda kurulur, renk değişkenleri de orada vardır
 */
export const hueOf = (id?: SisterId): object | undefined =>
  Platform.OS !== 'web' || !id ? undefined : {
    '--g-tint': color[`${id}Boya`], '--g-simgeBoya': color[`${id}Boya`],
    '--g-sun': color[`${id}Tara`], '--g-hatch': color[`${id}Tara`], '--g-hatchDeep': color[`${id}Tara`], '--g-dugmeTara': color[`${id}Tara`], '--g-simgeTara': color[`${id}Tara`],
  };
