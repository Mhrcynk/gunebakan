import type { Tree } from './cloudDoc';
import type { ISODate } from './calendar';
import type { SisterId, SisterNote, SisterNotes } from './sisters';
import type { Aim, Done } from './aim';
import type { Bond, Card, GroupDoc, Side } from './together';

/** name ve photo Google'daki ad soyad ve resim adresi, yoksa boş */
export type Account = { uid: string; email: string; name: string; photo: string };
/** İşi internetsiz bitemeyenler 'unavailable' koduyla hata verir. */
export type Bonds = {
  /** Bu kişinin bütün arkadaşlık kayıtları, kabul edilmemiş bağlantılar dahil */
  watch: (uid: string, on: (all: Record<string, Bond>) => void, onError: (code: string) => void) => () => void;
  read: (kod: string) => Promise<Bond | null>;
  create: (kod: string, b: Bond) => Promise<void>;
  join: (kod: string, uid: string, me: Card, ilk: ISODate) => Promise<void>;
  write: (kod: string, uid: string, me: Card & { gordu?: true }) => Promise<void>;
  remove: (kod: string) => Promise<void>;
};
/** Birlikte yürüyen zincirler: birlikte/{kod} */
export type Groups = {
  /** null: kayıt silinmiş */
  watch: (kod: string, on: (p: GroupDoc | null) => void, onError: (code: string) => void) => () => void;
  /** Bu kişiye gelen çağrılar */
  calls: (uid: string, on: (all: Record<string, GroupDoc>) => void) => () => void;
  read: (kod: string) => Promise<GroupDoc | null>;
  create: (kod: string, p: GroupDoc) => Promise<void>;
  call: (kod: string, uids: string[]) => Promise<void>;
  /** Çağrıyı geri çeker ya da çağrılan kendisi hayır der */
  uncall: (kod: string, uid: string) => Promise<void>;
  /** Bağlantıyla girişi o ana kadar açar, geçmiş bir an kapatır */
  open: (kod: string, until: number) => Promise<void>;
  join: (kod: string, uid: string, side: Side) => Promise<void>;
  write: (kod: string, uid: string, side: Side) => Promise<void>;
  /** Zincirin ucundakini yazar, null kaldırır */
  /** Kendi tarafıma gönderdiğim ışınların listesi */
  ray: (kod: string, uid: string, isin: Record<string, ISODate>) => Promise<void>;
  aim: (kod: string, aim: Aim | null) => Promise<void>;
  /** Ucundaki yapıldı: listeye geçer */
  did: (kod: string, key: string, done: Done) => Promise<void>;
  /** Biri çıkar, ötekiler sürdürür. starter: başlatan ayrılıyorsa yerine geçen */
  leave: (kod: string, uid: string, starter?: string) => Promise<void>;
  remove: (kod: string) => Promise<void>;
};
export type Extra = { savings?: { uid: string; total?: number }; /** Bildirim göndericisinin açık anahtarı */ key: string; devices: string[]; /** Bildirimi İngilizce alan cihazlar */ english: string[]; /** Yan uygulamaların bağlı zincirleri ve haftaları */ sisters: SisterNotes };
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
  /** Bildirimi açık cihazda dil değişti: gönderici o cihaza yeni dilde yazar */
  saveLang: (uid: string, device: string) => Promise<void>;
  /** Uygulamalar'daki anahtar. Yan uygulama açılınca uygular */
  askSister: (uid: string, id: SisterId, ask: NonNullable<SisterNote['istek']>) => Promise<void>;
  send: (uid: string, patch: Tree) => Promise<void>;
  /** Hesabı siler: önce buluttaki kayıt, sonra Google girişinin kaydı. Google yakın zamanda girilmiş olmasını ister. */
  erase: (uid: string, groups: string[]) => Promise<void>;
  newCode: () => string;
  bonds: Bonds;
  groups: Groups;
};
/** iPhone uygulamasında henüz yok, orada kayıt telefonda durur. Tarayıcı sürümü: cloud.web.ts */
export const openCloud = async (): Promise<Cloud | null> => null;
