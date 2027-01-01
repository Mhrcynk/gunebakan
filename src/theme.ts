import { type ColorValue, DynamicColorIOS, Platform } from 'react-native';

import { ACIK, KOYU } from '../ortak/renk';

export type Shade = keyof typeof ACIK;
/** Renkler ortak/renk.js içinde, iki görünümle. iPhone geçerli görünümü kendisi seçer (lib/look.ts). Tarayıcıdaki karşılığı theme.web.ts */
export const color = Object.fromEntries(
  (Object.keys(ACIK) as Shade[]).map((k) => [k, Platform.OS === 'ios' ? (DynamicColorIOS({ light: ACIK[k], dark: KOYU[k] }) as ColorValue) : ACIK[k]]),
) as unknown as Record<Shade, string>;

/** Tek yazı ailesi: düz, okunaklı, uçları logodaki parçalar gibi yuvarlak */
export const font = {
  book: 'Nunito_400Regular',
  strong: 'Nunito_700Bold',
  /** Ad, başlıklar, düğmeler, zincir adları ve sayılar: logonun kalınlığında */
  heavy: 'Nunito_900Black',
  /** Okunacak cümleler */
  regular: 'Nunito_600SemiBold',
} as const;
