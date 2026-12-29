/** Yan uygulamalar: aynı adresin altında duran, bir zincirin ayrıntısını tutan küçük uygulamalar */
import type { ISODate } from './calendar';

export type SisterId = 'gecer' | 'ingilizce' | 'kitap' | 'izle';
export type Sister = { id: SisterId; name: string; about: string; path: string };
export const SISTERS: Sister[] = [
  { id: 'gecer', name: 'Geçer', about: 'Sigarayı bırakırken', path: 'gecer/' },
  { id: 'ingilizce', name: 'Dile Gel', about: 'Haftada bir İngilizce konuşma', path: 'ingilizce/' },
  { id: 'kitap', name: 'Sayfa Arası', about: 'Kitap okurken', path: 'kitap/' },
  { id: 'izle', name: 'Devamı Var', about: 'Dizi ve film izlerken', path: 'izle/' },
];

/** Belgenin "yan" alanı. Yan uygulama yazar, Günebakan yalnızca okur (ortak/bulut.mjs) */
export type SisterNote = { zincir?: string; haftalar?: Record<ISODate, string> };
/** Alt çubukta gizlenen uygulamalar false durur, geri kalanı görünür */
export type DockChoice = Partial<Record<SisterId, boolean>>;
export type SisterNotes = Partial<Record<SisterId, SisterNote>>;

/** Zincire bağlı yan uygulama ve seçilen halkanın haftasında orada yapılan iş */
export const sisterOf = (notes: SisterNotes, chainId: string, monday?: ISODate): { sister: Sister; week: string } | null => {
  const sister = SISTERS.find((s) => !!chainId && notes[s.id]?.zincir === chainId);
  return sister ? { sister, week: (monday && notes[sister.id]?.haftalar?.[monday]) || '' } : null;
};
