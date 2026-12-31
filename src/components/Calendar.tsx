import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { DAY, Day, DAYS_SHORT, formatDayLong, monthOf, MONTHS, weekday, yearOf } from '@/lib/calendar';
import { SPRING, TIME } from '@/lib/motion';
import { KAPALI, KAPALI_OK } from '../../ortak/renk';
import { color, font } from '@/theme';
import { aria, Swap } from './motion';
import { IconButton, Txt } from './ui';

type Props = { value: Day; min: Day; max: Day; today: Day; onChange: (d: Day) => void };

/** Ay takvimi. Hafta pazartesi başlar, seçilemeyen günler soluktur. */
export function Calendar({ value, min, max, today, onChange }: Props) {
  const [first, setFirst] = useState(() => Date.UTC(yearOf(value), monthOf(value), 1));
  const month = (by: number) => Date.UTC(yearOf(first), monthOf(first) + by, 1);
  const count = Math.round((month(1) - first) / DAY);
  const cells = Array.from({ length: Math.ceil((weekday(first) + count) / 7) * 7 }, (_, i) => i - weekday(first));
  // Ay değişince günler o yönden gelir
  const slide = useSharedValue(0);
  const fade = useSharedValue(1);
  const turn = (by: number) => {
    setFirst(month(by));
    slide.value = by * 18;
    fade.value = 0;
    slide.value = withTiming(0, TIME.fast);
    fade.value = withTiming(1, TIME.fast);
  };
  const grid = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateX: slide.value }] }));

  // Seçili günün dairesi aynı ay içinde kayarak gider
  const [width, setWidth] = useState(0);
  const index = Math.round((value - first) / DAY);
  const here = index >= 0 && index < count;
  const spot = index + weekday(first);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!width || !here) {
      last.current = null;
      return;
    }
    const to = { x: (width / 7) * ((spot % 7) + 0.5) - 20, y: 24 + Math.floor(spot / 7) * 44 + 2 };
    const jump = last.current !== first;
    last.current = first;
    x.value = jump ? to.x : withSpring(to.x, SPRING.glide);
    y.value = jump ? to.y : withSpring(to.y, SPRING.glide);
  }, [width, here, spot, first, x, y]);
  const ball = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <IconButton icon="back" label="Önceki ay" onPress={() => first > min && turn(-1)} style={first <= min && { opacity: KAPALI_OK }} />
        <Swap value={`${MONTHS[monthOf(first)]} ${yearOf(first)}`}>{(t) => <Txt kind="label" accessibilityLiveRegion="polite">{t}</Txt>}</Swap>
        <IconButton icon="next" label="Sonraki ay" onPress={() => month(1) <= max && turn(1)} style={month(1) > max && { opacity: KAPALI_OK }} />
      </View>
      <Animated.View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.grid, grid]}>
        {here && width > 0 && <Animated.View pointerEvents="none" style={[styles.ball, ball]} />}
        {DAYS_SHORT.map((d) => (
          <Txt key={d} kind="note" maxFontSizeMultiplier={1.1} style={[styles.cell, { height: 24, textAlign: 'center', fontSize: 13 }]}>{d}</Txt>
        ))}
        {cells.map((i) => {
          if (i < 0 || i >= count) return <View key={i} style={styles.cell} />;
          const day = first + i * DAY;
          const on = day === value;
          const off = day < min || day > max;
          return (
            <Pressable key={i} disabled={off} accessibilityRole="button" accessibilityLabel={formatDayLong(day)} accessibilityState={{ selected: on, disabled: off }} {...aria({ selected: on }, 'button')} onPress={() => onChange(day)} style={styles.cell}>
              <View style={[styles.day, day === today && { borderColor: color.ink }]}>
                <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: on || day === today ? font.heavy : font.regular, opacity: off ? KAPALI : 1, ...(on && { color: color.on }) }}>{i + 1}</Txt>
              </View>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  box: { marginTop: 10, backgroundColor: color.sand, borderRadius: 20, padding: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  ball: { position: 'absolute', left: 0, top: 0, width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: color.ink, backgroundColor: color.tint },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
});
