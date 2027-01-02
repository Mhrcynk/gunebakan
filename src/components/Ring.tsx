import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { EASE } from '../lib/motion';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { arcsOf, dayStroke, penWidth, ringArt, type Stroke } from '@/lib/arcs';
import { color } from '@/theme';
import { Light } from './Light';

const APath = Animated.createAnimatedComponent(Path);
/** Yeni gün: parça kendi kendine yanar */
export function Fresh({ stroke, tint = color.dolgu, delay = 0, duration }: { stroke: Stroke; tint?: string; delay?: number; duration: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: EASE }));
  }, [p, delay, duration]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: stroke.length * (1 - p.value), strokeOpacity: p.value > 0 ? 1 : 0 }));
  return <APath d={stroke.d} fill="none" stroke={tint} strokeWidth={stroke.width} strokeLinecap="round" strokeDasharray={[stroke.length, stroke.length + 20]} animatedProps={props} />;
}

type ShapeProps = { cx: number; cy: number; r: number; n: number; /** 0: hafta dinleniyor */ goal: number; /** Hedeften fazla günlerin ışınları olmadan */ bare?: boolean; /** Işınların baktığı yön */ dir?: number; /** Sıradaki parça kordur, yapılınca yanar (nextIn) */ next?: boolean; pen?: number; /** Yapılmış ama kapanmamış hafta: parçaları yanmaz, kor kalır */ past?: boolean };
/** Bir haftanın halkası: hedef kadar parça. Yapılan yanar, sıradaki kor, kalan boş durur */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, bare, dir = 0, next = false, pen = penWidth(r), past }: ShapeProps) {
  const still = useReducedMotion();
  // Gün sayısı ekrandayken arttıysa son gün yanarak gelir
  const [seen, setSeen] = useState(n);
  const [fresh, setFresh] = useState(false);
  if (n !== seen) {
    setSeen(n);
    setFresh(n === seen + 1 && !still);
  }
  // Bütün hafta izin ya da tatil: ne boş ne kapanmış, yumuşak bir leke durur
  if (goal === 0) return <Circle cx={cx} cy={cy} r={r + pen / 2} fill={color.template} fillOpacity={0.6} />;
  const art = ringArt(cx, cy, r, n, goal, next, bare, dir, pen);
  const live = fresh && n > 0 && (!bare || n <= goal);
  const before = live ? ringArt(cx, cy, r, n - 1, goal, true, bare, dir, pen) : art;
  const line = { fill: 'none', strokeWidth: pen, strokeLinecap: 'round' as const };
  return (
    <G>
      {art.rest !== '' && <Path d={art.rest} stroke={color.template} {...line} />}
      {live && before.next !== '' && <Path d={before.next} stroke={color.kor} {...line} />}
      {art.next !== '' && <Path d={art.next} stroke={color.kor} {...line} />}
      {before.lit !== '' && <Path d={before.lit} stroke={past ? color.kor : color.dolgu} {...line} />}
      {live && <Fresh key={n} stroke={dayStroke(cx, cy, r, n - 1, arcsOf(goal), Math.max(1, n - arcsOf(goal)), dir, pen)} duration={520} />}
    </G>
  );
});

type Props = { size: number; n: number; goal: number; next?: boolean; /** Fazla günlerin ışınlarıyla. Yoksa halka bütün alanı kaplar */ rays?: boolean; /** Çevresine vuran ışık */ light?: boolean; past?: boolean; pen?: number };
/** Tek başına duran halka */
export function Ring({ size, n, goal, next, rays, light = true, past, pen }: Props) {
  // Çizgi kenara değmesin: kalınlığın yarısı içeride kalır
  const r = rays ? size * 0.34 : (size / 2) / (1 + Math.min(0.1, (penWidth(size / 2) / size)));
  const c = size / 2;
  const width = pen ?? penWidth(r);
  const lit = goal > 0 && !past ? ringArt(c, c, r, n, goal, false, !rays, 0, width).lit : '';
  return (
    <View style={{ width: size, height: size }}>
      {light && lit !== '' && <Light size={size} blur={Math.max(4, size * 0.09)}><Path d={lit} fill="none" stroke={color.dolgu} strokeWidth={width} strokeLinecap="round" /></Light>}
      <Svg aria-hidden width={size} height={size}>
        <RingShape bare={!rays} cx={c} cy={c} r={r} n={n} goal={goal} next={next} pen={width} past={past} />
      </Svg>
    </View>
  );
}
