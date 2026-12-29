import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { daysIn, countIn, goalOf, type Chain } from '@/lib/chains';
import type { Day } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { arcsOf, dayStroke, hatchStrokes } from '@/lib/pencil';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Press } from './motion';
import { RingShape } from './Ring';
import { Txt } from './ui';

/** Haftanın halkası, ortasında kişinin resmi */
export function FaceRing({ chain, week, today, pic, size, hot }: { chain: Chain; week: Day; today: Day; pic: string; size: number; hot?: boolean }) {
  const r = size * 0.4;
  const face = Math.round(r * 1.46);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <RingShape cx={size / 2} cy={size / 2} r={r} n={Math.min(countIn(chain, week), goalOf(chain, week))} goal={goalOf(chain, week)} days={daysIn(chain, week)} seed={chain.name.length + 3} bare hot={hot} templateWidth={r < 34 ? 2 : 3} />
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: (size - face) / 2, top: (size - face) / 2 }}><Avatar pic={pic} size={face} /></View>
    </View>
  );
}
/** Arkadaşın gelmesi beklenen boş yer */
export function EmptySeat({ size, label }: { size: number; label?: string }) {
  const c = size / 2;
  const r = size * (label ? 0.29 : 0.4);
  const arm = r * 0.3;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {label ? (
          <RingShape cx={c} cy={c} r={size * 0.4} n={0} goal={4} seed={3} bare templateWidth={3} />
        ) : (
          <>
            <Circle cx={c} cy={c} r={r} fill={color.white} stroke={color.template} strokeWidth={2.2} strokeDasharray="5 5" />
            <Path d={`M${c - arm} ${c}H${c + arm}M${c} ${c - arm}V${c + arm}`} stroke={color.mute} strokeWidth={Math.max(2.4, r * 0.09)} strokeLinecap="round" />
          </>
        )}
      </Svg>
      {!!label && <Txt style={{ fontFamily: font.heavy, fontSize: 19 }}>{label}</Txt>}
    </View>
  );
}

/** Ana ekranda güneşin yanında duran arkadaş: dokununca birlikte ekranı açılır */
export function FriendBadge({ size, label, onPress, children, style }: { size: number; label: string; onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Press to={0.9} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.white }, style]}>
      {children}
    </Press>
  );
}

/** Parça aralarını verilen açılardan en uzağa taşıyan dönüş */
const turnFor = (arcs: number, away: number[]): number => {
  const span = 360 / arcs;
  let best = [0, -1];
  for (let t = 0; t < span; t += 2) {
    const near = Math.min(...away.map((x) => { const d = (((x - t) % span) + span) % span; return Math.min(d, span - d); }));
    if (near > best[1]) best = [t, near];
  }
  return best[0];
};
const AView = Animated.createAnimatedComponent(View);
type Linked = { r: number; a: { goal: number; pic: string }; b: { goal: number; pic: string }; ground?: string; still?: boolean };
/**
 * İki kapalı halka iç içe geçer: üstte b a'nın önünden, altta a b'nin önünden geçer.
 * İki yandan gelip birbirine takılırlar.
 */
export function LinkedRings({ r, a, b, ground = color.sand, still: frozen }: Linked) {
  const calm = useReducedMotion();
  const still = calm || frozen;
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withDelay(250, withTiming(1, { ...TIME.slow, duration: 900 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const gap = r * 1.36;
  const pad = r * 0.2;
  const w = gap + 2 * (r + pad);
  const h = 2 * (r + pad);
  const cy = h / 2;
  const ax = r + pad;
  const bx = ax + gap;
  const shift = r * 1.1;
  const left = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 3), transform: [{ translateX: -shift * (1 - p.value) }] }));
  const right = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 3), transform: [{ translateX: shift * (1 - p.value) }] }));
  const over = useAnimatedStyle(() => ({ opacity: p.value > 0.93 ? 1 : 0 }));
  // Kesişme noktaları: iki halkanın orta çizgisinde, yukarıda ve aşağıda
  const cross = Math.sqrt(r * r - (gap / 2) ** 2);
  const angle = (Math.atan2(gap / 2, cross) * 180) / Math.PI;
  const fill = (cx: number, seed: number) => (
    <Svg width={w} height={h}>
      <Circle cx={cx} cy={cy} r={r} fill={color.tint} />
      {hatchStrokes(cx, cy, r, seed).map((s, i) => <Path key={i} d={s.d} fill="none" stroke={s.color} strokeWidth={s.width} strokeOpacity={s.opacity} strokeLinecap="round" />)}
    </Svg>
  );
  /** Halkanın çizgisi. Parça araları kesişmelere denk gelmesin diye döndürülür. edge: öteki çizgiyi kesen ince boşluk */
  const pen = (cx: number, goal: number, seed: number, side: 1 | -1, edge = false) => {
    const strokes = Array.from({ length: arcsOf(goal) }, (_, i) => dayStroke(cx, cy, r, i, 0, seed, arcsOf(goal)));
    return (
      <G transform={`rotate(${turnFor(arcsOf(goal), side === 1 ? [angle, 180 - angle] : [360 - angle, 180 + angle])} ${cx} ${cy})`}>
        {edge && strokes.map((s, i) => <Path key={`k${i}`} d={s.d} fill="none" stroke={color.tint} strokeWidth={s.width + r * 0.1} strokeLinejoin="round" />)}
        {strokes.map((s, i) => <Path key={i} d={s.d} fill="none" stroke={color.ink} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" />)}
      </G>
    );
  };
  const face = Math.round(r * 0.92);
  const seen = (cx: number, pic: string, side: number) => (
    <View style={{ position: 'absolute', left: cx - face / 2 + side * r * 0.2 - 3, top: cy - face / 2 - 3, borderRadius: face, borderWidth: 3, borderColor: ground }}><Avatar pic={pic} size={face} /></View>
  );
  const box = { position: 'absolute' as const, width: w, height: h };
  // Üstte b, altta a öne geçer: yalnızca kesişmenin çevresi yeniden çizilir
  const cut = Math.round(r * 0.24);
  const front = (y: number, body: React.ReactNode) => {
    const x0 = Math.round(ax + gap / 2 - cut);
    const y0 = Math.round(y - cut);
    return (
      <AView pointerEvents="none" style={[{ position: 'absolute', left: x0, top: y0, width: cut * 2, height: cut * 2, borderRadius: cut, overflow: 'hidden' }, over]}>
        <Svg width={w} height={h} style={{ marginLeft: -x0, marginTop: -y0 }}>{body}</Svg>
      </AView>
    );
  };
  return (
    <View style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel="İç içe geçen iki halka">
      <AView style={[box, left]}>{fill(ax, 5)}</AView>
      <AView style={[box, right]}>{fill(bx, 9)}</AView>
      <AView style={[box, left]}><Svg width={w} height={h}>{pen(ax, a.goal, 5, 1)}</Svg></AView>
      <AView style={[box, right]}><Svg width={w} height={h}>{pen(bx, b.goal, 9, -1)}</Svg></AView>
      {front(cy - cross, pen(bx, b.goal, 9, -1, true))}
      {front(cy + cross, pen(ax, a.goal, 5, 1, true))}
      <AView style={[box, left]}>{seen(ax, a.pic, -1)}</AView>
      <AView style={[box, right]}>{seen(bx, b.pic, 1)}</AView>
    </View>
  );
}
