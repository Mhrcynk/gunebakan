import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { ACIK } from '../../ortak/renk';
import { useShades } from './look';

/** Telefonun üst şeridi öndeki ekranın tepesiyle aynı renktir, ekran kapanınca zemine döner (ortak/gorunum.js) */
export const useTopStrip = (name: keyof typeof ACIK): void => {
  const focused = useIsFocused();
  const shades = useShades();
  useEffect(() => {
    const m = Platform.OS === 'web' && focused ? document.querySelector<HTMLMetaElement>('meta[name=theme-color]') : null;
    if (!m) return;
    const paint = (k: keyof typeof ACIK) => ((m.dataset.zemin = k), (m.content = shades[k]));
    paint(name);
    return () => void paint('white');
  }, [focused, name, shades]);
};
