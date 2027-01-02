import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useShades } from '@/lib/look';
import { SPRING, TIME } from '@/lib/motion';
import { color } from '@/theme';

/** Yalnızca görünüş: dokunmayı ve erişilebilirliği satır üstlenir */
export function Switch({ on }: { on: boolean }) {
  const shades = useShades();
  const p = useSharedValue(on ? 1 : 0);
  const tint = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = withSpring(on ? 1 : 0, SPRING.thumb);
    tint.value = withTiming(on ? 1 : 0, TIME.fast);
  }, [on, p, tint]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(tint.value, [0, 1], [shades.kutu, shades.deep]) }), [shades]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * 24 }] }));
  return (
    <Animated.View style={[{ width: 56, height: 32, borderRadius: 16, borderWidth: 2, borderColor: color.ink, justifyContent: 'center', paddingLeft: 4 }, track]}>
      <Animated.View style={thumb}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: on ? color.topuz : color.template }} />
      </Animated.View>
    </Animated.View>
  );
}
