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
