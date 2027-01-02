import { ReactNode } from 'react';
import { View } from 'react-native';

import { Ring } from './Ring';

/** Boş ekranların resmi: yanmayı bekleyen halka, ilk parçası kor. children verilirse halkanın ortasında durur (arkadaşın boş yeri gibi) */
export const Spark = ({ size = 168, children }: { size?: number; children?: ReactNode }) => (
  <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ position: 'absolute' }}><Ring size={size} n={0} goal={4} next /></View>
    {children}
  </View>
);
