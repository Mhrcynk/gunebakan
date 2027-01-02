import { RENK } from '../ortak/renk';

export type Shade = keyof typeof RENK;
/** Renkler ortak/renk.js içinde. Tarayıcıdaki karşılığı theme.web.ts */
export const color = RENK as Record<Shade, string>;

/** Tek yazı ailesi: Outfit */
export const font = {
  /** Ad, başlık, zincir adları ve sayılar */
  heavy: 'Outfit_500Medium',
  /** Düğmeler ve seçili olan */
  bold: 'Outfit_600SemiBold',
  /** Okunacak cümleler */
  regular: 'Outfit_400Regular',
} as const;
