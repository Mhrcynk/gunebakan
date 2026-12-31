import { useMemo } from 'react';
import { AccessibilityActionEvent, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import { GripMark } from './GripMark';
import { iki } from '../../ortak/dil';

export type GripProps = { label: string; /** Dokunulunca yanında oklar açılır */ open: boolean; onTap: () => void; onStart: () => void; /** Tutulan yerden bu yana parmağın gittiği yol */ onMove: (dy: number) => void; onEnd: () => void; onStep: (d: 1 | -1) => void };
export const GRIP = 48;
/** Satırın tutulan yeri */
export function Grip({ label, open, onTap, onStart, onMove, onEnd, onStep }: GripProps) {
  const act = (e: AccessibilityActionEvent) => (e.nativeEvent.actionName === 'activate' ? onTap() : onStep(e.nativeEvent.actionName === 'up' ? -1 : 1));
  const both = useMemo(
    () =>
      Gesture.Exclusive(
        Gesture.Pan().activeOffsetY([-5, 5]).onStart(() => runOnJS(onStart)()).onUpdate((e) => runOnJS(onMove)(e.translationY)).onFinalize((_e, ok) => { if (ok) runOnJS(onEnd)(); }),
        Gesture.Tap().onEnd(() => runOnJS(onTap)()),
      ),
    [onStart, onMove, onEnd, onTap],
  );
  return (
    <GestureDetector gesture={both}>
      <View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} accessibilityActions={[{ name: 'activate' }, { name: 'up', label: iki('Yukarı taşı', 'Move up') }, { name: 'down', label: iki('Aşağı taşı', 'Move down') }]} onAccessibilityAction={act} style={{ width: GRIP, height: GRIP, alignItems: 'center', justifyContent: 'center' }}>
        <GripMark />
      </View>
    </GestureDetector>
  );
}
