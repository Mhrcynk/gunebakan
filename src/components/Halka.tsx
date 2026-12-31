import { ReactNode, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { color } from '@/theme';

type Look = { /** Dolu halka: ana iş ya da seçili olan. Kapanmış halka gibi taranır */ full?: boolean; red?: boolean; stroke?: number; gap?: number };
let last = 0;
/**
 * Düğmenin halkası: hap ya da yuvarlak, çizgisi logodaki gibi dört parça. Zincirin halkalarını Ring.tsx çizer.
 * Yan uygulamalardaki eşi araclar/dugme.mjs içindedir, ölçüler aynı kalmalı.
 */
export function Halka({ w, h, full, red, stroke = 3, gap = 2.6 }: Look & { w: number; h: number }) {
  const [id] = useState(() => `dh${++last}`);
  const s = stroke / 2;
  const r = h / 2 - s;
  const x = h / 2;
  const line = Math.max(0, w - h);
  const d = `M${x} ${s}H${w - x}A${r} ${r} 0 0 1 ${w - x} ${h - s}H${x}A${r} ${r} 0 0 1 ${x} ${s}Z`;
  const quarter = (Math.PI * r) / 2;
  const space = gap + stroke;
  const round = line <= space;
  const dash = round ? [quarter - space, space] : [line - space, space, 2 * quarter - space, space];
  let hatch = '';
  for (let i = -h; full && i < w; i += 9) hatch += `M${i} ${h}L${i + h} 0`;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Path d={d} fill={full ? color.tint : color.white} />
      {full && (
        <>
          <Defs><ClipPath id={id}><Path d={d} /></ClipPath></Defs>
          <G clipPath={`url(#${id})`}><Path d={hatch} stroke={color.sun} strokeWidth={2.4} opacity={0.3} /></G>
        </>
      )}
      <Path d={d} fill="none" stroke={red ? color.danger : color.ink} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={dash} strokeDashoffset={(round ? quarter : 0) / 2 - space / 2} />
    </Svg>
  );
}
/** Düğmenin ardına serilir, boyunu kendi ölçer. Ölçene kadar düz kenar durur ki düğme çıplak görünmesin */
export function HalkaBack(p: Look) {
  const [box, setBox] = useState<{ w: number; h: number }>();
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => setBox({ w: layout.width, h: layout.height });
  return (
    <View pointerEvents="none" onLayout={measure} style={[StyleSheet.absoluteFill, styles.back, !box && { borderRadius: 40, borderWidth: p.stroke ?? 3, borderColor: p.red ? color.danger : color.ink, backgroundColor: p.full ? color.tint : color.white }]}>
      {box && <Halka {...box} {...p} />}
    </View>
  );
}
/** Satırın başındaki simge, ince halkanın içinde */
export const HalkaMark = ({ children, size = 42 }: { children: ReactNode; size?: number }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={StyleSheet.absoluteFill}><Halka w={size} h={size} stroke={2} gap={2.2} /></View>
    <View>{children}</View>
  </View>
);
const styles = StyleSheet.create({ back: { zIndex: -1 } });
