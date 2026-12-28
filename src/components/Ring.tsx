import { memo, useEffect, useState } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { arcsOf, dayStroke, ringArt, Stroke } from '@/lib/pencil';
import { color, font } from '@/theme';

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

type ShapeProps = { cx: number; cy: number; r: number; n: number; goal: number; /** Yalnızca takvimde yazar; başka yerde parça sayısıyla karışıyor */ num?: number; dir?: number; seed: number; dim?: boolean; halo?: boolean; templateWidth?: number; /** Işınlar olmadan */ bare?: boolean; /** Yarıda başlayan ilk haftada yediden az */ days?: number };

/** Bir haftanın halkası: hedef kadar parça, haftanın kalan günleri ışın, ortada pazartesinin tarihi */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, num, dir = 0, seed, dim, halo, templateWidth, bare, days = 7 }: ShapeProps) {
  const still = useReducedMotion();
  // Gün sayısı ekrandayken arttıysa son gün çizilerek gelir
  const [seen, setSeen] = useState(n);
  const [fresh, setFresh] = useState(false);
  if (n !== seen) {
    setSeen(n);
    setFresh(n === seen + 1 && !still);
  }
  const live = fresh && n > 0;
  const art = ringArt(cx, cy, r, n, goal, dir, seed, days);
  const before = live ? ringArt(cx, cy, r, n - 1, goal, dir, seed, days) : art;
  const closes = live && n === goal;
  const track = bare ? art.track : art.template;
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
      {track !== '' && <Path d={track} fill="none" stroke={dim ? color.faint : color.template} strokeWidth={templateWidth ?? (r < 16 ? 1.6 : 2.6)} strokeLinecap="round" />}
      {before.ink !== '' && <Path d={before.ink} fill="none" stroke={color.ink} strokeOpacity={0.92} strokeWidth={art.pen} strokeLinecap="round" strokeLinejoin="round" />}
      {live && <Fresh key={`d${n}`} stroke={dayStroke(cx, cy, r, n - 1, dir, seed, arcsOf(goal), days)} duration={650} />}
      {num !== undefined && (
        <SvgText x={cx - r * 0.03} y={cy + size * 0.34} textAnchor="middle" fontFamily={font.number} fontSize={size} fill={dim ? color.mute : color.ink}>
          {num}
        </SvgText>
      )}
    </G>
  );
});

/** Tek başına duran halka */
export function Ring({ size, n, goal, num, seed = 5, bare, days }: { size: number; n: number; goal: number; num?: number; seed?: number; bare?: boolean; days?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <RingShape cx={40} cy={45} r={27} n={n} goal={goal} num={num} seed={seed} bare={bare} days={days} />
    </Svg>
  );
}
