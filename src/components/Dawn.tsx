import { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { useStage } from '@/lib/stage';
import { color } from '@/theme';
import { EDGE } from './Head';
import { RingShape } from './Ring';

const H = 172;
const GROUND = 128;
/** Ufuk çizgisi, Bugün'ün göğüyle aynı el (Sky.tsx) */
const wave = (w: number) => `M0 8C${w * 0.13} 2 ${w * 0.23} 13 ${w * 0.38} 8S${w * 0.64} 1 ${w * 0.77} 7S${w * 0.92} 12 ${w} 6`;

/** Boş ekranların resmi: ufkun ardında bekleyen güneş. children verilirse güneşin yerinde durur (arkadaşın boş yeri gibi) */
export function Dawn({ children }: { children?: ReactNode }) {
  const { width } = useStage();
  const w = Math.min(width, 560) - EDGE * 2;
  const cx = w / 2;
  const cy = GROUND + 6;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: w, height: H, borderRadius: 30, overflow: 'hidden', backgroundColor: color.gokSabah }}>
      <Svg width={w} height={H} style={{ position: 'absolute' }}>
        {!children && <RingShape bare cx={cx} cy={cy} r={50} n={4} goal={4} seed={5} />}
        {!children && [-70, -46, -23, 0, 23, 46, 70].map((a, i) => {
          const t = ((a - 90) * Math.PI) / 180;
          const to = i % 2 ? 84 : 92;
          return <Line key={a} x1={cx + Math.cos(t) * 70} y1={cy + Math.sin(t) * 70} x2={cx + Math.cos(t) * to} y2={cy + Math.sin(t) * to} stroke={color.ink} strokeWidth={5.5} strokeLinecap="round" />;
        })}
      </Svg>
      <Svg width={w} height={H - GROUND + 4} style={{ position: 'absolute', top: GROUND - 4 }}>
        <Path d={`${wave(w)}V${H}H0Z`} fill={color.kutu} />
        <Path d={wave(w)} fill="none" stroke={color.ink} strokeWidth={4} strokeLinecap="round" />
      </Svg>
      {!!children && <View style={{ position: 'absolute', left: 0, right: 0, top: 10, alignItems: 'center' }}>{children}</View>}
    </View>
  );
}
