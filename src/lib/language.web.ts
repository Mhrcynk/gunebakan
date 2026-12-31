import { dil, dilSec } from '../../ortak/dil';
import type { Lang } from './language';

export type { Lang };
/** Tarayıcıda dil sayfa açılırken bellidir (ortak/dil.js), değişince sayfa bir kez yenilenir */
export const useLanguage = (): Lang | null => dil();
export const language = (): Lang => dil();
export const setLanguage = (l: Lang) => dilSec(l);
