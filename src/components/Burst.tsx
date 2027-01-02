import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Animated, { SharedValue, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { steady } from '@/lib/arcs';
import { TIME } from '@/lib/motion';
import { color } from '@/theme';

const ALine = Animated.createAnimatedComponent(Line);
type RayProps = { i: number; many: number; c: number; from: number; reach: number; width: number; p: SharedValue<number> };
function Ray({ i, many, c, from, reach, width, p }: RayProps) {
  const a = (i / many) * Math.PI * 2 + (steady(i) - 0.5) * 0.12;
  const x = Math.cos(a);
  const y = Math.sin(a);
  const len = reach * (0.3 + 0.3 * steady(i + 9));
  const props = useAnimatedProps(() => {
    const t = p.value;
    const tail = from + reach * t * 0.9;
    const head = tail + len * Math.min(1, t * 2.2);
    return { x1: c + x * tail, y1: c + y * tail, x2: c + x * head, y2: c + y * head, strokeOpacity: t <= 0 ? 0 : 1 - Math.max(0, (t - 0.45) / 0.55) };
  });
  return <ALine stroke={i % 3 ? color.dolgu : color.acik} strokeWidth={width} strokeLinecap="round" animatedProps={props} />;
}

type Props = { cx: number; cy: number; r: number; /** Halka kapanınca büyüğü */ big?: boolean; delay?: number };
/** Gün işaretlenince halkadan sıçrayıp sönen ışıklar. Bir kez oynar; yeniden oynaması için key değişir. Hareketi azalt açıksa hiç çıkmaz */
export const Burst = memo(function Burst({ cx, cy, r, big, delay = 0 }: Props) {
  const still = useReducedMotion();
  const p = useSharedValue(0);
  const many = big ? 28 : 14;
  const reach = r * (big ? 0.95 : 0.5);
  const from = r * 1.2;
  const half = from + reach * 1.8 + 6;
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, TIME.burst));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (still) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: cx - half, top: cy - half, width: half * 2, height: half * 2 }}>
      <Svg aria-hidden width={half * 2} height={half * 2}>
        {Array.from({ length: many }, (_, i) => <Ray key={i} i={i} many={many} c={half} from={from} reach={reach} width={Math.max(2.4, Math.min(6, r * 0.055))} p={p} />)}
      </Svg>
    </View>
  );
});
