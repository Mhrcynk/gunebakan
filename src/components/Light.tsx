import { ReactNode } from 'react';
import { Platform, View } from 'react-native';
import Svg from 'react-native-svg';

/**
 * Yanan parçanın çevresine vuran ışık: aynı çizim, kendi katmanında bulanık durur. Bulanıklık çizimin tamamına verilir, Safari çizimin içindeki parçayı bulandırmaz.
 * Telefon uygulamasında bulanıklık yoktur, yanan renk ışıksız durur
 */
export const Light = ({ size, width = size, height = size, blur, strength = 0.55, children }: { size?: number; width?: number; height?: number; blur: number; strength?: number; children: ReactNode }) =>
  Platform.OS !== 'web' ? null : (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width, height, opacity: strength }, { filter: `blur(${blur}px)` } as object]}>
      <Svg aria-hidden width={width} height={height} style={{ overflow: 'visible' }}>{children}</Svg>
    </View>
  );
