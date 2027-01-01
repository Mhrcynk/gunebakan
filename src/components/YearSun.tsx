import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { yearRay } from '@/lib/pencil';
import { color } from '@/theme';
import { RingShape } from './Ring';

const ALine = Animated.createAnimatedComponent(Line);
type Props = { cx: number; cy: number; r: number; n: number; total: number; /** Son ışın bu kadar sonra çizilir (ms). Boşsa hepsi durur. */ delay?: number };

function Rays({ cx, cy, r, n, total, delay }: Props) {
  const still = useReducedMotion();
  const p = useSharedValue(delay === undefined || still ? 1 : 0);
  useEffect(() => {
    if (p.value < 1) p.value = withDelay(delay ?? 0, withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const fresh = yearRay(cx, cy, r, n - 1, total, true);
  const { x1, y1, x2, y2 } = fresh;
  const grow = useAnimatedProps(() => ({ x2: x1 + (x2 - x1) * p.value, y2: y1 + (y2 - y1) * p.value, strokeOpacity: p.value > 0 ? 1 : 0 }));
  return (
    <>
      {Array.from({ length: total }, (_, i) => {
        // Yeni ışın çizilene kadar yeri soluk durur
        const won = i < n - 1 || (delay === undefined && i < n);
        const { length: _l, width, ...at } = yearRay(cx, cy, r, i, total, won);
        return <Line key={i} {...at} stroke={won ? color.ink : color.faint} strokeWidth={width} strokeLinecap="round" />;
      })}
      {delay !== undefined && n > 0 && <ALine x1={x1} y1={y1} stroke={color.sun} strokeWidth={fresh.width * 1.15} strokeLinecap="round" animatedProps={grow} />}
    </>
  );
}

/** Kapanış ekranında haftanın halkasını saran ışınlar */
export const YearRays = ({ width, height, ...rest }: Props & { width: number; height: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute' }}>
    <Svg width={width} height={height}><Rays {...rest} /></Svg>
  </View>
);

/** Yılın güneşi, küçük ve durağan */
export const YearSun = ({ size, n, total }: { size: number; n: number; total: number }) => (
  <Svg width={size} height={size}>
    <Rays cx={size / 2} cy={size / 2} r={size * 0.265} n={n} total={total} />
    <RingShape bare cx={size / 2} cy={size / 2} r={size * 0.265} n={n ? 4 : 0} goal={4} seed={3} />
  </Svg>
);

/** Işın hiç kısalmaz: sonradan zincir eklenince eskiler küçülmesin diye boy yılın en iyi haftasına göre değil, kapanan halka sayısına göredir */
export const rayLength = (n: number) => (n > 0 ? 1 - 0.5 ** n : 0);
type WholeProps = { cx: number; cy: number; size: number; weeks: { week: number; n: number }[]; /** Bu haftanın ışını turuncudur. Kâğıtta verilmez */ now?: number };
/** Bütün zincirlerin tek güneşi: her ışın bir hafta, o hafta kapanan halka kadar uzun. Ben, yeni yıl ve yıl sayfası */
export function WholeRays({ cx, cy, size, weeks, now }: WholeProps) {
  const r = size * 0.2;
  const from = r * 1.32;
  return (
    <>
      {weeks.map(({ week, n }, i) => {
        const a = (i / weeks.length) * Math.PI * 2 - Math.PI / 2;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const to = from + (n ? r * (0.2 + rayLength(n)) : r * 0.1);
        return <Line key={week} x1={cx + x * from} y1={cy + y * from} x2={cx + x * to} y2={cy + y * to} stroke={week === now ? color.sun : !n ? color.faint : color.ink} strokeWidth={size * (n || week === now ? 0.016 : 0.01)} strokeLinecap="round" />;
      })}
      <RingShape bare cx={cx} cy={cy} r={r} n={weeks.some((w) => w.n) ? 4 : 0} goal={4} seed={3} />
    </>
  );
}
export const WholeSun = ({ size, ...rest }: Omit<WholeProps, 'cx' | 'cy'>) => (
  <Svg width={size} height={size}><WholeRays cx={size / 2} cy={size / 2} size={size} {...rest} /></Svg>
);
