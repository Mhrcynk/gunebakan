import { router } from 'expo-router';

import { YERLER } from '../../ortak/dock';

/** Alttaki dört yer. Listesi ve adları ortak/dock.js içinde, yan uygulamalarda da aynısı durur */
export type TabId = 'bugun' | 'yil' | 'birlikte' | 'ben';
export const TABS = YERLER.map((y) => ({ yol: y.yol, get ad() { return y.ad; }, id: y.id as TabId, path: `/${y.yol}` as '/' | '/sun' | '/friends' | '/settings' }));

const INNER: Partial<Record<string, TabId>> = { friend: 'birlikte', together: 'birlikte', group: 'birlikte', call: 'birlikte', invite: 'birlikte', notifications: 'ben', leave: 'ben', 'leave-add': 'ben', backup: 'ben', look: 'ben', apps: 'ben', year: 'yil', order: 'ben', profile: 'ben', how: 'ben', archive: 'yil', book: 'yil', month: 'yil' };
/** Açık olan ekran hangi yerin içinde. Zincir ve gününe ait her şey Bugün'dedir */
export const tabOf = (path: string): TabId => TABS.find((t) => t.path === path)?.id ?? INNER[path.split('/')[1]] ?? 'bugun';
export const isRoot = (path: string) => TABS.some((t) => t.path === path);

/** Yer değiştirir. İç ekrandaysa üstündekiler kapanır, zaten o yerdeyse again çalışır */
export const goTab = (id: TabId, path: string, again?: () => void) => {
  const to = TABS.find((t) => t.id === id)!.path;
  if (path === to) return again?.();
  if (isRoot(path)) router.navigate(to);
  else router.dismissTo(to);
};
