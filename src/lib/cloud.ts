import type { Tree } from './cloudDoc';
import type { SisterNotes } from './sisters';

export type Account = { uid: string; email: string };
export type Extra = { /** Bildirim göndericisinin açık anahtarı */ key: string; devices: string[]; /** Yan uygulamaların bağlı zincirleri ve haftaları */ sisters: SisterNotes };
export type Cloud = {
  onAccount: (handle: (a: Account | null) => void) => () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Ana ekran simgesinden yapılan girişte Google'dan hatayla dönüldüyse */
  failed: unknown;
  /** extra: zincirlerin dışında kalan, yalnızca okunan alanlar */
  watch: (uid: string, onTree: (t: Tree) => void, onError: (code: string) => void, onExtra: (e: Extra) => void) => () => void;
  /** Bu cihazın bildirim aboneliğini yazar, null siler */
  saveDevice: (uid: string, device: string, sub: string | null) => Promise<void>;
  send: (uid: string, patch: Tree) => Promise<void>;
  /** Hesabı siler: önce buluttaki kayıt, sonra Google girişinin kaydı. Google yakın zamanda girilmiş olmasını ister. */
  erase: (uid: string) => Promise<void>;
};
/** iPhone uygulamasında henüz yok, orada kayıt telefonda durur. Tarayıcı sürümü: cloud.web.ts */
export const openCloud = async (): Promise<Cloud | null> => null;
