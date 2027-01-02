import { createElement, ReactNode } from 'react';

import { KAGIT } from '../../ortak/renk';

const LIGHT = Object.fromEntries(Object.entries(KAGIT).map(([k, v]) => [`--g-${k}`, v]));
/** Kâğıt her zaman beyazdır: içindeki renk değişkenleri kâğıdın renklerine döner. data-kagit: görsel ve yazdırma çizimi buradan alır (paperFile.web.ts) */
export const Paper = ({ width, height, label, children }: { width: number; height: number; label: string; children: ReactNode }) =>
  createElement('div', { role: 'img', 'aria-label': label, 'data-kagit': '', style: { ...LIGHT, width, height, background: KAGIT.white, borderRadius: 10, overflow: 'hidden', boxShadow: '0 0 0 1px var(--g-line)' } }, children);
