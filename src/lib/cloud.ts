import type { Tree } from './cloudDoc';
import type { ISODate } from './calendar';
import type { SisterNotes } from './sisters';
import type { Pair, Side } from './together';

/** name ve photo Google'daki ad soyad ve resim adresi, yoksa boş */
export type Account = { uid: string; email: string; name: string; photo: string };
/** Arkadaşla yap: birlikte/{kod} belgeleri. İşi internetsiz bitemeyenler 'unavailable' koduyla hata verir. */
export type Pairs = {
  /** null: kayıt silinmiş */
  watch: (kod: string, on: (p: Pair | null) => void) => () => void;
  read: (kod: string) => Promise<Pair | null>;
  create: (kod: string, p: Pair) => Promise<void>;
  join: (kod: string, uid: string, side: Side, ilk: ISODate) => Promise<void>;
  write: (kod: string, uid: string, side: Side) => Promise<void>;
  remove: (kod: string) => Promise<void>;
  newCode: () => string;
};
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
  erase: (uid: string, pairs: string[]) => Promise<void>;
  pairs: Pairs;
};
/** iPhone uygulamasında henüz yok, orada kayıt telefonda durur. Tarayıcı sürümü: cloud.web.ts */
export const openCloud = async (): Promise<Cloud | null> => null;
