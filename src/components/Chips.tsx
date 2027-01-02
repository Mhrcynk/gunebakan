import { useEffect, useState } from 'react';
import { LayoutRectangle, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { SPRING } from '@/lib/motion';
import { color, font } from '@/theme';
import { aria } from './motion';
import { Txt } from './ui';

export type Option<T> = { value: T; label: string };

/** Tek seçimlik düğmeler. Krem zemin seçilenin altına kayar. */
export function Chips<T extends string | number | null>({ options, value, onChange, columns = 2 }: { options: Option<T>[]; value: T; onChange: (v: T) => void; /** Yan yana kaç düğme */ columns?: number }) {
  const [spots, setSpots] = useState<Record<string, LayoutRectangle>>({});
  const at = spots[String(value)];
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const seen = useSharedValue(0);
  useEffect(() => {
    if (!at) {
      seen.value = 0;
      return;
    }
    const fresh = seen.value === 0;
    const go = (n: number) => (fresh ? n : withSpring(n, SPRING.glide));
    x.value = go(at.x);
    y.value = go(at.y);
    seen.value = 1;
  }, [at, x, y, seen]);
  const pill = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      <Animated.View pointerEvents="none" style={[styles.pill, pill]}>{at && <View style={{ width: at.width, height: at.height, borderRadius: 25, backgroundColor: color.bas }} />}</Animated.View>
      {options.map((o) => (
        <Pressable
          key={String(o.value)}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.value === value }}
          {...aria({ checked: o.value === value })}
          onPress={() => onChange(o.value)}
          onLayout={(e) => {
            const { layout } = e.nativeEvent;
            setSpots((s) => ({ ...s, [String(o.value)]: layout }));
          }}
          style={[styles.cell, columns !== 2 && { flexBasis: `${Math.floor(100 / columns) - 1}%` }]}
        >
          <Txt maxFontSizeMultiplier={1.2} style={{ fontFamily: font.heavy, fontSize: 16, lineHeight: 21, textAlign: 'center', color: color.soft, ...(at && o.value === value && { fontFamily: font.bold, color: color.onBas }) }}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  track: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: color.kutu, borderRadius: 29, padding: 4 },
  cell: { flexGrow: 1, flexBasis: '49%', minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 8 },
  pill: { position: 'absolute', left: 0, top: 0 },
});
