import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Gökyüzünün dört hâli (Sky.tsx). Renkleri ortak/renk.js içinde */
export type Hour = 'sabah' | 'ogle' | 'aksam' | 'gece';
export const hourOf = (h: number): Hour => (h < 5 || h >= 21 ? 'gece' : h < 10 ? 'sabah' : h < 17 ? 'ogle' : 'aksam');
/** Güneşin ışınları çift çift açılır: hiçbir iş yapılmadan ışın yoktur, hepsi bitince sekiz çift. Bitmeden sekizinci çift açılmaz */
export const pairsOf = (part: number): number => (part >= 1 ? 8 : Math.min(7, Math.round(part * 8)));
/** Saat geçince gök kendiliğinden değişir */
export const useSkyHour = (): Hour => {
  const [hour, setHour] = useState(() => hourOf(new Date().getHours()));
  useEffect(() => {
    const look = () => setHour(hourOf(new Date().getHours()));
    const t = setInterval(look, 60_000);
    const sub = AppState.addEventListener('change', look);
    return () => (clearInterval(t), sub.remove());
  }, []);
  return hour;
};
