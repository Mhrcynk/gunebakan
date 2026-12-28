import type { Day } from '@/lib/calendar';
import { apply, diff, fromTree, rebase, toTree, Tree } from '@/lib/cloudDoc';
import { Action, AppState, emptyState, reduce } from './model';

/** Uygulama kaydı ve bulutun bilinen son hâli birlikte durur, aradaki fark gönderilmeyi bekleyen değişikliktir */
export type Synced = { app: AppState; uid: string | null; base: Tree | null };
export type SyncAction =
  | { type: 'load'; state: Synced }
  | { type: 'account'; uid: string; today: Day }
  | { type: 'remote'; tree: Tree; today: Day }
  | { type: 'sent'; patch: Tree }
  | { type: 'signedOut'; today: Day };

export const pending = (s: Synced): Tree | null => (s.uid && s.base ? diff(s.base, toTree(s.app)) : null);

const own = new Set(['load', 'account', 'remote', 'sent', 'signedOut']);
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
      const next = rebase(mine, s.base, a.tree);
      const same = !diff(mine, next);
      if (same && s.base && !diff(s.base, a.tree)) return s;
      return { ...s, base: a.tree, app: same ? s.app : fromTree(next, s.app, a.today) };
    }
    case 'sent':
      return { ...s, base: apply(s.base ?? {}, a.patch) };
    case 'signedOut':
      return { app: emptyState(a.today), uid: null, base: null };
  }
};
