import type { Action } from '@/state/model';
import type { SisterId, SisterNotes } from './sisters';

/** iPhone uygulamasında yan uygulamalar tarayıcıda açılır, aynı cihazda ortak bir kayıt yoktur. Tarayıcı sürümü: sisterBox.web.ts */
export const watchBox = (_on: (notes: SisterNotes, work: Extract<Action, { type: 'sister' }>[]) => void): (() => void) => () => {};
export const askBox = (_id: SisterId, _zincir: string, _z: number): void => {};
export const dropAsk = (_id: SisterId): void => {};
