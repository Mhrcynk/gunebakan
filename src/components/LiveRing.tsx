import { ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, runOnJS, SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { arcsOf, dayStroke, penWidth, ringArt, type Stroke } from '@/lib/arcs';
import { drawingPlan } from '@/lib/drawing';
import { color } from '@/theme';
import { Burst } from './Burst';
import { Light } from './Light';

const APath = Animated.createAnimatedComponent(Path);
function Drawn({ stroke, to, t }: { stroke: Stroke; to: number; t: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    const p = Math.min(1, t.value / to);
    return { strokeDashoffset: stroke.length * (1 - p), strokeOpacity: p > 0 ? 1 : 0 };
  });
  return <APath d={stroke.d} fill="none" stroke={color.dolgu} strokeWidth={stroke.width} strokeLinecap="round" strokeDasharray={[stroke.length, stroke.length + 20]} animatedProps={props} />;
}

export type Play = { key: number; index: number; closes: boolean };
type Props = { /** Halkanın dış çapı */ size: number; n: number; goal: number; next?: boolean; /** Çizilecek yeni gün. Boşsa halka çizilmiş hâliyle durur */ play: Play | null; /** Kapanınca ortadaki ışığın üstünde duranlar */ children?: ReactNode; /** Işığın ve kıvılcımların taşacağı pay */ room?: number; id: string; onDone?: () => void };

/** Canlı halka: geçen günler yanık durur, yeni gün kendi kendine yanar. Halka kapanınca ışık ortaya dolar */
export function LiveRing({ size, n, goal, next, play, children, room = size * 0.5, id, onDone }: Props) {
  const still = useReducedMotion();
  const active = play && !still && n > 0 ? play : null;
  const arcs = arcsOf(goal);
  const plan = drawingPlan(active?.index ?? 0, active?.closes ?? false, arcs);
  const t = useSharedValue(active ? 0 : plan.total);
  const [done, setDone] = useState(!active);
  useEffect(() => {
    if (!active) return;
    const finish = () => (setDone(true), onDone?.());
    t.value = 0;
    t.value = withTiming(plan.total, { duration: plan.total * 1000, easing: Easing.linear }, (ok) => {
      if (ok) runOnJS(finish)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.key]);
  const full = goal > 0 && n >= goal;
  const closes = !!active?.closes;
  const r = size / 2 / 1.1;
  const pen = penWidth(r);
  const c = size / 2;
  const now = active && !done;
  const art = ringArt(c, c, r, now ? n - 1 : n, goal, !!next || !!now, true, 0, pen);
  const { arc, fillFrom, fill, end, total } = plan;
  const disk = useAnimatedStyle(() => {
    const p = closes ? Math.min(1, Math.max(0, (t.value - fillFrom) / fill)) : 1;
    const e = 1 - (1 - p) ** 3;
    return { opacity: p === 0 ? 0 : 1, transform: [{ scale: 0.3 + 0.7 * e }] };
  });
  const glow = useAnimatedStyle(() => ({ opacity: closes ? 0.45 + 0.55 * Math.min(1, Math.max(0, (t.value - fillFrom) / fill)) : 1 }));
  const pop = useAnimatedStyle(() => {
    const u = Math.min(1, Math.max(0, (t.value - end) / Math.max(0.001, total - end)));
    return { transform: [{ scale: closes ? 1 + 0.05 * Math.sin(u * Math.PI) : 1 }] };
  });
  const inner = Math.round((r - pen) * 1.55);
  const line = { fill: 'none', strokeWidth: pen, strokeLinecap: 'round' as const };
  return (
    <View style={{ width: size, height: size, margin: room - size * 0.5 > 0 ? room - size * 0.5 : 0 }}>
      {active && <Burst key={active.key} cx={c} cy={c} r={r} big={active.closes} delay={arc * 1000} />}
      <Animated.View style={[{ width: size, height: size }, pop]}>
        <Animated.View style={[{ position: 'absolute' }, glow]}><Light size={size} blur={size * 0.07} strength={0.65}><Path d={art.lit} stroke={color.dolgu} {...line} /></Light></Animated.View>
        <Svg aria-hidden width={size} height={size} style={{ position: 'absolute' }}>
          {goal === 0 && <Circle cx={c} cy={c} r={r} fill={color.template} fillOpacity={0.6} />}
          {art.rest !== '' && <Path d={art.rest} stroke={color.template} {...line} />}
          {art.next !== '' && <Path d={art.next} stroke={color.kor} {...line} />}
          {art.lit !== '' && <Path d={art.lit} stroke={color.dolgu} {...line} />}
          {now && n <= arcs && <Drawn stroke={dayStroke(c, c, r, n - 1, arcs, 1, 0, pen)} to={arc} t={t} />}
        </Svg>
        {full && (
          <Animated.View style={[{ position: 'absolute', left: c - inner / 2, top: c - inner / 2, width: inner, height: inner, alignItems: 'center', justifyContent: 'center' }, disk]}>
            <Light size={inner} blur={size * 0.09} strength={0.8}><Circle cx={inner / 2} cy={inner / 2} r={inner / 2} fill={color.dolgu} /></Light>
            <Svg aria-hidden width={inner} height={inner} style={{ position: 'absolute' }}>
              <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color.acik} /><Stop offset="1" stopColor={color.dolgu} /></LinearGradient></Defs>
              <Circle cx={inner / 2} cy={inner / 2} r={inner / 2} fill={`url(#${id})`} />
            </Svg>
            {children}
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}
