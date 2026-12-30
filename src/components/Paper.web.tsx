import { createElement, ReactNode } from 'react';

import { ACIK } from '../../ortak/renk';

const LIGHT = Object.fromEntries(Object.entries(ACIK).map(([k, v]) => [`--g-${k}`, v]));
/** Kâğıt koyu görünümde de beyazdır: içindeki renk değişkenleri açık hâline döner. data-kagit: görsel ve yazdırma çizimi buradan alır (paperFile.web.ts) */
export const Paper = ({ width, height, label, children }: { width: number; height: number; label: string; children: ReactNode }) =>
  createElement('div', { role: 'img', 'aria-label': label, 'data-kagit': '', style: { ...LIGHT, width, height, background: ACIK.white, borderRadius: 10, overflow: 'hidden', boxShadow: '0 0 0 1.5px var(--g-line), 0 10px 28px rgba(42,36,24,0.12)' } }, children);
