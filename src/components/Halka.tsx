import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { color } from '@/theme';

export type Hue = { boya: string };
type Look = { /** Dolu: ana iş ya da seçili olan */ full?: boolean; red?: boolean; /** Yan uygulamanın kendi rengi. Yoksa güneşinki */ hue?: Hue; stroke?: number; /** Basılan düğmenin kalın alt kenarı, seçili seçenekte yoktur */ lip?: number };
/**
 * Düğmenin gövdesi: kesintisiz kenar, düz boya ve basınca inen kalın alt kenar. Zincirin halkalarını Ring.tsx çizer.
 * Yan uygulamalardaki eşi araclar/dugme.mjs içindedir, ölçüler aynı kalmalı.
 */
export function Halka({ w, h, full, red, hue, stroke = 2.5, lip = 0 }: Look & { w: number; h: number }) {
  const line = red ? color.danger : full ? color.ink : color.template;
  return <View style={{ width: w, height: h, borderRadius: h / 2, borderWidth: stroke, borderColor: line, backgroundColor: full ? hue?.boya ?? color.dolgu : color.kutu, ...(lip ? { boxShadow: `0px ${lip}px 0px ${line}` } : null) }} />;
}
/** Düğmenin ardına serilir, boyunu kendi ölçer */
export function HalkaBack(p: Look) {
  const [box, setBox] = useState<{ w: number; h: number }>();
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => setBox({ w: layout.width, h: layout.height });
  return (
    <View pointerEvents="none" onLayout={measure} style={[StyleSheet.absoluteFill, styles.back]}>
      {box && <Halka {...box} {...p} />}
    </View>
  );
}
const styles = StyleSheet.create({ back: { zIndex: -1 } });
