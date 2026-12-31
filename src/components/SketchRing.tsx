import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, runOnJS, SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { arcsOf, dayStroke, hatchStrokes, Stroke, templatePath } from '@/lib/pencil';
import { drawingPlan } from '@/lib/drawing';
import { color, font } from '@/theme';
import { Burst } from './Burst';

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

type Timed = { stroke: Stroke; from: number; to: number };

function Drawn({ item, t, tint }: { item: Timed; t: SharedValue<number>; tint?: string }) {
  const { stroke, from, to } = item;
  const { length } = stroke;
  const props = useAnimatedProps(() => {
    const p = Math.min(1, Math.max(0, (t.value - from) / Math.max(0.001, to - from)));
    return { strokeDashoffset: length * (1 - p), strokeOpacity: p > 0 ? stroke.opacity : 0 };
  });
  return <APath d={stroke.d} fill="none" stroke={tint ?? color[stroke.color]} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[length, length + 20]} animatedProps={props} />;
}
/** Halka kapanınca turuncu parça koyulaşır, turuncu içeri geçer */
function Turn({ item, t }: { item: Timed; t: SharedValue<number> }) {
  const { stroke, to } = item;
  const props = useAnimatedProps(() => ({ strokeOpacity: Math.min(1, Math.max(0, (t.value - to - 0.35) / 0.7)) }));
  return <APath d={stroke.d} fill="none" stroke={color[stroke.color]} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" animatedProps={props} />;
}
const Still = ({ stroke }: { stroke: Stroke }) => (
  <Path d={stroke.d} fill="none" stroke={color[stroke.color]} strokeWidth={stroke.width} strokeOpacity={stroke.opacity} strokeLinecap="round" strokeLinejoin="round" />
);

export type Play = { key: number; index: number; closes: boolean };
type Props = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  r: number;
  n: number;
  goal: number;
  num?: number;
  /** Yarıda başlayan ilk haftada yediden az */
  days?: number;
  /** Son parça bugünün: turuncu */
  hot?: boolean;
  /** Haftanın ışınları olmadan: kapanışta çevresinde yılın ışınları durur */
  bare?: boolean;
  /** Çizilecek yeni gün. Boşsa halka çizilmiş hâliyle durur. */
  play: Play | null;
  /** Güneşin ufuktan yükseleceği mesafe */
  rise?: number;
  onDone?: () => void;
};

/** Canlı halka: geçen günler çizili durur, yeni gün kendi kendine çizilir */
export function SketchRing({ width, height, cx, cy, r, n, goal, num, days: length = 7, play, rise = 0, hot, bare, onDone }: Props) {
  const still = useReducedMotion();
  const active = play && !still && n > 0 ? play : null;
  const [doneKey, setDoneKey] = useState<number | null>(null);
  const running = !!active && doneKey !== active.key;
  const full = goal > 0 && n >= goal;
  const arcs = arcsOf(goal);
  const plan = drawingPlan(active?.index ?? 0, active?.closes ?? false, arcs);
  const t = useSharedValue(running ? 0 : plan.total);

  const { days, hatch } = useMemo(
    () => ({ days: Array.from({ length: n }, (_, i) => dayStroke(cx, cy, r, i, 0, 5, arcs, length)).map((d, i) => (hot && n < goal && i === n - 1 ? { ...d, color: 'sun' as const, opacity: 1 } : d)), hatch: hatchStrokes(cx, cy, r, 5) }),
    [cx, cy, r, n, arcs, length, hot, goal],
  );
  const timed = useMemo<Timed[]>(() => {
    if (!active) return [];
    const out: Timed[] = [{ stroke: days[Math.min(active.index, n - 1)], from: 0, to: plan.arc }];
    if (active.closes) {
      const sum = hatch.reduce((a, h) => a + h.length, 0);
      let at = plan.hatchFrom;
      hatch.forEach((stroke) => {
        const to = at + (plan.hatch * stroke.length) / sum;
        out.push({ stroke, from: at, to });
        at = to;
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.key, days, hatch, n]);

  useEffect(() => {
    if (!active) return;
    const key = active.key;
    const finish = () => {
      setDoneKey(key);
      onDone?.();
    };
    t.value = 0;
    t.value = withTiming(plan.total, { duration: plan.total * 1000, easing: Easing.linear }, (ok) => {
      if (ok) runOnJS(finish)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.key]);

  const closes = !!active?.closes;
  const { arc, end, total } = plan;
  const disk = useAnimatedProps(() => {
    if (!closes) return { cy, opacity: 1 };
    const p = Math.min(1, Math.max(0, (t.value - arc) / 0.9));
    return { cy: cy + (1 - (1 - (1 - p) ** 3)) * rise, opacity: rise ? 1 : p };
  });
  const pop = useAnimatedStyle(() => {
    const u = Math.min(1, Math.max(0, (t.value - end) / Math.max(0.001, total - end)));
    return { transform: [{ scale: closes ? 1 + 0.14 * Math.sin(u * Math.PI * 2) * (1 - u) : 1 }] };
  });

  const live = running ? timed.map((x) => x.stroke) : [];
  const size = r * 0.84;
  return (
    <View style={{ width, height }}>
      {full && (
        <View style={{ position: 'absolute' }} pointerEvents="none">
          <Svg width={width} height={height}>
            <ACircle cx={cx} r={r} fill={color.tint} animatedProps={disk} />
          </Svg>
        </View>
      )}
      {active && <Burst key={active.key} cx={cx} cy={cy} r={r} big={active.closes} delay={arc * 1000} />}
      <Animated.View style={[{ position: 'absolute', width, height, transformOrigin: [cx, cy, 0] }, pop]}>
        <Svg width={width} height={height}>
          {goal === 0 && <Circle cx={cx} cy={cy} r={r} fill={color.sand} />}
          <Path d={goal === 0 ? '' : templatePath(cx, cy, r, n, 0, arcs, !bare, length)} fill="none" stroke={color.template} strokeWidth={r > 60 ? 3.4 : 2.4} strokeLinecap="round" />
          {full && !(running && closes) && hatch.map((h, i) => <Still key={`h${i}`} stroke={h} />)}
          {running && closes && timed.filter((x) => hatch.includes(x.stroke)).map((x, i) => <Drawn key={`a${i}`} item={x} t={t} />)}
          {days.filter((d) => !live.includes(d)).map((d, i) => (
            <Still key={`d${i}`} stroke={d} />
          ))}
          {running && timed.filter((x) => !hatch.includes(x.stroke)).map((x, i) => <Drawn key={`l${i}`} item={x} t={t} tint={hot && closes ? color.sun : undefined} />)}
          {running && closes && hot && <Turn item={timed[0]} t={t} />}
          {num !== undefined && (
            <SvgText x={cx} y={cy + size * 0.353} textAnchor="middle" fontFamily={font.heavy} fontSize={size} fill={full ? color.on : color.ink}>
              {num}
            </SvgText>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}
