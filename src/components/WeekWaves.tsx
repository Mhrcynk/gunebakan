import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { dalgaDizisi } from '../../ortak/dalga';
import { formatDay, toDay } from '@/lib/calendar';
import { color, font } from '@/theme';
import { Light } from './Light';
import { Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

const TALL = 120;
/** Haftaların dalgaları yan yana: boyu o hafta gelen istek. Sigarayı Bırak'ta aynısı (haftaDalgasi) */
export function WeekWaves({ width, weeks }: { width: number; weeks: { hafta: string; n: number }[] }) {
  const w = dalgaDizisi(weeks.map((x) => x.n), width, TALL);
  const last = weeks.length - 1;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={iki(`Son ${weeks.length} haftada gelen dalgalar: ${weeks.map((x) => x.n).join(', ')}`, `Waves in the last ${cogul(weeks.length, 'week')}: ${weeks.map((x) => x.n).join(', ')}`)}>
      <View style={{ flexDirection: 'row' }}>
        {weeks.map((x, i) => <Txt key={x.hafta} maxFontSizeMultiplier={1.1} style={{ width: width / weeks.length, textAlign: 'center', fontFamily: font.heavy, fontSize: 14, lineHeight: 20, color: i === last ? color.ink : color.mute }}>{String(x.n)}</Txt>)}
      </View>
      <View>
        <Light width={width} height={TALL} blur={9} strength={0.6}><Path d={w.cizgi} fill="none" stroke={color.dolgu} strokeWidth={7} strokeLinejoin="round" /></Light>
        <Svg aria-hidden width={width} height={TALL}><Path d={w.cizgi} fill="none" stroke={color.dolgu} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Txt kind="note">{iki(`${formatDay(toDay(weeks[0].hafta))} haftası`, `week of ${formatDay(toDay(weeks[0].hafta))}`)}</Txt>
        <Txt kind="note">{iki('bu hafta', 'this week')}</Txt>
      </View>
    </View>
  );
}
