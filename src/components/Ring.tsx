import { memo, useEffect, useState } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { arcsOf, dayStroke, ringArt, Stroke, templatePath, vowDots } from '@/lib/pencil';
import { color, font } from '@/theme';

const APath = Animated.createAnimatedComponent(Path);
/** Yeni eklenen gün kendi kendine karalanır */
function Fresh({ stroke, tint, delay = 0, duration }: { stroke: Stroke; tint?: string; delay?: number; duration: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }));
  }, [p, delay, duration]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: stroke.length * (1 - p.value), strokeOpacity: p.value > 0 ? stroke.opacity : 0 }));
  return <APath d={stroke.d} fill="none" stroke={tint ?? stroke.color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[stroke.length, stroke.length + 20]} animatedProps={props} />;
}

type ShapeProps = { cx: number; cy: number; r: number; n: number; goal: number; /** Yalnızca takvimde yazar; başka yerde parça sayısıyla karışıyor */ num?: number; dir?: number; seed: number; dim?: boolean; halo?: boolean; templateWidth?: number; /** Işınlar olmadan */ bare?: boolean; /** Yarıda başlayan ilk haftada yediden az */ days?: number; /** Son parça bugünün: turuncu */ hot?: boolean; /** Bugün için söz verildi: sıradaki parça noktalı */ vow?: boolean };

/** Bir haftanın halkası: hedef kadar parça, haftanın kalan günleri ışın, ortada pazartesinin tarihi */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, num, dir = 0, seed, dim, halo, templateWidth, bare, days = 7, hot, vow }: ShapeProps) {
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
  const dots = vow && n < goal ? vowDots(cx, cy, r, n, arcsOf(goal)) : null;
  const track = dots ? templatePath(cx, cy, r, n + 1, dir, arcsOf(goal), !bare, days) : bare ? art.track : art.template;
  // Halka kapanınca turuncu içeri geçer, bütün parçalar koyulaşır
  const last = hot && n > 0 && n < goal ? { ...dayStroke(cx, cy, r, n - 1, dir, seed, arcsOf(goal), days), color: color.sun, opacity: 1 } : null;
  const ink = last && !live ? ringArt(cx, cy, r, n - 1, goal, dir, seed, days).ink : before.ink;
  const size = r * (r < 16 ? 0.92 : 0.84);
  return (
    <G>
      {halo && <Circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill={color.tint} />}
      <Circle cx={cx} cy={cy} r={r} fill={n >= goal ? color.tint : color.white} />
      {art.hatch.map((h, i) =>
        closes ? (
          <Fresh key={`f${n}-${i}`} stroke={h} delay={i ? 1500 : 650} duration={i ? 600 : 850} />
        ) : (
          <Path key={i} d={h.d} fill="none" stroke={h.color} strokeWidth={h.width} strokeOpacity={h.opacity} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
      {track !== '' && <Path d={track} fill="none" stroke={dim ? color.faint : color.template} strokeWidth={templateWidth ?? (r < 16 ? 1.6 : 2.6)} strokeLinecap="round" />}
      {dots && <Path d={dots.d} fill="none" stroke={color.sun} strokeWidth={dots.width} strokeDasharray={dots.dash} strokeLinecap="round" />}
      {ink !== '' && <Path d={ink} fill="none" stroke={color.ink} strokeOpacity={r < 34 ? 0.92 : 1} strokeWidth={art.pen} strokeLinecap="round" strokeLinejoin="round" />}
      {last && !live && <Path d={last.d} fill="none" stroke={last.color} strokeWidth={last.width} strokeLinecap="round" strokeLinejoin="round" />}
      {live && <Fresh key={`d${n}`} stroke={last ?? dayStroke(cx, cy, r, n - 1, dir, seed, arcsOf(goal), days)} tint={hot && closes ? color.sun : undefined} duration={650} />}
      {closes && hot && <Fresh key={`k${n}`} stroke={dayStroke(cx, cy, r, n - 1, dir, seed, arcsOf(goal), days)} delay={900} duration={500} />}
      {num !== undefined && (
        <SvgText x={cx} y={cy + size * 0.353} textAnchor="middle" fontFamily={font.heavy} fontSize={size} fill={dim ? color.mute : color.ink}>
          {num}
        </SvgText>
      )}
    </G>
  );
});

/** Tek başına duran halka */
export function Ring({ size, n, goal, num, seed = 5, bare, days, hot }: { size: number; n: number; goal: number; num?: number; seed?: number; bare?: boolean; days?: number; hot?: boolean }) {
  // Büyük halka kendi ölçüsünde çizilir ki logodaki gibi kalın olsun
  const box = size < 100 ? 80 : size;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
      <RingShape cx={box / 2} cy={box * 0.5625} r={box * 0.3375} n={n} goal={goal} num={num} seed={seed} bare={bare} days={days} hot={hot} />
    </Svg>
  );
}
