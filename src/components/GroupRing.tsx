import { ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { hatchStrokes, penWidth, sharePoint, shareStroke, shareTrack } from '@/lib/pencil';
import { color } from '@/theme';
import { Avatar } from './Avatar';
import { EmptySeat } from './Duo';
import { Enter } from './motion';
import { Fresh } from './Ring';

export type Slice = { q: number; /** Sıradaki parçanın payı, dolanın hemen ardında */ next?: number; pic?: string; /** Daha kimse yok: kesikli boş yer */ empty?: boolean };
type ShapeProps = { cx: number; cy: number; r: number; slices: Slice[]; seed?: number; /** Paylar sırayla çizilir, sonra içi boyanır */ play?: boolean };
/** Paylar bu aralıkla çizilir, milisaniye */
const STEP = 340;
export const playTime = (n: number) => n * STEP + 1500;

/** Grubun halkası: kişi sayısı kadar pay. Pay kişinin kendi günleriyle dolar, sıradaki parçası kendi halkandaki gibi turuncudur. Herkes kapatınca içi boyanır */
export function GroupShape({ cx, cy, r, slices, seed = 4, play }: ShapeProps) {
  const full = slices.length > 1 && slices.every((s) => s.q >= 1);
  const after = slices.length * STEP;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={color.kutu} fillOpacity={full ? 0 : 1} />
      {full && !play && <Circle cx={cx} cy={cy} r={r} fill={color.dolgu} />}
      {full && hatchStrokes(cx, cy, r, seed).map((h, i) => (play ? <Fresh key={i} stroke={h} delay={after + i * 700} duration={i ? 500 : 800} /> : <Path key={i} d={h.d} fill="none" stroke={color[h.color]} strokeWidth={h.width} strokeOpacity={h.opacity} strokeLinecap="round" strokeLinejoin="round" />))}
      {slices.map((s, k) => {
        const end = s.q > 0 ? Math.max(s.q, 0.12) : 0;
        const ahead = s.next && s.q < 1 ? Math.min(1, end + Math.max(s.next, 0.12)) : end;
        // Güneşin köşesindeki küçük halkada paylar uzaktan da seçilsin
        const bold = r > 15 && r < 34 ? 1.5 : 1;
        const pens = [...(ahead > end ? [shareStroke(cx, cy, r, k, slices.length, end, ahead, seed + 1, true)] : []), ...(end ? [shareStroke(cx, cy, r, k, slices.length, 0, end, seed)] : [])];
        return (
          <G key={k}>
            {s.q < 1 && <Path d={shareTrack(cx, cy, r, k, slices.length)} fill="none" stroke={color.template} strokeWidth={r < 16 ? 1.6 : r < 34 ? 2 : 3} strokeLinecap="round" />}
            {pens.map((pen, i) => (play ? <Fresh key={i} stroke={pen} delay={k * STEP} duration={420} /> : <Path key={i} d={pen.d} fill="none" stroke={color[pen.color]} strokeWidth={pen.width * bold} strokeOpacity={pen.opacity} strokeLinecap="round" strokeLinejoin="round" />))}
          </G>
        );
      })}
    </G>
  );
}

type Props = { r: number; slices: Slice[]; /** Çevredeki resimlerin çapı, 0 ise resim yok */ face?: number; seed?: number; /** Kum zeminde resimlerin beyaz kenarı olur */ edged?: boolean; children?: ReactNode; play?: boolean; label?: string };
/** Ölçüsü halkanın ve çevresindeki resimlerin sığacağı kadar */
export const groupSize = (r: number, face = 0) => 2 * (r + penWidth(r) + (face ? face + 12 : 2));
export function GroupRing({ r, slices, face = 0, seed, edged, children, play, label }: Props) {
  const still = useReducedMotion();
  const size = groupSize(r, face);
  const c = size / 2;
  const live = play && !still;
  // Çizim bitince zemin de dolar
  const [painted, setPainted] = useState(!live);
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => setPainted(true), playTime(slices.length));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const around = r + penWidth(r) / 2 + 8 + face / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <GroupShape cx={c} cy={c} r={r} slices={slices} seed={seed} play={live && !painted} />
      </Svg>
      {face > 0 && slices.map((s, k) => {
        if (s.pic === undefined && !s.empty) return null;
        const [x, y] = sharePoint(c, c, around, k, slices.length);
        if (s.empty) return <View key={k} style={{ position: 'absolute', left: x - face * 0.6, top: y - face * 0.6 }}><EmptySeat size={face * 1.2} /></View>;
        const edge = edged ? 3 : 0;
        const pic = <View style={{ borderRadius: face, borderWidth: edge, borderColor: color.white }}><Avatar pic={s.pic ?? ''} size={face} /></View>;
        return <View key={k} style={{ position: 'absolute', left: x - face / 2 - edge, top: y - face / 2 - edge }}>{live ? <Enter delay={k * STEP} y={6}>{pic}</Enter> : pic}</View>;
      })}
      {children}
    </View>
  );
}
