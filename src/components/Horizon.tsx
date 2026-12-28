import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Day, mondayOf } from '@/lib/calendar';
import { Chain, countIn, goalOf } from '@/lib/chains';
import { shortName } from '@/lib/measure';
import { color, font } from '@/theme';
import { Text } from 'react-native';

function Sun({ size, level }: { size: number; level: number }) {
  const still = useReducedMotion();
  const y = useSharedValue(level);
  useEffect(() => {
    y.value = still ? level : withTiming(level, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [level, still, y]);
  // 0: ufkun altında, 1: tam doğmuş
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: size + 4 - y.value * (size + 14) }] }));
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={color.sun} />
      </Svg>
    </Animated.View>
  );
}

/** Her zincirin güneşi, gün işaretlendikçe ufuktan yükselir */
export function Horizon({ chains, today, width }: { chains: Chain[]; today: Day; width: number }) {
  const week = mondayOf(today);
  const size = Math.min(56, width / Math.max(1, chains.length) - 22);
  return (
    <View accessible accessibilityLabel={`${chains.length} zincirden ${chains.filter((c) => countIn(c, week) >= goalOf(c, week)).length} tanesinin güneşi doğdu`}>
      <View style={styles.sky}>
        {chains.map((c) => (
          <View key={c.id} style={styles.slot}>
            <Sun size={size} level={Math.min(1, countIn(c, week) / goalOf(c, week))} />
          </View>
        ))}
      </View>
      <Svg width={width} height={3}>
        <Path d={`M0 1.5H${width}`} stroke={color.ink} strokeWidth={3} />
      </Svg>
      <View style={[styles.names]}>
        {chains.map((c) => (
          <Text key={c.id} numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.name}>
            {shortName(c.name)}
          </Text>
        ))}
      </View>
    </View>
  );
}
export const skyColor = (level: number) => {
  const mix = (a: number, b: number) => Math.round(a + (b - a) * level);
  return `rgb(${mix(246, 252)},${mix(243, 222)},${mix(236, 178)})`;
};
const styles = StyleSheet.create({
  sky: { flexDirection: 'row', height: 74, overflow: 'hidden', alignItems: 'flex-end' },
  slot: { flex: 1, alignItems: 'center' },
  names: { flexDirection: 'row', backgroundColor: color.white, paddingTop: 6 },
  name: { flex: 1, textAlign: 'center', fontFamily: font.semibold, fontSize: 14, color: color.mute },
});
