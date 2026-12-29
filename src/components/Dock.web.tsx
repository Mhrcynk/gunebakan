import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';

import { dockHazirla, dockKoy, dockSakla, dockVerisi } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import type { DockProps } from './Dock';

export { DOCK_SPACE, dockRoom } from './Capsule';

/** Ekran değişirken eskisi kaldırır, yenisi koyar. Arada kaybolmasın diye kaldırma biraz bekler */
let leaving: ReturnType<typeof setTimeout> | undefined;

/**
 * Tarayıcıda Günebakan da yan uygulamalarla aynı docku kullanır (ortak/dock.js): sayfada bir tane durur, ekran değişince yerinden oynamaz.
 * Telefon uygulamasındaki karşılığı Dock.tsx.
 */
export function Dock({ width, ground = color.white, middle, onHome }: DockProps) {
  const { state, today, cloud } = useStore();
  const focused = useIsFocused();
  const day = toISO(today);
  const data = useMemo(() => dockVerisi(state.chains, cloud.sisters, day), [state.chains, cloud.sisters, day]);
  const waiting = cloud.status === 'loading' || cloud.fetching;
  // Yan uygulamalar aynı kaydı okur, açılır açılmaz doğru hâliyle çizilirler
  useEffect(() => {
    if (!waiting) dockSakla({ veri: data, ayar: state.dock });
  }, [data, state.dock, waiting]);
  const home = useRef(onHome);
  home.current = onHome;
  useEffect(() => {
    if (!focused) return;
    clearTimeout(leaving);
    dockKoy({ aktif: 'gunebakan', bugun: day, veri: data, ayar: state.dock, gunes: () => home.current(), en: `${width}px`, x: middle === undefined ? undefined : `${middle}px`, zemin: ground });
    return () => {
      clearTimeout(leaving);
      leaving = setTimeout(() => dockKoy(null), 60);
    };
  }, [focused, day, data, state.dock, width, middle, ground]);
  useEffect(() => {
    dockHazirla('gunebakan', state.dock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
