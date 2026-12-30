import { useEffect, useState } from 'react';
import { LayoutRectangle, Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useLook, useShades } from '@/lib/look';
import { SPRING, TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { aria } from './motion';

export type Option<T> = { value: T; label: string };

function Label({ text, on }: { text: string; on: boolean }) {
  const shades = useShades();
  const k = useLook().scale;
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(on ? 1 : 0, TIME.quick);
  }, [on, p]);
  const tint = useAnimatedStyle(() => ({ color: interpolateColor(p.value, [0, 1], [shades.ink, shades.white]) }), [shades]);
  return (
    <Animated.Text maxFontSizeMultiplier={1.2} style={[{ fontFamily: font.heavy, fontSize: 14.5 * Math.min(k, 1.2), textAlign: 'center' }, tint]}>
      {text}
    </Animated.Text>
  );
}

/** Tek seçimlik düğmeler. Koyu zemin seçilenin altına kayar. */
export function Chips<T extends string | number | null>({ options, value, onChange, columns = 2 }: { options: Option<T>[]; value: T; onChange: (v: T) => void; /** Yan yana kaç düğme */ columns?: number }) {
  const [spots, setSpots] = useState<Record<string, LayoutRectangle>>({});
  const at = spots[String(value)];
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const w = useSharedValue(0);
  const h = useSharedValue(0);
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
    w.value = go(at.width);
    h.value = go(at.height);
    seen.value = 1;
  }, [at, x, y, w, h, seen]);
  const pill = useAnimatedStyle(() => ({ opacity: seen.value, width: w.value, height: h.value, transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      <Animated.View pointerEvents="none" style={[styles.pill, pill]} />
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
          <Label text={o.label} on={o.value === value} />
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  track: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: color.sand, borderRadius: 18, padding: 4 },
  cell: { flexGrow: 1, flexBasis: '49%', minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 8 },
  pill: { position: 'absolute', left: 0, top: 0, borderRadius: 14, backgroundColor: color.ink },
});
