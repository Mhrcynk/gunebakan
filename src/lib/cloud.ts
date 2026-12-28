import type { Tree } from './cloudDoc';

export type Account = { uid: string; email: string };
export type Cloud = {
  onAccount: (handle: (a: Account | null) => void) => () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  watch: (uid: string, onTree: (t: Tree) => void, onError: (code: string) => void) => () => void;
  send: (uid: string, patch: Tree) => Promise<void>;
};
/** iPhone uygulamasında henüz yok, orada kayıt telefonda durur. Tarayıcı sürümü: cloud.web.ts */
export const openCloud = async (): Promise<Cloud | null> => null;
