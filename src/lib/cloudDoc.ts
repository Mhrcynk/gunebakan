import type { AppState } from '@/state/model';
import { emptyState, restore } from '@/state/model';
import type { Day } from './calendar';
import { Chain, inOrder } from './chains';

/** Google'daki kayıt: kullanıcı başına tek belge, zincirler kimliğiyle anahtarlanır */
export type Tree = { [key: string]: unknown };
/** Yamada "bu alanı sil" anlamına gelir */
export const GONE = Symbol('gone');

const isTree = (v: unknown): v is Tree => typeof v === 'object' && v !== null && !Array.isArray(v);
const prune = (t: Tree): Tree => {
  const out: Tree = {};
  for (const [k, v] of Object.entries(t)) {
    if (v === undefined) continue;
    if (!isTree(v)) out[k] = v;
    else {
      const p = prune(v);
      // Boş bir liste yazmak, buluttaki dolu listeyi silerdi
      if (Object.keys(p).length) out[k] = p;
    }
  }
  return out;
};

/** "Bu cihazda hatırlat" ayarı cihaza özeldir, buluta gitmez. İzinler zincirlerin içinde değil, bir kez yazılır */
export const toTree = (s: AppState): Tree => prune({ chains: Object.fromEntries(s.chains.map(({ izin: _leave, ...c }) => [c.id, c])), izin: s.izin, cumleler: s.cumleler, seen: s.seen, sound: s.sound, notify: s.notify, profil: s.profile });
/** Belgede bildirim göndericisinin alanları da durur, eşitleme onlara dokunmaz */
export const ownPart = (t: Tree): Tree => Object.fromEntries(['chains', 'izin', 'cumleler', 'seen', 'sound', 'notify', 'profil'].filter((k) => t[k] !== undefined).map((k) => [k, t[k]]));

export const fromTree = (t: Tree, local: AppState, today: Day): AppState => {
  const chains = inOrder(Object.values(isTree(t.chains) ? t.chains : {})
    // Bir cihazda silinip ötekinde işaretlenen zincirden artakalan parçalar atlanır
    .filter((c): c is Chain => isTree(c) && typeof c.name === 'string' && typeof c.start === 'string' && typeof c.id === 'string'));
  const next = restore(JSON.stringify({ ...emptyState(today), chains, izin: t.izin, cumleler: t.cumleler, seen: t.seen, sound: t.sound ?? true, notify: t.notify, profile: t.profil }), today);
  return { ...next, reminders: local.reminders, entered: true };
};

/** b'ye varmak için a'da değişecekler. Fark yoksa null. */
export const diff = (a: Tree, b: Tree): Tree | null => {
  const out: Tree = {};
  for (const k of Object.keys(a)) if (!(k in b)) out[k] = GONE;
  for (const [k, v] of Object.entries(b)) {
    const old = a[k];
    if (isTree(v) && isTree(old)) {
      const d = diff(old, v);
      if (d) out[k] = d;
    } else if (v !== old) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
};

export const apply = (a: Tree, patch: Tree | null): Tree => {
  if (!patch) return a;
  const out: Tree = { ...a };
  for (const [k, v] of Object.entries(patch)) {
    if (v === GONE) delete out[k];
    else out[k] = isTree(v) ? apply(isTree(out[k]) ? (out[k] as Tree) : {}, v) : v;
  }
  return prune(out);
};

/** Bulut değişti: buradaki henüz gönderilmemiş değişiklikler onun üstüne yeniden uygulanır */
export const rebase = (local: Tree, base: Tree | null, remote: Tree): Tree => {
  if (base) return apply(remote, diff(base, local));
  // Bu cihaz ilk kez bağlanıyor: zincirler birleşir, ayarlar buluttan gelir
  return apply(Object.keys(remote).length ? remote : local, local.chains || local.izin || local.cumleler ? { ...(local.chains ? { chains: local.chains } : null), ...(local.izin ? { izin: local.izin } : null), ...(local.cumleler ? { cumleler: local.cumleler } : null) } : null);
};
