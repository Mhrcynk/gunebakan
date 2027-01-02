import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { countIn, goalOf, nextIn, type Chain } from '@/lib/chains';
import type { Day } from '@/lib/calendar';
import { penWidth, ringArt } from '@/lib/arcs';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Light } from './Light';
import { Rays } from './Rays';
import { RingShape } from './Ring';
import { Txt } from './ui';

/** Haftanın halkası, ortasında kişinin resmi. tint: kişinin rengi (SEATS) */
export function FaceRing({ chain, week, today, pic, size, rays, tint = color.dolgu }: { chain: Chain; week: Day; today: Day; /** Boşsa yalnızca halka */ pic?: string; size: number; /** Bu halkaya ışın gönderildi */ rays?: boolean; tint?: string }) {
  const r = size * (rays ? 0.33 : 0.43);
  const pen = Math.min(penWidth(r), size * 0.085);
  const face = Math.round((r - pen) * 1.72);
  const [n, goal] = [Math.min(countIn(chain, week), goalOf(chain, week)), goalOf(chain, week)];
  const art = ringArt(size / 2, size / 2, r, n, goal, nextIn(chain, week, today), true, 0, pen);
  const line = { fill: 'none', strokeWidth: pen, strokeLinecap: 'round' as const };
  return (
    <View style={{ width: size, height: size }}>
      {goal > 0 && art.lit !== '' && <Light size={size} blur={Math.max(3, size * 0.06)}><Path d={art.lit} stroke={tint} {...line} /></Light>}
      <Svg aria-hidden width={size} height={size}>
        {rays && <Rays cx={size / 2} cy={size / 2} r={r} tint={tint} />}
        {goal ? (
          <>
            {art.rest !== '' && <Path d={art.rest} stroke={color.template} {...line} />}
            {art.next !== '' && <Path d={art.next} stroke={tint} strokeOpacity={0.38} {...line} />}
            {art.lit !== '' && <Path d={art.lit} stroke={tint} {...line} />}
          </>
        ) : <RingShape cx={size / 2} cy={size / 2} r={r} n={0} goal={0} />}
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
      <Svg aria-hidden width={size} height={size} style={{ position: 'absolute' }}>
        {label ? (
          <RingShape cx={c} cy={c} r={size * 0.42} n={0} goal={4} />
        ) : (
          <>
            <Circle cx={c} cy={c} r={r} fill={color.kutu} stroke={color.faint} strokeWidth={2} strokeDasharray="5 5" />
            <Path d={`M${c - arm} ${c}H${c + arm}M${c} ${c - arm}V${c + arm}`} stroke={color.mute} strokeWidth={Math.max(2.4, r * 0.09)} strokeLinecap="round" />
          </>
        )}
      </Svg>
      {!!label && <Txt style={{ fontFamily: font.heavy, fontSize: 18 }}>{label}</Txt>}
    </View>
  );
}
