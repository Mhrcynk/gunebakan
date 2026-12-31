import { createElement, useRef } from 'react';

import type { GripProps } from './Grip';
import { GripMark } from './GripMark';

type P = { clientY: number; pointerId: number; button: number; currentTarget: HTMLElement; preventDefault: () => void };
export const GRIP = 48;
/** Grip.tsx’in tarayıcıdaki hâli. Klavyede yukarı ve aşağı okları satırı taşır */
export function Grip({ label, open, onTap, onStart, onMove, onEnd, onStep }: GripProps) {
  const from = useRef<{ y: number; on: boolean } | null>(null);
  /** Sürüklemenin sonunda gelen tıklama dokunuş sayılmaz */
  const moved = useRef(false);
  const end = () => {
    const f = from.current;
    from.current = null;
    if (f?.on) onEnd();
  };
  return createElement(
    'button',
    {
      type: 'button',
      'aria-label': label,
      'aria-expanded': open,
      style: { width: GRIP, height: GRIP, padding: 0, border: 0, background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', cursor: 'grab', borderRadius: 16, WebkitTapHighlightColor: 'transparent' },
      onPointerDown: (e: P) => {
        if (e.button) return;
        moved.current = false;
        from.current = { y: e.clientY, on: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: P) => {
        const f = from.current;
        if (!f) return;
        const d = e.clientY - f.y;
        if (!f.on) {
          if (Math.abs(d) < 5) return;
          f.on = true;
          moved.current = true;
          onStart();
        }
        onMove(d);
      },
      onPointerUp: end,
      onPointerCancel: end,
      onClick: () => (moved.current ? (moved.current = false) : onTap()),
      onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        onStep(e.key === 'ArrowUp' ? -1 : 1);
      },
    },
    createElement(GripMark),
  );
}
