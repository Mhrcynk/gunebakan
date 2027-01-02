import { RENK } from '../ortak/renk';

export type Shade = keyof typeof RENK;
/** Tarayıcıda renk bir değişkendir: kâğıt, değişkeni kendi rengine çevirerek çizilir (ortak/gorunum.js, Paper.web.tsx) */
export const color = Object.fromEntries((Object.keys(RENK) as Shade[]).map((k) => [k, `var(--g-${k})`])) as Record<Shade, string>;

export const font = { heavy: 'Outfit_500Medium', bold: 'Outfit_600SemiBold', regular: 'Outfit_400Regular' } as const;
