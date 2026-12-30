import { ReactNode } from 'react';
import { View } from 'react-native';

import { color } from '@/theme';

/** Yıl sayfasının kâğıdı. Tarayıcıda her zaman beyazdır (Paper.web.tsx), telefon uygulamasında şimdilik görünüme uyar */
export const Paper = ({ width, height, label, children }: { width: number; height: number; label: string; children: ReactNode }) => (
  <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width, height, borderRadius: 10, borderWidth: 1.5, borderColor: color.line, overflow: 'hidden', backgroundColor: color.white }}>{children}</View>
);
