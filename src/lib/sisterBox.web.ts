import type { Action } from '@/state/model';
import { SisterId, SisterNote, SisterNotes, SISTERS } from './sisters';

/** Girişsiz kullanımda yan uygulamalarla aradaki kutu. Biçimi ve öteki ucu ortak/yerel.js içinde */
const BOX = 'yan/v1';
type Work = Extract<Action, { type: 'sister' }>;
type Slot = SisterNote & Pick<Work, 'ac' | 'bas' | 'giden' | 'satir'>;
type Box = Partial<Record<SisterId, Slot>>;

const read = (): Box => {
  try {
    const b = JSON.parse(localStorage.getItem(BOX) ?? 'null') as Box | null;
    return b && typeof b === 'object' ? b : {};
  } catch {
    return {};
  }
};
const write = (b: Box) => {
  try {
    localStorage.setItem(BOX, JSON.stringify(b));
  } catch {
    // Yazılamazsa iş kutuda kalır, sonraki açılışta yine alınır
  }
};
/** Yan uygulamanın bıraktığı işleri alır ve kutudan siler, geriye yalnızca bağ kalır */
const take = (): { notes: SisterNotes; work: Work[] } => {
  const box = read();
  const notes: SisterNotes = {};
  const work: Work[] = [];
  for (const { id } of SISTERS) {
    const slot = box[id];
    if (!slot) continue;
    const { ac, bas, giden, satir, ...note } = slot;
    notes[id] = note;
    if (ac || bas || giden || satir) work.push({ type: 'sister', ac, bas, giden, satir });
  }
  if (work.length) write(notes);
  return { notes, work };
};

/** Kutudaki bağlar, işlere dokunmadan: ilk çizimde zincirler kendi renginde gelsin */
export const peekBox = (): SisterNotes => Object.fromEntries(Object.entries(read()).map(([id, { ac: _a, bas: _b, giden: _g, satir: _s, ...note }]) => [id, note]));
/** Hesaptan en son gelen bağlar. Hesap açılana kadar bunlar görünür, yoksa bağlı zincir her açılışta önce turuncu sonra kendi renginde gelirdi */
const LAST = 'bag/v1';
export const lastNotes = (uid: string | null): SisterNotes => {
  try {
    const v = JSON.parse(localStorage.getItem(LAST) ?? 'null') as { uid?: string; yan?: SisterNotes } | null;
    return uid && v?.uid === uid && v.yan && typeof v.yan === 'object' ? v.yan : {};
  } catch {
    return {};
  }
};
export const keepNotes = (uid: string, yan: SisterNotes): void => {
  try {
    localStorage.setItem(LAST, JSON.stringify({ uid, yan }));
  } catch {
    // Yazılamazsa yalnızca renk sonradan gelir
  }
};
export const dropNotes = (): void => {
  try {
    localStorage.removeItem(LAST);
  } catch {
    // Kayıt tutulamayan sekmede silinecek bir şey de yoktur
  }
};
/** Açılışta ve yan uygulamadan her dönüşte kutuya bakar */
export const watchBox = (on: (notes: SisterNotes, work: Work[]) => void): (() => void) => {
  const look = () => {
    if (document.visibilityState === 'hidden') return;
    const { notes, work } = take();
    on(notes, work);
  };
  const other = (e: StorageEvent) => e.key === BOX && look();
  look();
  window.addEventListener('pageshow', look);
  window.addEventListener('focus', look);
  window.addEventListener('storage', other);
  document.addEventListener('visibilitychange', look);
  return () => {
    window.removeEventListener('pageshow', look);
    window.removeEventListener('focus', look);
    window.removeEventListener('storage', other);
    document.removeEventListener('visibilitychange', look);
  };
};
/** Uygulamalar'daki anahtar: yan uygulama açılınca bu zincire geçer. zincir boşsa bağ kalkar */
export const askBox = (id: SisterId, zincir: string, z: number): void => {
  const box = read();
  write({ ...box, [id]: { ...box[id], istek: { zincir, z } } });
};
/** İstek hesaba taşındı */
export const dropAsk = (id: SisterId): void => {
  const box = read();
  const { istek: _gone, ...rest } = box[id] ?? {};
  write({ ...box, [id]: rest });
};
/** Yan uygulamadan çıkış yapan hesap (ortak/bulut.mjs, cikis). Okununca silinir */
export const leftWith = (): string | null => {
  try {
    const uid = localStorage.getItem('cikis/v1');
    localStorage.removeItem('cikis/v1');
    return uid;
  } catch {
    return null;
  }
};
