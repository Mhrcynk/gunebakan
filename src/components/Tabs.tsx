import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { SPRING } from '@/lib/motion';
import { color, font } from '@/theme';
import { Txt } from './ui';

/** İki görünüm arasında geçiş. Beyaz zemin seçilenin altına kayar. */
export function Tabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const [width, setWidth] = useState(0);
  const at = options.findIndex((o) => o.value === value);
  const x = useSharedValue(at);
  useEffect(() => {
    x.value = withSpring(at, SPRING.glide);
  }, [at, x]);
  const cell = (width - 8) / options.length;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * cell }] }), [cell]);
  return (
    <View accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.track}>
      {width > 0 && <Animated.View pointerEvents="none" style={[styles.pill, { width: cell }, pill]} />}
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)} hitSlop={{ top: 4, bottom: 4 }} style={styles.cell}>
          <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.bold, fontSize: 15, lineHeight: 20, color: o.value === value ? color.ink : color.mute }}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  track: { flex: 1, maxWidth: 230, height: 44, flexDirection: 'row', alignItems: 'center', backgroundColor: color.side, borderRadius: 22, padding: 4 },
  cell: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', left: 4, top: 4, height: 36, borderRadius: 18, backgroundColor: color.white },
});
