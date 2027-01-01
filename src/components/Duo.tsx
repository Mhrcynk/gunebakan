import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { daysIn, countIn, goalOf, nextIn, type Chain } from '@/lib/chains';
import type { Day } from '@/lib/calendar';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Rays } from './Rays';
import { RingShape } from './Ring';
import { Txt } from './ui';

/** Haftanın halkası, ortasında kişinin resmi */
export function FaceRing({ chain, week, today, pic, size, rays }: { chain: Chain; week: Day; today: Day; /** Boşsa yalnızca halka */ pic?: string; size: number; /** Bu halkaya ışın gönderildi */ rays?: boolean }) {
  const r = size * (rays ? 0.32 : 0.4);
  const face = Math.round(r * 1.46);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {rays && <Rays cx={size / 2} cy={size / 2} r={r} />}
        <RingShape cx={size / 2} cy={size / 2} r={r} n={Math.min(countIn(chain, week), goalOf(chain, week))} goal={goalOf(chain, week)} days={daysIn(chain, week)} seed={chain.name.length + 3} bare next={nextIn(chain, week, today)} templateWidth={r < 34 ? 2 : 3} />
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
            <Circle cx={c} cy={c} r={r} fill={color.kutu} stroke={color.template} strokeWidth={2.2} strokeDasharray="5 5" />
            <Path d={`M${c - arm} ${c}H${c + arm}M${c} ${c - arm}V${c + arm}`} stroke={color.mute} strokeWidth={Math.max(2.4, r * 0.09)} strokeLinecap="round" />
          </>
        )}
      </Svg>
      {!!label && <Txt style={{ fontFamily: font.heavy, fontSize: 19 }}>{label}</Txt>}
    </View>
  );
}
