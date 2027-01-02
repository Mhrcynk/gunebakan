import { ReactNode, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SPRING, TIME } from '@/lib/motion';
import { COLUMN, useStage } from '@/lib/stage';
import { color } from '@/theme';
import { Pull } from './Pull';
import { iki } from '../../ortak/dil';

/**
 * Alttan açılan sayfa: aşağı çekilince, dışına dokununca ya da Esc ile kapanır.
 * Bilgisayarda ortada açılan pencereye dönüşür.
 */
export function Sheet({ head, children, onClosed }: { head: ReactNode; children: (close: () => void) => ReactNode; onClosed: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { desk } = useStage();
  const y = useSharedValue(height);
  const shown = useSharedValue(0);
  const tall = useSharedValue(height * 0.7);
  const leaving = useRef(false);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  const done = () => closed.current();

  useEffect(() => {
    shown.value = withTiming(1, TIME.fast);
    y.value = withSpring(0, SPRING.sheet);
  }, [shown, y]);

  const close = () => {
    if (leaving.current) return;
    leaving.current = true;
    shown.value = withTiming(0, TIME.leave);
    y.value = withTiming(tall.value + 40, TIME.leave, () => runOnJS(done)());
  };
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && latest.current();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const shade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const slide = useAnimatedStyle(() => (desk ? { opacity: shown.value, transform: [{ scale: 0.96 + 0.04 * shown.value }] } : { transform: [{ translateY: y.value }] }));
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color.veil }, shade]} />
      <Pressable accessibilityRole="button" accessibilityLabel={iki('Kapat', 'Close')} onPress={close} style={desk ? StyleSheet.absoluteFill : { flex: 1, minHeight: 60 }} />
      <View pointerEvents="box-none" style={desk ? styles.middle : styles.bottom}>
        <Animated.View onLayout={(e) => (tall.value = e.nativeEvent.layout.height)} style={[styles.sheet, desk && styles.card, slide]}>
          <Pull y={y} tall={tall} enabled={!desk} onClose={close}>
            <View style={{ paddingHorizontal: 24, paddingTop: desk ? 20 : 8 }}>
              {!desk && <View style={styles.grab} />}
              {head}
            </View>
          </Pull>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: Math.max(18, insets.bottom) }}>
            {children(close)}
          </ScrollView>
          {/* Yay geri gelirken altta boşluk görünmesin */}
          {!desk && <View style={styles.under} />}
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  bottom: { flexShrink: 1, maxHeight: '92%', justifyContent: 'flex-end' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: color.kutu, borderTopLeftRadius: 32, borderTopRightRadius: 32, flexShrink: 1, borderWidth: 1, borderBottomWidth: 0, borderColor: color.edge },
  card: { width: COLUMN, maxHeight: '100%', borderRadius: 28, borderBottomWidth: 1, overflow: 'hidden' },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.template, marginBottom: 6 },
  under: { position: 'absolute', left: 0, right: 0, bottom: -80, height: 80, backgroundColor: color.kutu },
});
