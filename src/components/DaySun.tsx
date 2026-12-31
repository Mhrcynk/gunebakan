import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { SharedValue, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { TIME } from '@/lib/motion';
import { color } from '@/theme';
import { Burst } from './Burst';
import { BAR } from './Head';
import { RingShape } from './Ring';
import { iki } from '../../ortak/dil';

const ALine = Animated.createAnimatedComponent(Line);
export const DAY_SUN = 54;
const RAYS = 10;
/** Yediden çok zincirde parçalar seçilmez olur: halka yine yedi parçadır, sonuncusu en son zincirle dolar */
export const sunArcs = (n: number, total: number) => (total <= 7 ? { n, of: total } : { n: n >= total ? 7 : Math.min(6, Math.floor((n / total) * 7)), of: 7 });

function Ray({ i, p }: { i: number; p: SharedValue<number> }) {
  const a = (i / RAYS) * Math.PI * 2 - Math.PI / 2;
  const [x, y, c, r] = [Math.cos(a), Math.sin(a), DAY_SUN / 2, DAY_SUN * 0.28];
  const [from, to] = [r * 1.36, r * 1.66];
  const props = useAnimatedProps(() => {
    const end = from + (to - from) * p.value;
    return { x2: c + x * end, y2: c + y * end, strokeOpacity: p.value > 0 ? 1 : 0 };
  });
  return <ALine x1={c + x * from} y1={c + y * from} stroke={color.ink} strokeWidth={2.4} strokeLinecap="round" animatedProps={props} />;
}

/** Günün güneşi: bugün bir şey isteyen her zincir bir parça, hepsi tamamlanınca güneş doğar. hot: bugün işaretlenen var */
export function DaySun({ n, total, hot }: { n: number; total: number; hot: boolean }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const full = n >= total;
  const p = useSharedValue(full ? 1 : 0);
  // Son parça halka kapanışı ekranındayken geldiyse güneş, geri dönünce doğar
  const [was, setWas] = useState(full);
  const [born, setBorn] = useState(0);
  if (focused && was !== full) {
    setWas(full);
    if (full) setBorn(born + 1);
  }
  useEffect(() => {
    if (!was) p.value = 0;
    else if (born && !still) p.value = withDelay(900, withTiming(1, TIME.burst));
    else p.value = 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [was, born]);
  const at = sunArcs(n, total);
  const c = DAY_SUN / 2;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={full ? iki('Günün güneşi doğdu, bugün tamam', 'The day’s sun is up, today is complete') : iki(`Günün güneşi: ${total} zincirden ${n} tanesi tamam`, `The day’s sun: ${n} of ${total} chains done`)} style={{ width: DAY_SUN, height: DAY_SUN, marginVertical: (BAR - DAY_SUN) / 2 }}>
      {born > 0 && was && <Burst key={born} cx={c} cy={c} r={DAY_SUN * 0.28} delay={900} />}
      <Svg width={DAY_SUN} height={DAY_SUN}>
        {Array.from({ length: RAYS }, (_, i) => <Ray key={i} i={i} p={p} />)}
        <RingShape bare cx={c} cy={c} r={DAY_SUN * 0.28} n={at.n} goal={at.of} hot={hot} seed={4} />
      </Svg>
    </View>
  );
}
