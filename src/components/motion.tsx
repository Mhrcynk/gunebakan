import { ReactNode, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, PressableProps, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { SPRING, TIME } from '@/lib/motion';

const APressable = Animated.createAnimatedComponent(Pressable);

/**
 * Tarayıcıda react-native-web accessibilityState’i okumaz, ekran okuyucu her şeye "işaretli değil" der. Aynı bilgi aria adlarıyla da yazılır.
 * Düğmede "seçili" yoktur, sıradaki yer (aria-current) denir
 */
export const aria = (s: PressableProps['accessibilityState'], role?: PressableProps['accessibilityRole']): object =>
  Platform.OS !== 'web' || !s ? {} : { ...(s.checked !== undefined && { 'aria-checked': s.checked }), ...(s.expanded !== undefined && { 'aria-expanded': s.expanded }), ...(s.selected !== undefined && (role === 'button' ? s.selected && { 'aria-current': true } : { 'aria-selected': s.selected })) };

type PressProps = Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; hoverStyle?: StyleProp<ViewStyle>; to?: number };
/** Parmağın altında hafifçe içeri giren düğme. Fareyle üstüne gelinince hoverStyle eklenir. */
export function Press({ children, style, hoverStyle, to = 0.97, onPressIn, onPressOut, onHoverIn, onHoverOut, ...rest }: PressProps) {
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const dim = useSharedValue(1);
  const [hover, setHover] = useState(false);
  // Kapalı düğmenin solukluğu basma hareketinin altında kalmasın
  const base = Number(StyleSheet.flatten(style as StyleProp<ViewStyle>)?.opacity ?? 1);
  const move = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: dim.value * base }), [base]);
  return (
    <APressable
      {...rest}
      {...aria(rest.accessibilityState, rest.accessibilityRole)}
      onPressIn={(e) => {
        if (still) dim.value = 0.7;
        else scale.value = withSpring(to, SPRING.press);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        dim.value = 1;
        scale.value = withSpring(1, SPRING.press);
        onPressOut?.(e);
      }}
      onHoverIn={(e) => (setHover(true), onHoverIn?.(e))}
      onHoverOut={(e) => (setHover(false), onHoverOut?.(e))}
      style={[style, hover && Platform.OS === 'web' && !rest.disabled && hoverStyle, move]}
    >
      {children}
    </APressable>
  );
}

/** İlk göründüğünde yerine kayan içerik */
export function Enter({ children, x = 0, y = 0, delay = 0, slow, style }: { children: ReactNode; x?: number; y?: number; delay?: number; slow?: boolean; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withDelay(delay, withTiming(1, slow ? TIME.slow : TIME.fast));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const move = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateX: x * (1 - p.value) }, { translateY: y * (1 - p.value) }] }));
  return <Animated.View style={[style, move]}>{children}</Animated.View>;
}

/** Değeri değişen yazı: eskisi yukarı söner, yenisi alttan gelir */
export function Swap({ value, children, style }: { value: string; children: (shown: string) => ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(value);
  const p = useSharedValue(1);
  const out = useSharedValue(false);
  const target = useRef(value);
  const land = () => {
    setShown(target.current);
    out.value = false;
    p.value = 0;
    p.value = withTiming(1, TIME.fast);
  };
  useEffect(() => {
    if (value === target.current) return;
    target.current = value;
    if (still) return setShown(value);
    out.value = true;
    p.value = withTiming(0, TIME.quick, (ok) => {
      if (ok) runOnJS(land)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, still]);
  const move = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (out.value ? -5 : 7) * (1 - p.value) }] }));
  return <Animated.View style={[style, move]}>{children(shown)}</Animated.View>;
}

/** Yüksekliği içeriğine göre açılıp kapanan bölüm */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [alive, setAlive] = useState(open);
  const [tall, setTall] = useState(0);
  const h = useSharedValue(0);
  const p = useSharedValue(open ? 1 : 0);
  const first = useRef(open);
  if (open && !alive) setAlive(true);
  useEffect(() => {
    if (open) {
      if (!tall) return;
      h.value = first.current ? tall : withTiming(tall, TIME.fast);
      p.value = first.current ? 1 : withTiming(1, TIME.fast);
      first.current = false;
    } else {
      p.value = withTiming(0, TIME.quick);
      h.value = withTiming(0, TIME.fast, (ok) => {
        if (ok) runOnJS(setAlive)(false);
      });
    }
  }, [open, tall, h, p]);
  const box = useAnimatedStyle(() => ({ height: h.value, opacity: p.value }));
  if (!alive) return null;
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ overflow: 'hidden' }, box]}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }} onLayout={(e) => setTall(Math.ceil(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </Animated.View>
  );
}

/** Boyu bilinen bölüm: kapanınca altındakiler yumuşakça yukarı kayar. Collapse'tan farkı ilk çizimde ölçü beklememesidir */
export function Tuck({ open, tall, children }: { open: boolean; /** Ölçülene kadar geçerli boy */ tall: number; children: ReactNode }) {
  const p = useSharedValue(open ? 1 : 0);
  const h = useSharedValue(tall);
  const [alive, setAlive] = useState(open);
  if (open && !alive) setAlive(true);
  useEffect(() => {
    p.value = withTiming(open ? 1 : 0, open ? TIME.open : TIME.close, (ok) => {
      if (ok && !open) runOnJS(setAlive)(false);
    });
  }, [open, p]);
  const box = useAnimatedStyle(() => (p.value === 1 ? { height: 'auto' as const, opacity: 1, overflow: 'visible' as const } : { height: h.value * p.value, opacity: p.value, overflow: 'hidden' as const }));
  if (!alive) return null;
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={box}>
      <View onLayout={(e) => { const t = e.nativeEvent.layout.height; if (t > 0) h.value = t; }}>{children}</View>
    </Animated.View>
  );
}

/** times her arttığında içeriği iki yana sallar */
export function Shake({ times, children }: { times: number; children: ReactNode }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (!times) return;
    const go = (to: number, duration: number) => withTiming(to, { ...TIME.quick, duration });
    x.value = withSequence(go(-6, 80), go(6, 80), go(-4, 60), go(0, 60));
  }, [times, x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={move}>{children}</Animated.View>;
}
