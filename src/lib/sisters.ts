/** Yan uygulamalar: aynı adresin altında duran, bir zincirin ayrıntısını tutan küçük uygulamalar */
import { iki } from '../../ortak/dil';
import { ADLAR } from '../../ortak/adlar';
import type { ISODate } from './calendar';
import type { Goal } from './chains';

export type SisterId = 'gecer' | 'ingilizce' | 'kitap' | 'spor';
/** about: Uygulamalar'da dört kutuda alt alta durur, dördü de tek satıra sığacak kadar kısa ve aynı kalıpta. chain: bu uygulama için açılacak zincir, yan uygulamanın kendi açtığıyla aynıdır (yeniZincir) */
export type Sister = { id: SisterId; name: string; about: string; /** Bağlı zincirin düğmesi: iş orada yapılınca gün kendiliğinden işaretlenir. Sigarayı Bırak'ta yoktur, gün Bugün'de işaretlenir */ work?: string; path: string; chain: { name: string; quit?: boolean; goal: Goal; time: string } };
export const SISTERS: Sister[] = [
  { id: 'gecer', get name() { return ADLAR.gecer; }, get about() { return iki('İstek ve kumbara', 'Cravings, savings'); }, path: 'gecer/', chain: { get name() { return iki('Sigara', 'Smoking'); }, quit: true, goal: 7, time: '21:30' } },
  { id: 'ingilizce', get name() { return ADLAR.ingilizce; }, get about() { return iki('Ders ve kelimeler', 'Lessons, words'); }, get work() { return iki('Ders', 'Lesson'); }, path: 'ingilizce/', chain: { get name() { return iki('İngilizce', 'English'); }, goal: 5, time: '20:00' } },
  { id: 'kitap', get name() { return ADLAR.kitap; }, get about() { return iki('Raf ve alıntılar', 'Shelf, quotes'); }, get work() { return iki('Okudum', 'I read'); }, path: 'kitap/', chain: { get name() { return iki('Kitap', 'Reading'); }, goal: 5, time: '21:00' } },
  { id: 'spor', get name() { return ADLAR.spor; }, get about() { return iki('Program, gelişim', 'Plan, progress'); }, get work() { return iki('Başla', 'Start'); }, path: 'spor/', chain: { get name() { return iki('Spor', 'Workout'); }, goal: 3, time: '19:00' } },
];

/**
 * Belgenin "yan" alanı, girişsizde yan/v1 kutusu. Yan uygulama yazar (ortak/bulut.mjs, ortak/yerel.js), Günebakan yalnızca istek yazar.
 * z: bağın yan uygulamada seçildiği an. istek: Uygulamalar'daki anahtarla yapılan seçim
 */
export type SisterNote = { zincir?: string; haftalar?: Record<ISODate, string>; /** Ay -> o ay yapılan iş: '2027-03' (month.ts) */ aylar?: Record<string, string>; /** Pazartesi -> o hafta biten kitap ya da ders (marks.ts) */ izler?: Record<ISODate, string>; /** Aynı özetlerin İngilizcesi. Eski kayıtta yoktur, o zaman Türkçesi görünür */ en?: { haftalar?: Record<ISODate, string>; aylar?: Record<string, string>; izler?: Record<ISODate, string> }; /** Kitap Oku'nun alıntıları (ortak/soz.js): gün, cümle, kitabın adı */ sozler?: { g: ISODate; m: string; ad: string }[]; z?: number; istek?: { zincir: string; z: number } };
export type SisterNotes = Partial<Record<SisterId, SisterNote>>;

/** Adın içinde geçen sözcükler, iki dilde */
const ADAY = { gecer: /sigara|tütün|smok|cigar/, kitap: /kitap|oku|roman|sayfa|read|book|page/, ingilizce: /ingilizce|english|ıngilizce/, spor: /spor|antrenman|gym|fitness|egzersiz|ağırlık|workout|exercise|training/ };
/** Yazılan addan hangi yardımcının uyduğu: öneri değil, adı geçen iş için var olan uygulama. Uymuyorsa null */
export const sisterFor = (name: string, quit: boolean): SisterId | null => {
  const t = name.toLocaleLowerCase('tr');
  return (Object.keys(ADAY) as SisterId[]).find((id) => (id === 'gecer') === quit && ADAY[id].test(t)) ?? null;
};
/** Zincire seçilebilecek yardımcılar: türü uyan ve başka süren zincire bağlı olmayan */
export const freeSisters = (notes: SisterNotes, chains: { id: string; archived?: boolean }[], quit: boolean, own?: string): Sister[] =>
  SISTERS.filter((s) => !!s.chain.quit === quit && (!notes[s.id]?.zincir || notes[s.id]!.zincir === own || !chains.some((c) => c.id === notes[s.id]!.zincir && !c.archived)));
/** Yan uygulama için açılan zincirin kimliği. Eskisi biten zincirlerde duruyorsa üstüne yazılmaz (ortak/yerel.js, yeniKimlik) */
export const freshId = (s: Sister, chains: { id: string }[]): string => (chains.some((c) => c.id === `yan-${s.id}`) ? `yan-${s.id}-${Date.now().toString(36)}` : `yan-${s.id}`);
/** Anahtarla yapılan seçim yan uygulama açılana kadar bekler, o arada da görünen odur */
export const settled = (notes: SisterNotes): SisterNotes =>
  Object.fromEntries((Object.entries(notes) as [string, SisterNote][]).map(([id, n]) => [id, n.istek && n.istek.z > (n.z ?? 0) ? { ...n, zincir: n.istek.zincir } : n]));

/** Yan uygulamanın yazdığı özet, seçilen dilde */
export const noteOf = (n: SisterNote | undefined, list: 'haftalar' | 'aylar' | 'izler', key: string): string | undefined => iki(n?.[list]?.[key], n?.en?.[list]?.[key] ?? n?.[list]?.[key]);
/** Zincire bağlı yan uygulama ve seçilen halkanın haftasında orada yapılan iş */
export const sisterOf = (notes: SisterNotes, chainId: string, monday?: ISODate): { sister: Sister; week: string } | null => {
  const sister = SISTERS.find((s) => !!chainId && notes[s.id]?.zincir === chainId);
  return sister ? { sister, week: (monday && noteOf(notes[sister.id], 'haftalar', monday)) || '' } : null;
};
