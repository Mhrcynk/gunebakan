import { createElement, useRef } from 'react';
import { withSpring } from 'react-native-reanimated';

import { SPRING } from '@/lib/motion';
import type { PullProps } from './Pull';

type P = { clientY: number; pointerId: number; currentTarget: HTMLElement; timeStamp: number };
/** Pull.tsx’in tarayıcıdaki hâli: aynı ölçüler, parmak olaylarıyla */
export function Pull({ y, tall, enabled, onClose, children }: PullProps) {
  const from = useRef<{ y: number; at: number; last: number; speed: number; on: boolean } | null>(null);
  const end = () => {
    const f = from.current;
    from.current = null;
    if (!f?.on) return;
    if (f.last - f.y > tall.value * 0.3 || f.speed > 0.6) onClose();
    else y.value = withSpring(0, SPRING.sheet);
  };
  if (!enabled) return children;
  return createElement(
    'div',
    {
      style: { touchAction: 'none' },
      onPointerDown: (e: P) => {
        from.current = { y: e.clientY, at: e.timeStamp, last: e.clientY, speed: 0, on: false };
      },
      onPointerMove: (e: P) => {
        const f = from.current;
        if (!f) return;
        const d = e.clientY - f.y;
        if (!f.on) {
          // Küçük titreme çekme sayılmaz, içerideki düğmeye dokunulabilsin
          if (Math.abs(d) < 6) return;
          f.on = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        f.speed = (e.clientY - f.last) / Math.max(1, e.timeStamp - f.at);
        f.last = e.clientY;
        f.at = e.timeStamp;
        y.value = d > 0 ? d : d * 0.12;
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
    children,
  );
}
