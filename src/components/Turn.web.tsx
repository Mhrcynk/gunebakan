import { createElement, useRef } from 'react';

import type { TurnProps } from './Turn';

type P = { clientX: number; clientY: number; pointerId: number; button: number; timeStamp: number; currentTarget: HTMLElement };
/** Turn.tsx'in tarayıcıdaki hâli. Hızla bırakılınca biraz daha döner, sonra en yakın haftaya oturur */
export function Turn({ c, angle, min, max, snap, children }: TurnProps) {
  const from = useRef<{ a: number; at: number; speed: number } | null>(null);
  const look = (e: P) => {
    const box = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - box.top - c, e.clientX - box.left - c) * 180) / Math.PI;
  };
  const end = (e: P) => {
    const f = from.current;
    from.current = null;
    if (f) snap(e.timeStamp - f.at > 80 ? 0 : f.speed);
  };
  return createElement(
    'div',
    {
      style: { touchAction: 'none', cursor: 'grab', display: 'flex' },
      onPointerDown: (e: P) => {
        if (e.button) return;
        from.current = { a: look(e), at: e.timeStamp, speed: 0 };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: P) => {
        const f = from.current;
        if (!f) return;
        const now = look(e);
        const d = ((now - f.a + 540) % 360) - 180;
        const next = angle.value + d;
        angle.value = next > max || next < min ? angle.value + d * 0.25 : next;
        f.speed = f.speed * 0.6 + (d / Math.max(1, e.timeStamp - f.at)) * 0.4;
        f.a = now;
        f.at = e.timeStamp;
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
    children,
  );
}
