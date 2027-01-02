import { useEffect } from 'react';
import Animated, { SharedValue, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Line } from 'react-native-svg';

import { TIME } from '@/lib/motion';
import { color } from '@/theme';

const ALine = Animated.createAnimatedComponent(Line);
const COUNT = 10;
function Ray({ i, cx, cy, r, p, tint }: { i: number; cx: number; cy: number; r: number; p: SharedValue<number>; tint: string }) {
  const a = (i / COUNT) * Math.PI * 2 - Math.PI / 2;
  const [x, y] = [Math.cos(a), Math.sin(a)];
  const [from, to] = [r * 1.25, r * 1.5];
  const props = useAnimatedProps(() => {
    const end = from + (to - from) * p.value;
    return { x2: cx + x * end, y2: cy + y * end, strokeOpacity: p.value > 0 ? 1 : 0 };
  });
  return <ALine x1={cx + x * from} y1={cy + y * from} stroke={tint} strokeWidth={Math.max(2, r * 0.11)} strokeLinecap="round" animatedProps={props} />;
}
/** Arkadaştan gelen ışın: kapanan halkanın çevresinde kısa ışınlar. Ekran açılınca uzar */
export function Rays({ tint = color.sun, ...at }: { cx: number; cy: number; r: number; tint?: string }) {
  const still = useReducedMotion();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    p.value = still ? 1 : withDelay(250, withTiming(1, TIME.burst));
  }, [p, still]);
  return <>{Array.from({ length: COUNT }, (_, i) => <Ray key={i} i={i} p={p} tint={tint} {...at} />)}</>;
}
