import type { Day } from '@/lib/calendar';
import { apply, diff, fromTree, rebase, toTree, Tree } from '@/lib/cloudDoc';
import { Action, AppState, emptyState, reduce } from './model';

/** Uygulama kaydı ve bulutun bilinen son hâli birlikte durur, aradaki fark gönderilmeyi bekleyen değişikliktir */
export type Synced = { app: AppState; uid: string | null; base: Tree | null; /** Gönderildi, sunucu daha onaylamadı. undo: bilinen hâlden geri çıkaran yama. Yalnızca bellekte durur */ flying?: { patch: Tree; undo: Tree | null }[] };
export type SyncAction =
  | { type: 'load'; state: Synced }
  | { type: 'account'; uid: string; today: Day }
  | { type: 'remote'; tree: Tree; today: Day }
  | { type: 'sent'; patch: Tree }
  /** Sunucu kabul etti ya da reddetti */
  | { type: 'landed'; patch: Tree }
  | { type: 'rejected'; patch: Tree }
  | { type: 'signedOut'; today: Day };

export const pending = (s: Synced): Tree | null => (s.uid && s.base ? diff(s.base, toTree(s.app)) : null);

const own = new Set(['load', 'account', 'remote', 'sent', 'landed', 'rejected', 'signedOut']);
const isSync = (a: Action | SyncAction): a is SyncAction => own.has(a.type);

export const reduceSynced = (s: Synced, a: Action | SyncAction): Synced => {
  if (!isSync(a)) {
    const app = reduce(s.app, a);
    return app === s.app ? s : { ...s, app };
  }
  switch (a.type) {
    case 'load':
      return a.state;
    case 'account':
      if (s.uid === a.uid) return s;
      // Başka bir hesabın kaydı bu hesaba karışmasın. Girişsiz tutulan kayıt ise hesaba taşınır.
      return { app: s.uid ? emptyState(a.today) : s.app, uid: a.uid, base: null };
    case 'remote': {
      const mine = toTree(s.app);
      // Firestore reddedilen yazmayı ekrandan geri alır: havadaki değişiklik gelen kaydın üstünde sayılır, işaret kaybolmaz
      const next = rebase(mine, s.base, (s.flying ?? []).reduce((t, f) => apply(t, f.patch), a.tree));
      const same = !diff(mine, next);
      if (same && s.base && !diff(s.base, a.tree)) return s;
      return { ...s, base: a.tree, app: same ? s.app : fromTree(next, s.app, a.today) };
    }
    case 'sent': {
      const before = s.base ?? {};
      const base = apply(before, a.patch);
      return { ...s, base, flying: [...(s.flying ?? []), { patch: a.patch, undo: diff(base, before) }] };
    }
    case 'landed':
      return { ...s, flying: s.flying?.filter((f) => f.patch !== a.patch) };
    case 'rejected': {
      // Bilinen hâlden geri çıkar: değişiklik yeniden "gönderilmeyi bekleyen" olur
      const f = s.flying?.find((x) => x.patch === a.patch);
      return f ? { ...s, base: apply(s.base ?? {}, f.undo), flying: s.flying!.filter((x) => x !== f) } : s;
    }
    case 'signedOut':
      return { app: emptyState(a.today), uid: null, base: null };
  }
};
