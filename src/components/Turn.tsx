import { ReactElement } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SharedValue, useSharedValue } from 'react-native-reanimated';

export type TurnProps = { /** Çemberin merkezi, içeriğin sol üstünden */ c: number; /** Dönüş, derece */ angle: SharedValue<number>; min: number; max: number; /** Bırakınca en yakın haftaya oturur */ snap: (velocity: number) => void; children: ReactElement };
const at = (x: number, y: number, c: number) => {
  'worklet';
  return (Math.atan2(y - c, x - c) * 180) / Math.PI;
};
/** Parmakla çevrilen çember: tutulan yer parmağın altında kalır. Uçlarda esner */
export function Turn({ c, angle, min, max, snap, children }: TurnProps) {
  const last = useSharedValue(0);
  const drag = Gesture.Pan()
    .onBegin((e) => {
      last.value = at(e.x, e.y, c);
    })
    .onUpdate((e) => {
      const now = at(e.x, e.y, c);
      const d = ((now - last.value + 540) % 360) - 180;
      last.value = now;
      const next = angle.value + d;
      angle.value = next > max || next < min ? angle.value + d * 0.25 : next;
    })
    .onEnd(() => snap(0))
    .runOnJS(true);
  return <GestureDetector gesture={drag}>{children}</GestureDetector>;
}
