import { memo, useEffect, useState } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { arcsOf, dayStroke, dotSize, ringArt, Stroke } from '@/lib/pencil';
import { color, font } from '@/theme';
import { ChainMark } from './ChainMark';

const APath = Animated.createAnimatedComponent(Path);
/** Yeni eklenen gün kendi kendine karalanır */
function Fresh({ stroke, delay = 0, duration }: { stroke: Stroke; delay?: number; duration: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }));
  }, [p, delay, duration]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: stroke.length * (1 - p.value), strokeOpacity: p.value > 0 ? stroke.opacity : 0 }));
  return <APath d={stroke.d} fill="none" stroke={stroke.color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[stroke.length, stroke.length + 20]} animatedProps={props} />;
}

type ShapeProps = { cx: number; cy: number; r: number; n: number; goal: number; /** Yalnızca takvimde yazar; başka yerde zincir işareti durur, çünkü sayı parça sayısıyla karışıyor */ num?: number; dir?: number; seed: number; dim?: boolean; halo?: boolean; templateWidth?: number; /** Halkanın üstündeki noktalar: hepsi, yalnızca yapılanlar ya da hiç */ dots?: 'all' | 'done' | 'none' };

/** Bir haftanın halkası: hedef kadar parça, haftanın kalan günleri üstünde nokta, ortada pazartesinin tarihi */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, num, dir = 0, seed, dim, halo, templateWidth, dots = 'all' }: ShapeProps) {
  const still = useReducedMotion();
  // Gün sayısı ekrandayken arttıysa son gün çizilerek gelir
  const [seen, setSeen] = useState(n);
  const [fresh, setFresh] = useState(false);
  if (n !== seen) {
    setSeen(n);
    setFresh(n === seen + 1 && !still);
  }
  const live = fresh && n > 0;
  const art = ringArt(cx, cy, r, n, goal, dir, seed);
  const before = live ? ringArt(cx, cy, r, n - 1, goal, dir, seed) : art;
  const closes = live && n === goal;
  const size = r * (r < 16 ? 1.2 : 1.1);
  return (
    <G>
      {halo && <Circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill="#F6D9B5" />}
      <Circle cx={cx} cy={cy} r={r} fill={n >= goal ? color.tint : color.white} />
      {art.hatch.map((h, i) =>
        closes ? (
          <Fresh key={`f${n}-${i}`} stroke={h} delay={i ? 1500 : 650} duration={i ? 600 : 850} />
        ) : (
          <Path key={i} d={h.d} fill="none" stroke={h.color} strokeWidth={h.width} strokeOpacity={h.opacity} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
      {art.track !== '' && <Path d={art.track} fill="none" stroke={dim ? color.faint : color.template} strokeWidth={templateWidth ?? (r < 16 ? 1.6 : 2.6)} strokeLinecap="round" />}
      {before.ink !== '' && <Path d={before.ink} fill="none" stroke={color.ink} strokeOpacity={0.92} strokeWidth={art.pen} strokeLinecap="round" strokeLinejoin="round" />}
      {dots === 'all' && art.slots.map(([x, y], i) => <Circle key={`s${i}`} cx={x} cy={y} r={dotSize(r) * 0.72} fill={dim ? color.faint : color.template} />)}
      {dots !== 'none' && before.dots.map((d, i) => <Path key={`e${i}`} d={d.d} fill="none" stroke={d.color} strokeWidth={d.width} strokeLinecap="round" strokeLinejoin="round" />)}
      {live && <Fresh key={`d${n}`} stroke={dayStroke(cx, cy, r, n - 1, dir, seed, arcsOf(goal))} duration={650} />}
      {num === undefined ? (
        <ChainMark cx={cx} cy={cy} r={r} tint={n >= goal ? color.ink : color.template} />
      ) : (
        <SvgText x={cx - r * 0.03} y={cy + size * 0.34} textAnchor="middle" fontFamily={font.number} fontSize={size} fill={dim ? color.mute : color.ink}>
          {num}
        </SvgText>
      )}
    </G>
  );
});

/** Tek başına duran halka */
export function Ring({ size, n, goal, num, seed = 5, dots }: { size: number; n: number; goal: number; num?: number; seed?: number; dots?: ShapeProps['dots'] }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <RingShape cx={40} cy={44} r={28} n={n} goal={goal} num={num} seed={seed} dots={dots} />
    </Svg>
  );
}
