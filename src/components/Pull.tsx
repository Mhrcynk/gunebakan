import { ReactElement } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, SharedValue, withSpring } from 'react-native-reanimated';

import { SPRING } from '@/lib/motion';

export type PullProps = { /** Sayfanın kaydığı yer */ y: SharedValue<number>; /** Sayfanın boyu */ tall: SharedValue<number>; enabled: boolean; onClose: () => void; children: ReactElement };
/** Alttan açılan sayfanın tutulan yeri: aşağı çekilince sayfa kapanır */
export function Pull({ y, tall, enabled, onClose, children }: PullProps) {
  const drag = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetY([-6, 6])
    .onChange((e) => {
      // Yukarı çekince yalnızca hafifçe esner
      y.value = e.translationY > 0 ? e.translationY : e.translationY * 0.12;
    })
    .onEnd((e) => {
      if (e.translationY > tall.value * 0.3 || e.velocityY > 600) runOnJS(onClose)();
      else y.value = withSpring(0, SPRING.sheet);
    });
  return <GestureDetector gesture={drag}>{children}</GestureDetector>;
}
