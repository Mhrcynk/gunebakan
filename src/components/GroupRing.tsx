import { ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { penWidth, sharePoint, shareStroke } from '@/lib/arcs';
import { color } from '@/theme';
import { Avatar } from './Avatar';
import { EmptySeat } from './Duo';
import { Light } from './Light';
import { Enter } from './motion';
import { Fresh } from './Ring';

/** Kişilerin ışığı: önce sen (ana renk), sonra arkadaşların. Birlikte ekranlarında herkes hep aynı renktedir */
export const SEATS = [color.dolgu, color.ingilizceBoya, color.kitapBoya, color.gecerBoya, color.sporBoya, color.own];
export type Slice = { q: number; /** Sıradaki parçanın payı, dolanın hemen ardında */ next?: number; pic?: string; /** Daha kimse yok: kesikli boş yer */ empty?: boolean };
type ShapeProps = { cx: number; cy: number; r: number; slices: Slice[]; /** Paylar sırayla yanar, sonra ortası dolar */ play?: boolean; pen?: number; /** Yalnızca yananlar: ışık katmanı */ glow?: boolean };
/** Paylar bu aralıkla yanar, milisaniye */
const STEP = 340;
export const playTime = (n: number) => n * STEP + 900;

/** Grubun halkası: kişi sayısı kadar pay, her pay kişinin renginde ve kendi günleriyle yanar. Sıradaki parçası soluk durur */
export function GroupShape({ cx, cy, r, slices, play, pen = penWidth(r), glow }: ShapeProps) {
  const line = { fill: 'none', strokeWidth: pen, strokeLinecap: 'round' as const };
  return (
    <G>
      {slices.map((s, k) => {
        const end = s.q > 0 ? Math.max(s.q, 0.12) : 0;
        const ahead = s.next && s.q < 1 ? Math.min(1, end + Math.max(s.next, 0.12)) : end;
        const tint = SEATS[k % SEATS.length];
        const lit = end ? shareStroke(cx, cy, r, k, slices.length, 0, end, pen) : null;
        return (
          <G key={k}>
            {!glow && <Path d={shareStroke(cx, cy, r, k, slices.length, 0, 1, pen).d} stroke={color.template} strokeDasharray={s.empty ? `1 ${pen * 1.6}` : undefined} {...line} />}
            {!glow && ahead > end && <Path d={shareStroke(cx, cy, r, k, slices.length, 0, ahead, pen).d} stroke={tint} strokeOpacity={0.38} {...line} />}
            {lit && (play ? <Fresh stroke={lit} tint={tint} delay={k * STEP} duration={420} /> : <Path d={lit.d} stroke={tint} {...line} />)}
          </G>
        );
      })}
    </G>
  );
}

type Props = { r: number; slices: Slice[]; /** Çevredeki resimlerin çapı, 0 ise resim yok */ face?: number; children?: ReactNode; play?: boolean; label?: string };
/** Ölçüsü halkanın ve çevresindeki resimlerin sığacağı kadar */
export const groupSize = (r: number, face = 0) => 2 * (r + penWidth(r) + (face ? face + 12 : 2));
export function GroupRing({ r, slices, face = 0, children, play, label }: Props) {
  const still = useReducedMotion();
  const size = groupSize(r, face);
  const c = size / 2;
  const live = play && !still;
  // Paylar yanınca ışığı da vurur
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
      {painted && <Light size={size} blur={Math.max(4, r * 0.13)}><GroupShape glow cx={c} cy={c} r={r} slices={slices} /></Light>}
      <Svg aria-hidden width={size} height={size} style={{ position: 'absolute' }}>
        {face > 0 && slices.length > 1 && slices.every((s) => s.q >= 1) && painted && <Circle cx={c} cy={c} r={r - penWidth(r)} fill={color.dolgu} fillOpacity={0.14} />}
        <GroupShape cx={c} cy={c} r={r} slices={slices} play={live && !painted} />
      </Svg>
      {face > 0 && slices.map((s, k) => {
        if (s.pic === undefined && !s.empty) return null;
        const [x, y] = sharePoint(c, c, around, k, slices.length);
        if (s.empty) return <View key={k} style={{ position: 'absolute', left: x - face * 0.6, top: y - face * 0.6 }}><EmptySeat size={face * 1.2} /></View>;
        const pic = <Avatar pic={s.pic ?? ''} size={face} />;
        return <View key={k} style={{ position: 'absolute', left: x - face / 2, top: y - face / 2 }}>{live ? <Enter delay={k * STEP} y={6}>{pic}</Enter> : pic}</View>;
      })}
      {children}
    </View>
  );
}
