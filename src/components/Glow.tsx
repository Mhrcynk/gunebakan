import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useStage } from '@/lib/stage';
import { useTopStrip } from '@/lib/topStrip';
import { color } from '@/theme';

/** Aşağı çekince üstte görünen pay */
const ABOVE = 700;
/** Ekranın başındaki renkli ışık, zemine doğru söner. Sayfayla birlikte kayar. id: aynı anda iki ekran açıkken karışmasın */
export const Glow = ({ tint = color.sand, height = 240, id }: { tint?: string; height?: number; id: string }) => {
  const { width } = useStage();
  useTopStrip('sand');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -ABOVE, height: ABOVE + height }}>
      <View style={{ height: ABOVE + 1, backgroundColor: tint }} />
      <Svg width={width} height={height}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={tint} /><Stop offset="1" stopColor={tint} stopOpacity={0} /></LinearGradient></Defs>
        <Rect width={width} height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
};
