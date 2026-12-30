import { useIsFocused, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { dockHazirla, dockKoy, dockSakla } from '../../ortak/dock';
import { goTab, TabId, tabOf } from '@/lib/tabs';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import type { DockProps } from './Dock';

export { DOCK_SPACE, dockRoom } from './dockSize';

/** Ekran değişirken eskisi kaldırır, yenisi koyar. Arada kaybolmasın diye kaldırma biraz bekler */
let leaving: ReturnType<typeof setTimeout> | undefined;

/** Tarayıcıda yan uygulamalarla aynı çubuk (ortak/dock.js): sayfada bir tane durur, ekran değişince yerinden oynamaz. Telefon uygulamasındaki karşılığı Dock.tsx */
export function Dock({ width, ground = color.white, middle, tab: own, onAgain }: DockProps) {
  const { state, cloud, together } = useStore();
  const focused = useIsFocused();
  const path = usePathname();
  const calls = together.calls.length;
  const waiting = cloud.status === 'loading' || cloud.fetching;
  const inside = state.entered || state.chains.length > 0 || cloud.status === 'in';
  // Yan uygulamalar buradan Günebakan'ın kullanıldığını, girişi ve bekleyen çağrıyı öğrenir
  useEffect(() => {
    if (!waiting && inside) dockSakla({ hesap: cloud.status === 'in', cagri: calls });
  }, [waiting, inside, cloud.status, calls]);
  const go = useRef<(id: TabId) => void>(() => {});
  go.current = (id) => goTab(id, path, onAgain);
  const tab = own ?? tabOf(path);
  useEffect(() => {
    if (!focused) return;
    clearTimeout(leaving);
    dockKoy({ aktif: tab, cagri: calls, git: (id: TabId) => go.current(id), en: `${width}px`, x: middle === undefined ? undefined : `${middle}px`, zemin: ground });
    return () => {
      clearTimeout(leaving);
      leaving = setTimeout(() => dockKoy(null), 60);
    };
  }, [focused, tab, calls, width, middle, ground]);
  useEffect(() => dockHazirla('gunebakan'), []);
  return null;
}
