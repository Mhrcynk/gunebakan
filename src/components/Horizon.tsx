import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { dayStroke, hatchStrokes } from '@/lib/pencil';
import { color } from '@/theme';

const R = 62;
const SIZE = R * 2 + 12;

/** Tek güneş: bütün zincirlerin bu haftaki emeğiyle ufuktan yükselir */
export function Horizon({ level, width, sky = 92 }: { level: number; width: number; sky?: number }) {
  const still = useReducedMotion();
  const p = useSharedValue(level);
  useEffect(() => {
    p.value = still ? level : withTiming(level, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [level, still, p]);
  // 0: ufukta ince bir dilim, 1: neredeyse tamamı
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: sky - 20 - p.value * (sky - 28) }] }), [sky]);
  const art = useMemo(() => {
    const c = SIZE / 2;
    return [...hatchStrokes(c, c, R, 5), ...[0, 1, 2, 3].map((k) => dayStroke(c, c, R, k, 0, 5))];
  }, []);
  return (
    <View accessible accessibilityLabel={`Bu haftanın yüzde ${Math.round(level * 100)} kadarı tamam`}>
      <View style={[styles.sky, { height: sky }]}>
        <Animated.View style={rise}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill={color.tint} />
            {art.map((s, i) => (
              <Path key={i} d={s.d} fill="none" stroke={s.color} strokeWidth={s.width} strokeOpacity={s.opacity} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </Svg>
        </Animated.View>
      </View>
      <Svg width={width} height={3}>
        <Path d={`M0 1.5H${width}`} stroke={color.ink} strokeWidth={3} />
      </Svg>
    </View>
  );
}
export const skyColor = (level: number) => {
  const mix = (a: number, b: number) => Math.round(a + (b - a) * level);
  return `rgb(${mix(246, 252)},${mix(243, 222)},${mix(236, 178)})`;
};
const styles = StyleSheet.create({
  sky: { overflow: 'hidden', alignItems: 'center' },
});
