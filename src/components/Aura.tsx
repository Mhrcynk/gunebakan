import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useStage } from '@/lib/stage';
import { color } from '@/theme';

/**
 * Ekrana vuran ışık: halkanın durduğu yerden yayılır. power (0-1) yapılanla artar: hiç iş yokken sönük, hepsi bitince ekran aydınlanır.
 * id: aynı anda iki ekran açıkken karışmasın. Sayfayla birlikte kayar
 */
export function Aura({ id, top, power = 0.35, size = 760 }: { id: string; /** Işığın ortası, ekranın üstünden */ top: number; power?: number; size?: number }) {
  const { width } = useStage();
  const still = useReducedMotion();
  const p = useSharedValue(power);
  useEffect(() => {
    p.value = withTiming(power, { duration: still ? 0 : 900, easing: Easing.out(Easing.cubic) });
  }, [power, p, still]);
  const look = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + size / 2, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: (width - size) / 2, top: top - size / 2 }, look]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color.dolgu} stopOpacity={0.5} />
              <Stop offset="0.35" stopColor={color.dolgu} stopOpacity={0.22} />
              <Stop offset="0.7" stopColor={color.dolgu} stopOpacity={0.05} />
              <Stop offset="1" stopColor={color.dolgu} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={size} height={size} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}
