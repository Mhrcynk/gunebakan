import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { yearDot } from '@/lib/arcs';
import { color } from '@/theme';
import { Light } from './Light';

/** Bir haftanın ışığı: kaç halka kapandıysa o kadar parlak. */
type Week = { n: number };
type Props = { cx: number; cy: number; r: number; weeks: Week[]; /** Son yanan ışık büyük durur */ last?: boolean; glow?: boolean };
/** Yılın haftaları bir çember üstünde birer ışık. Kapanan hafta yanar, kapanmayan sönük kalır */
export function YearDots({ cx, cy, r, weeks, last, glow }: Props) {
  const q = Math.min(r * 0.085, ((2 * Math.PI * r) / weeks.length) * 0.36);
  const end = weeks.findLastIndex((w) => w.n > 0);
  return (
    <>
      {weeks.map((w, i) => {
        const [x, y] = yearDot(cx, cy, r, i, weeks.length);
        const lit = w.n > 0;
        if (glow && !lit) return null;
        return <Circle key={i} cx={x} cy={y} r={last && i === end ? q * 1.5 : lit ? q * (w.n > 1 ? 1.15 : 1) : q * 0.62} fill={lit ? (w.n > 1 ? color.own : color.dolgu) : color.template} />;
      })}
    </>
  );
}
/** Tek başına duran yıl çemberi: Nasıl çalışır, yeni yıl, biten zincir */
export const YearLights = ({ size, weeks, last, children }: { size: number; weeks: Week[]; last?: boolean; children?: React.ReactNode }) => {
  const at = { cx: size / 2, cy: size / 2, r: size * 0.43, weeks, last };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Light size={size} blur={Math.max(3, size * 0.04)}><YearDots {...at} glow /></Light>
      <Svg aria-hidden width={size} height={size} style={{ position: 'absolute' }}><YearDots {...at} /></Svg>
      {children}
    </View>
  );
};
/** total haftanın ilk n tanesi yanık: zincirin kendi yılı */
export const lights = (n: number, total: number): Week[] => Array.from({ length: total }, (_, i) => ({ n: i < n ? 1 : 0 }));
