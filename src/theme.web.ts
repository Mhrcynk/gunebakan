import { ACIK } from '../ortak/renk';

export type Shade = keyof typeof ACIK;
/** Tarayıcıda renk bir değişkendir: görünüm değişince ekran yeniden çizilmeden döner (ortak/gorunum.js) */
export const color = Object.fromEntries((Object.keys(ACIK) as Shade[]).map((k) => [k, `var(--g-${k})`])) as Record<Shade, string>;

export const font = {
  book: 'Nunito_400Regular',
  strong: 'Nunito_700Bold',
  heavy: 'Nunito_900Black',
  regular: 'Nunito_600SemiBold',
} as const;
