import { useEffect } from 'react';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { layoutFor } from '@/lib/layout';
import { SPRING } from '@/lib/motion';
import { color } from '@/theme';

const ACircle = Animated.createAnimatedComponent(Circle);
const MOST = 53;

function Dot({ x, y, r, i }: { x: number; y: number; r: number; i: number }) {
  const sx = useSharedValue(x);
  const sy = useSharedValue(y);
  const sr = useSharedValue(r);
  useEffect(() => {
    const go = (n: number) => withDelay(i * 5, withSpring(n, SPRING.glide));
    sx.value = go(x);
    sy.value = go(y);
    sr.value = go(r);
  }, [x, y, r, i, sx, sy, sr]);
  const props = useAnimatedProps(() => ({ cx: sx.value, cy: sy.value, r: Math.max(0, sr.value), strokeOpacity: sr.value > 0.4 ? 1 : 0 }));
  return <ACircle fill={i ? color.white : color.sun} stroke={color.ink} strokeWidth={1.6} animatedProps={props} />;
}

/** Seçilen sürenin zincirde nasıl görüneceği. Süre değişince halkalar yeni şekle dizilir. */
export function MiniShape({ count }: { count: number }) {
  const l = layoutFor(count);
  const k = l.kind === 'eight' ? 0.27 : l.kind === 'one' ? 0.38 : 0.31;
  return (
    <Svg width={130} height={184} viewBox="0 0 130 184">
      {Array.from({ length: MOST }, (_, j) => {
        const i = MOST - 1 - j; // ilk halka en üstte kalsın
        const s = l.spots[Math.min(i, count - 1)];
        return <Dot key={i} i={i} x={65 + s.x * k} y={92 + s.y * k} r={i < count ? l.radius * k : 0} />;
      })}
    </Svg>
  );
}
