import { ReactNode } from 'react';
import { View } from 'react-native';

import { COLUMN, useStage } from '@/lib/stage';
import { color } from '@/theme';

/** Bilgisayarda içeriği ortada telefon eninde tutar */
export function Frame({ children }: { children: ReactNode }) {
  const { desk } = useStage();
  if (!desk) return <View style={{ flex: 1, backgroundColor: color.white }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: color.side, alignItems: 'center' }}>
      <View style={{ flex: 1, width: COLUMN, backgroundColor: color.white, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}
