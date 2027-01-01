import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { useLook } from '@/lib/look';
import { type Hour, pairsOf } from '@/lib/sky';
import { color } from '@/theme';
import { RingShape } from './Ring';
import { iki } from '../../ortak/dil';
import { ACIK, KOYU } from '../../ortak/renk';

const ALine = Animated.createAnimatedComponent(Line);
/** Zeminin altında kalan pay ve aşağı çekince üstte görünen gök */
const UNDER = 30;
const ABOVE = 700;
const STARS = [[0.1, 0.7], [0.25, 0.55], [0.38, 0.73], [0.92, 0.56], [0.45, 0.52], [0.86, 0.74], [0.18, 0.82]];
const TOP = { sabah: 'gokSabah', ogle: 'gokOgle', aksam: 'gokAksam', gece: 'gokGece' } as const;

/** Tepeden iki yana açılan ışınlar: her çift, güneş yükseldikçe sırayla uzar */
function Ray({ i, r, pen, p }: { i: number; r: number; pen: string; p: SharedValue<number> }) {
  const pair = Math.floor(i / 2);
  const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * (pair + 0.5) * (Math.PI / 8);
  const [x, y] = [Math.cos(a), Math.sin(a)];
  const c = r * 1.8;
  const from = r * 1.31;
  const to = r * (pair % 2 ? 1.5 : 1.63);
  const props = useAnimatedProps(() => {
    const t = Math.max(0, Math.min(1, p.value - pair));
    const end = from + (to - from) * t;
    return { x2: c + x * end, y2: c + y * end, strokeOpacity: t > 0 ? 1 : 0 };
  });
  return <ALine x1={c + x * from} y1={c + y * from} stroke={pen} strokeWidth={r * 0.12} strokeLinecap="round" animatedProps={props} />;
}

type Props = { width: number; /** Ufkun ekranın üstünden uzaklığı */ horizon: number; hour: Hour; /** Bugün bir şey isteyen zincirler ve yapılanı */ done: number; total: number; /** Bugün bir şey isteyen zincir yok, günü boş geçen var */ rest: boolean };
/** Bugün'ün göğü: rengi saate göre değişir, güneş bugünün işleri bittikçe ufuktan yükselir. Sayfayla birlikte kayar */
export function Sky({ width, horizon, hour, done, total, rest }: Props) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const part = total ? done / total : rest ? 1 : 0;
  // Yükseliş ekran öndeyken olur: halka kapanışından dönünce de görülür
  const [shown, setShown] = useState(part);
  if (focused && shown !== part) setShown(part);
  const up = useSharedValue(part);
  const rays = useSharedValue(pairsOf(part));
  useEffect(() => {
    const how = { duration: still ? 0 : 1100, easing: Easing.out(Easing.cubic) };
    up.value = withTiming(shown, how);
    rays.value = withTiming(pairsOf(shown), how);
  }, [shown, still, up, rays]);
  // Telefonun üst şeridi de göğün rengini alır, başka ekrana geçince zemine döner (ortak/gorunum.js)
  const { dark } = useLook();
  useEffect(() => {
    const m = Platform.OS === 'web' && focused ? document.querySelector<HTMLMetaElement>('meta[name=theme-color]') : null;
    if (!m) return;
    const paint = (k: keyof typeof ACIK) => ((m.dataset.zemin = k), (m.content = (dark ? KOYU : ACIK)[k]));
    paint(TOP[hour]);
    return () => void paint('white');
  }, [focused, dark, hour]);
  const r = width < 350 ? 36 : 42;
  const c = r * 1.8;
  const pen = hour === 'gece' ? color.gokIsik : color.ink;
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: 2 - up.value * r * 0.93 }] }));
  const w = (x: number) => (x / 390) * width;
  const wave = `M0 ${8}C${w(50)} 2 ${w(90)} 13 ${w(150)} 8S${w(250)} 1 ${w(300)} 7S${w(360)} 12 ${width} 6`;
  const label = !total ? (rest ? iki('Bugün yapılacak iş yok', 'Nothing to do today') : '') : done >= total ? iki('Güneş yükseldi, bugünün işleri tamam', 'The sun is up, today is done') : iki(`Bugünün ${total} işinden ${done} tanesi tamam`, `${done} of ${total} done today`);
  return (
    <View pointerEvents="none" accessible={!!label} accessibilityRole="image" accessibilityLabel={label || undefined} style={{ position: 'absolute', left: 0, right: 0, top: -ABOVE, height: ABOVE + horizon + UNDER, overflow: 'hidden', backgroundColor: color[TOP[hour]] }}>
      {hour === 'gece' && (
        <Svg width={width} height={horizon} style={{ position: 'absolute', left: 0, top: ABOVE }}>
          {STARS.map(([x, y]) => <Circle key={x} cx={x * width} cy={y * horizon} r={2.2} fill={color.gokIsik} />)}
        </Svg>
      )}
      <Animated.View style={[{ position: 'absolute', left: width * 0.7 - c, top: ABOVE + horizon - c, width: c * 2, height: c * 2 }, rise]}>
        <Svg width={c * 2} height={c * 2}>
          {Array.from({ length: 16 }, (_, i) => <Ray key={i} i={i} r={r} pen={pen} p={rays} />)}
          <RingShape bare cx={c} cy={c} r={r} n={4} goal={4} seed={3} pen={pen} />
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: ABOVE + horizon + 10, bottom: 0, backgroundColor: color.white }} />
      <Svg width={width} height={16} style={{ position: 'absolute', left: 0, top: ABOVE + horizon - 4 }}>
        <Path d={`${wave}V16H0Z`} fill={color.white} />
        <Path d={wave} fill="none" stroke={color.ink} strokeWidth={4} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
/** Gecenin göğünde yazı ve simgeler açık renktir */
export const skyInk = (hour: Hour) => (hour === 'gece' ? color.gokYazi : color.ink);
export const skySoft = (hour: Hour) => (hour === 'gece' ? color.gokYazi : color.soft);
