import { ReactNode, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SPRING, TIME } from '@/lib/motion';
import { COLUMN, useStage } from '@/lib/stage';
import { color } from '@/theme';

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

  const drag = Gesture.Pan()
    .enabled(!desk)
    .activeOffsetY([-6, 6])
    .onChange((e) => {
      // Yukarı çekince yalnızca hafifçe esner
      y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.12;
    })
    .onEnd((e) => {
      if (e.translationY > tall.value * 0.3 || e.velocityY > 600) runOnJS(close)();
      else y.value = withSpring(0, SPRING.sheet);
    });

  const shade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const slide = useAnimatedStyle(() => (desk ? { opacity: shown.value, transform: [{ scale: 0.96 + 0.04 * shown.value }] } : { transform: [{ translateY: y.value }] }));
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,36,24,0.45)' }, shade]} />
      <Pressable accessibilityLabel="Kapat" onPress={close} style={desk ? StyleSheet.absoluteFill : { flex: 1, minHeight: 60 }} />
      <View pointerEvents="box-none" style={desk ? styles.middle : styles.bottom}>
        <Animated.View onLayout={(e) => (tall.value = e.nativeEvent.layout.height)} style={[styles.sheet, desk && styles.card, slide]}>
          <GestureDetector gesture={drag}>
            <View style={{ paddingHorizontal: 24, paddingTop: desk ? 20 : 8 }}>
              {!desk && <View style={styles.grab} />}
              {head}
            </View>
          </GestureDetector>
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
  sheet: { backgroundColor: color.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, flexShrink: 1 },
  card: { width: COLUMN, maxHeight: '100%', borderRadius: 28, overflow: 'hidden' },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.faint, marginBottom: 6 },
  under: { position: 'absolute', left: 0, right: 0, bottom: -80, height: 80, backgroundColor: color.white },
});
