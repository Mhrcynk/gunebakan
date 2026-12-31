import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { DAY, Day, daysShort, formatDayLong, monthOf, months, weekday, yearOf } from '@/lib/calendar';
import { SPRING, TIME } from '@/lib/motion';
import { KAPALI, KAPALI_OK } from '../../ortak/renk';
import { color, font } from '@/theme';
import { aria, Swap } from './motion';
import { IconButton, Txt } from './ui';
import { iki } from '../../ortak/dil';

type Props = { value: Day; /** Verilirse value ile bu gün arası seçilidir. İkisi de 0 ise daha seçim yoktur */ to?: Day; /** Seçilebilir ama soluk duran gün: hafta sonu ve tatil */ soft?: (d: Day) => boolean; min: Day; max: Day; today: Day; onChange: (d: Day) => void };

/** Ay takvimi. Hafta pazartesi başlar, seçilemeyen günler soluktur. */
export function Calendar({ value, to, soft, min, max, today, onChange }: Props) {
  const [first, setFirst] = useState(() => Date.UTC(yearOf(value || today), monthOf(value || today), 1));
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
  const range = to !== undefined;
  const here = !range && index >= 0 && index < count;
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
        <IconButton icon="back" label={iki('Önceki ay', 'Previous month')} onPress={() => first > min && turn(-1)} style={first <= min && { opacity: KAPALI_OK }} />
        <Swap value={`${months()[monthOf(first)]} ${yearOf(first)}`}>{(t) => <Txt kind="label" accessibilityLiveRegion="polite">{t}</Txt>}</Swap>
        <IconButton icon="next" label={iki('Sonraki ay', 'Next month')} onPress={() => month(1) <= max && turn(1)} style={month(1) > max && { opacity: KAPALI_OK }} />
      </View>
      <Animated.View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.grid, grid]}>
        {here && width > 0 && <Animated.View pointerEvents="none" style={[styles.ball, ball]} />}
        {daysShort().map((d) => (
          <Txt key={d} kind="note" maxFontSizeMultiplier={1.1} style={[styles.cell, { height: 24, textAlign: 'center', fontSize: 13 }]}>{d}</Txt>
        ))}
        {cells.map((i) => {
          if (i < 0 || i >= count) return <View key={i} style={styles.cell} />;
          const day = first + i * DAY;
          const on = day === value || day === to;
          const inside = range && day >= value && day <= to;
          const column = (i + weekday(first)) % 7;
          // Şerit ilk ve son günde, satırın başında ve sonunda yuvarlanır
          const starts = day === value || !column || !i;
          const ends = day === to || column === 6 || i === count - 1;
          const off = day < min || day > max;
          return (
            <Pressable key={i} disabled={off} accessibilityRole="button" accessibilityLabel={formatDayLong(day)} accessibilityState={{ selected: on || inside, disabled: off }} {...aria({ selected: on || inside }, 'button')} onPress={() => onChange(day)} style={styles.cell}>
              {inside && <View style={[styles.band, starts ? { left: day === value ? 4 : 0, borderTopLeftRadius: 18, borderBottomLeftRadius: 18 } : null, ends ? { right: day === to ? 4 : 0, borderTopRightRadius: 18, borderBottomRightRadius: 18 } : null]} />}
              <View style={[styles.day, day === today && { borderColor: color.ink }, range && on && { borderColor: color.ink, borderWidth: 3, backgroundColor: color.tint }]}>
                <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: on || day === today ? font.heavy : font.regular, opacity: off ? KAPALI : 1, ...(on || inside ? { color: soft?.(day) && !on ? color.onSoft : color.on } : soft?.(day) ? { color: color.mute } : null) }}>{i + 1}</Txt>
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
  // Komşu hücreler yarım nokta üst üste biner, aralarında ince çizgi görünmez
  band: { position: 'absolute', top: 4, height: 36, left: -0.5, right: -0.5, backgroundColor: color.tint },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
});
