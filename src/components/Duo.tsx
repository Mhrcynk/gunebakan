import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { daysIn, countIn, goalOf, type Chain } from '@/lib/chains';
import type { Day } from '@/lib/calendar';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Press } from './motion';
import { RingShape } from './Ring';
import { Txt } from './ui';

/** Haftanın halkası, ortasında kişinin resmi */
export function FaceRing({ chain, week, today, pic, size, hot }: { chain: Chain; week: Day; today: Day; /** Boşsa yalnızca halka */ pic?: string; size: number; hot?: boolean }) {
  const r = size * 0.4;
  const face = Math.round(r * 1.46);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <RingShape cx={size / 2} cy={size / 2} r={r} n={Math.min(countIn(chain, week), goalOf(chain, week))} goal={goalOf(chain, week)} days={daysIn(chain, week)} seed={chain.name.length + 3} bare hot={hot} templateWidth={r < 34 ? 2 : 3} />
      </Svg>
      {pic !== undefined && <View pointerEvents="none" style={{ position: 'absolute', left: (size - face) / 2, top: (size - face) / 2 }}><Avatar pic={pic} size={face} /></View>}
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

/** Ana ekranda güneşin yanında duran arkadaş ya da grup: dokununca birlikte ekranı açılır */
export function FriendBadge({ size, label, onPress, children, style }: { size: number; label: string; onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Press to={0.9} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.white }, style]}>
      {children}
    </Press>
  );
}
