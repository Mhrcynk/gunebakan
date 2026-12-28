import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { dateOf, DAY, Day, DAYS_SHORT, formatDayLong, toISO } from '@/lib/calendar';
import { Chain, daySoFar } from '@/lib/chains';
import { color, font } from '@/theme';
import { RingShape } from './Ring';
import { Txt } from './ui';

const LANE = 62;

/** Ana ekranın başı: bu haftanın günleri tek bir zincir. Bir kısmı yapılan gün yarım, hepsi yapılan gün dolu halkadır. Çizgi iki yandan ekrandan çıkar. */
export function WeekChain({ chains, week, today, width }: { chains: Chain[]; week: Day; today: Day; width: number }) {
  const cell = (width - 24) / 7;
  const x = (i: number) => 12 + cell * (i + 0.5);
  const cy = LANE / 2;
  const days = Array.from({ length: 7 }, (_, i) => week + i * DAY);
  const count = (d: Day) => daySoFar(chains, d);
  const radius = (d: Day) => Math.min(d === today ? 21 : 16, cell * (d === today ? 0.42 : 0.32));
  const edge = (i: number) => radius(days[i]) + (days[i] === today ? 8 : 5);
  return (
    <View accessible accessibilityLabel={`Bu hafta: ${days.filter((d) => count(d)).map((d) => formatDayLong(d)).join(', ') || 'henüz işaretli gün yok'}`}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
        {days.map((d, i) => (
          <Txt key={d} kind="note" maxFontSizeMultiplier={1.1} style={{ width: cell, textAlign: 'center', ...(d === today && { fontFamily: font.heavy, color: color.ink }) }}>{DAYS_SHORT[i]}</Txt>
        ))}
      </View>
      <Svg width={width} height={LANE}>
        {days.map((d, i) => (
          <Path key={d} d={`M${i ? x(i - 1) + edge(i - 1) : 0} ${cy}H${x(i) - edge(i)}`} stroke={d <= today ? color.ink : color.faint} strokeWidth={d <= today ? 2.8 : 2} strokeLinecap="round" />
        ))}
        <Path d={`M${x(6) + edge(6)} ${cy}H${width}`} stroke={color.faint} strokeWidth={2} strokeLinecap="round" />
        {days.map((d, i) => (
          <RingShape key={d} bare cx={x(i)} cy={cy} r={radius(d)} n={count(d)} goal={2} num={dateOf(d)} seed={i + 21} dim={d > today} halo={d === today} />
        ))}
      </Svg>
    </View>
  );
}
