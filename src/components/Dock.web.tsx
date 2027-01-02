import { useIsFocused, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { dockHazirla, dockKoy, dockSakla } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { dayParts } from '@/lib/chains';
import { goTab, TabId, tabOf } from '@/lib/tabs';
import { useStore } from '@/state/store';
import type { DockProps } from './Dock';

export { DOCK_SPACE, dockRoom } from './dockSize';

/** Ekran değişirken eskisi kaldırır, yenisi koyar. Arada kaybolmasın diye kaldırma biraz bekler */
let leaving: ReturnType<typeof setTimeout> | undefined;

/** Tarayıcıda yan uygulamalarla aynı çubuk (ortak/dock.js): sayfada bir tane durur, ekran değişince yerinden oynamaz. Telefon uygulamasındaki karşılığı Dock.tsx */
export function Dock({ width, middle, tab: own, onAgain }: DockProps) {
  const { state, today, cloud, together } = useStore();
  const focused = useIsFocused();
  const path = usePathname();
  const calls = together.calls.length;
  const waiting = cloud.status === 'loading' || cloud.fetching;
  const inside = state.entered || state.chains.length > 0 || cloud.status === 'in';
  const { all, left } = dayParts(state.chains, today);
  const ids = JSON.stringify({ hepsi: all.map((c) => c.id), acik: left.map((c) => c.id) });
  // Yan uygulamalar buradan Günebakan’ın kullanıldığını, girişi, bekleyen çağrıyı ve günün işlerini öğrenir
  useEffect(() => {
    if (!waiting && inside) dockSakla({ hesap: cloud.status === 'in', cagri: calls, gunes: { g: toISO(today), ...JSON.parse(ids) } });
  }, [waiting, inside, cloud.status, calls, today, ids]);
  const go = useRef<(id: TabId) => void>(() => {});
  go.current = (id) => goTab(id, path, onAgain);
  const tab = own ?? tabOf(path);
  useEffect(() => {
    if (!focused) return;
    clearTimeout(leaving);
    dockKoy({ aktif: tab, cagri: calls, git: (id: TabId) => go.current(id), en: `${Math.min(width, 460)}px`, x: middle === undefined ? undefined : `${middle}px`});
    return () => {
      clearTimeout(leaving);
      leaving = setTimeout(() => dockKoy(null), 60);
    };
  }, [focused, tab, calls, width, middle]);
  useEffect(() => dockHazirla('gunebakan'), []);
  return null;
}
