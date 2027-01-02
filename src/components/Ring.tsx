import { memo, useEffect, useState } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { arcsOf, dayStroke, ringArt, Stroke } from '@/lib/pencil';
import { color, font } from '@/theme';

const APath = Animated.createAnimatedComponent(Path);
/** Yeni eklenen gün kendi kendine karalanır */
export function Fresh({ stroke, tint, delay = 0, duration }: { stroke: Stroke; tint?: string; delay?: number; duration: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }));
  }, [p, delay, duration]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: stroke.length * (1 - p.value), strokeOpacity: p.value > 0 ? stroke.opacity : 0 }));
  return <APath d={stroke.d} fill="none" stroke={tint ?? color[stroke.color]} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[stroke.length, stroke.length + 20]} animatedProps={props} />;
}

type ShapeProps = { /** Kapanan halkanın çizgisi, gece göğünde açık renk */ pen?: string; cx: number; cy: number; r: number; n: number; /** 0: hafta dinleniyor */ goal: number; /** Yalnızca takvimde yazar; başka yerde parça sayısıyla karışıyor */ num?: number; dir?: number; seed: number; dim?: boolean; halo?: boolean; templateWidth?: number; /** Işınlar olmadan */ bare?: boolean; /** Yarıda başlayan ilk haftada yediden az */ days?: number; /** Sıradaki parça turuncu durur, yapılınca koyulaşır (nextIn) */ next?: boolean };

/** Bir haftanın halkası: hedef kadar parça, haftanın kalan günleri ışın, ortada pazartesinin tarihi */
export const RingShape = memo(function RingShape({ cx, cy, r, n, goal, num, dir = 0, seed, dim, halo, templateWidth, bare, days = 7, next, pen = color.ink }: ShapeProps) {
  const still = useReducedMotion();
  // Gün sayısı ekrandayken arttıysa son gün çizilerek gelir
  const [seen, setSeen] = useState({ n, next });
  const [fresh, setFresh] = useState<'' | 'plain' | 'next'>('');
  if (n !== seen.n || next !== seen.next) {
    setSeen({ n, next });
    if (n !== seen.n) setFresh(n !== seen.n + 1 || still ? '' : seen.next ? 'next' : 'plain');
  }
  // Bütün hafta izin ya da tatil: ne boş ne kapanmış, yumuşak bir leke durur
  if (goal === 0) {
    const big = r * (r < 20 ? 0.95 : 0.8);
    return (
      <G>
        {halo && <Circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill={color.tint} />}
        <Circle cx={cx} cy={cy} r={r} fill={color.sand} stroke={halo ? color.white : 'none'} strokeWidth={halo ? 2 : 0} />
        {num !== undefined && <SvgText x={cx} y={cy + big * 0.353} textAnchor="middle" fontFamily={font.heavy} fontSize={big} fill={color.mute}>{num}</SvgText>}
      </G>
    );
  }
  const live = !!fresh && n > 0;
  const under = num !== undefined;
  const art = ringArt(cx, cy, r, n, goal, dir, seed, days);
  const before = live ? ringArt(cx, cy, r, n - 1, goal, dir, seed, days) : art;
  const closes = live && n === goal;
  const piece = (i: number) => dayStroke(cx, cy, r, i, dir, seed, arcsOf(goal), days);
  const orange = (i: number) => ({ ...piece(i), color: 'sun' as const, opacity: 1 });
  // Sıradaki parçanın yerinde basılı çizgi durmaz
  const ahead = next && n < goal ? orange(n) : null;
  const empty = ahead ? ringArt(cx, cy, r, n + 1, goal, dir, seed, days) : art;
  const track = bare ? empty.track : empty.template;
  // Yeni parça, sırası gelmişken duran turuncunun üstüne çizilir
  const was = live && fresh === 'next' && n <= goal ? orange(n - 1) : null;
  const size = r * (r < 16 ? 0.92 : 0.84);
  return (
    <G>
      {halo && <Circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill={color.tint} />}
      <Circle cx={cx} cy={cy} r={r} fill={n >= goal ? color.dolgu : num === undefined ? color.kutu : color.white} />
      {art.hatch.map((s) => (under ? { ...s, color: s.color === 'sun' ? ('hatch' as const) : ('hatchDeep' as const) } : s)).map((h, i) =>
        closes ? (
          <Fresh key={`f${n}-${i}`} stroke={h} delay={i ? 1500 : 650} duration={i ? 600 : 850} />
        ) : (
          <Path key={i} d={h.d} fill="none" stroke={color[h.color]} strokeWidth={h.width} strokeOpacity={h.opacity} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
      {track !== '' && <Path d={track} fill="none" stroke={dim ? color.faint : color.template} strokeWidth={templateWidth ?? (r < 16 ? 1.6 : 2.6)} strokeLinecap="round" />}
      {before.ink !== '' && <Path d={before.ink} fill="none" stroke={pen} strokeOpacity={r < 34 ? 0.92 : 1} strokeWidth={art.pen} strokeLinecap="round" strokeLinejoin="round" />}
      {was && <Path d={was.d} fill="none" stroke={color.sun} strokeWidth={was.width} strokeLinecap="round" strokeLinejoin="round" />}
      {live && <Fresh key={`d${n}`} stroke={piece(n - 1)} duration={650} />}
      {ahead && (live ? <Fresh key={`a${n}`} stroke={ahead} delay={450} duration={450} /> : <Path d={ahead.d} fill="none" stroke={color.sun} strokeWidth={ahead.width} strokeLinecap="round" strokeLinejoin="round" />)}
      {num !== undefined && (
        <SvgText x={cx} y={cy + size * 0.353} textAnchor="middle" fontFamily={font.heavy} fontSize={size} fill={n >= goal ? color.on : dim ? color.mute : color.ink}>
          {num}
        </SvgText>
      )}
    </G>
  );
});

/** Tek başına duran halka */
export function Ring({ size, n, goal, num, seed = 5, bare, days, next }: { size: number; n: number; goal: number; num?: number; seed?: number; bare?: boolean; days?: number; next?: boolean }) {
  // Büyük halka kendi ölçüsünde çizilir ki logodaki gibi kalın olsun
  const box = size < 100 ? 80 : size;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
      <RingShape cx={box / 2} cy={box * 0.5625} r={box * 0.3375} n={n} goal={goal} num={num} seed={seed} bare={bare} days={days} next={next} />
    </Svg>
  );
}
