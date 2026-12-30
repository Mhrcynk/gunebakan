/** Yan uygulamalar: aynı adresin altında duran, bir zincirin ayrıntısını tutan küçük uygulamalar */
import type { ISODate } from './calendar';

export type SisterId = 'gecer' | 'ingilizce' | 'kitap';
export type Sister = { id: SisterId; name: string; about: string; /** Kartının zemini, uygulamanın kendi açık rengi */ pale: string; path: string };
export const SISTERS: Sister[] = [
  { id: 'gecer', name: 'Geçer', about: 'Sigarayı bırakırken', pale: '#EDF5E6', path: 'gecer/' },
  { id: 'ingilizce', name: 'Dile Gel', about: 'Seviyene göre İngilizce konuşma', pale: '#E6F1F5', path: 'ingilizce/' },
  { id: 'kitap', name: 'Sayfa Arası', about: 'Basılı kitap okurken', pale: '#FBEEF0', path: 'kitap/' },
];

/** Belgenin "yan" alanı. Yan uygulama yazar, Günebakan yalnızca okur (ortak/bulut.mjs) */
export type SisterNote = { zincir?: string; haftalar?: Record<ISODate, string> };
export type SisterNotes = Partial<Record<SisterId, SisterNote>>;

/** Zincire bağlı yan uygulama ve seçilen halkanın haftasında orada yapılan iş */
export const sisterOf = (notes: SisterNotes, chainId: string, monday?: ISODate): { sister: Sister; week: string } | null => {
  const sister = SISTERS.find((s) => !!chainId && notes[s.id]?.zincir === chainId);
  return sister ? { sister, week: (monday && notes[sister.id]?.haftalar?.[monday]) || '' } : null;
};
