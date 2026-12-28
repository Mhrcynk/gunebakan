import { memo } from 'react';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { ringArt } from '@/lib/pencil';
import { color, font } from '@/theme';

type ShapeProps = { cx: number; cy: number; r: number; n: number; goal: number; num: number; dir?: number; seed: number; dim?: boolean; halo?: boolean; templateWidth?: number };

/** Bir haftanın halkası: dört yay, üç ışın, ortada pazartesinin tarihi */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, num, dir = 0, seed, dim, halo, templateWidth }: ShapeProps) {
  const art = ringArt(cx, cy, r, n, goal, dir, seed);
  const size = r * (r < 16 ? 1.2 : 1.1);
  return (
    <G>
      {halo && <Circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill="#F6D9B5" />}
      <Circle cx={cx} cy={cy} r={r} fill={n >= goal ? color.tint : color.white} />
      {art.hatch.map((h, i) => (
        <Path key={i} d={h.d} fill="none" stroke={h.color} strokeWidth={h.width} strokeOpacity={h.opacity} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {art.template !== '' && <Path d={art.template} fill="none" stroke={color.template} strokeWidth={templateWidth ?? (r < 16 ? 1.5 : 2.4)} strokeLinecap="round" />}
      {art.ink !== '' && <Path d={art.ink} fill="none" stroke={color.ink} strokeOpacity={0.92} strokeWidth={art.pen} strokeLinecap="round" strokeLinejoin="round" />}
      <SvgText x={cx - r * 0.03} y={cy + size * 0.34} textAnchor="middle" fontFamily={font.number} fontSize={size} fill={dim ? color.mute : color.ink}>
        {num}
      </SvgText>
    </G>
  );
});

/** Tek başına duran halka */
export function Ring({ size, n, goal, num, seed = 5 }: { size: number; n: number; goal: number; num: number; seed?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <RingShape cx={40} cy={46} r={26} n={n} goal={goal} num={num} seed={seed} />
    </Svg>
  );
}
