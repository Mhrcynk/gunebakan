import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { dateOf, DAY, Day, DAYS_SHORT, formatDayLong } from '@/lib/calendar';
import { Chain, daySoFar } from '@/lib/chains';
import { color, font } from '@/theme';
import { Press } from './motion';
import { RingShape } from './Ring';
import { Txt } from './ui';

const LANE = 62;

type Props = { chains: Chain[]; week: Day; today: Day; width: number; /** Açık olan geçmiş gün */ picked: Day | null; onDay: (day: Day) => void };

/** Ana ekranın başı: bu haftanın günleri tek bir zincir. Bir kısmı yapılan gün yarım, hepsi yapılan gün dolu halkadır. Çizgi iki yandan ekrandan çıkar. Bugün ve geçmiş günler düğmedir. */
export function WeekChain({ chains, week, today, width, picked, onDay }: Props) {
  const cell = (width - 24) / 7;
  const x = (i: number) => 12 + cell * (i + 0.5);
  const cy = LANE / 2;
  const days = Array.from({ length: 7 }, (_, i) => week + i * DAY);
  const count = (d: Day) => daySoFar(chains, d);
  const radius = (d: Day) => Math.min(d === today ? 21 : 16, cell * (d === today ? 0.42 : 0.32));
  const edge = (i: number) => radius(days[i]) + (days[i] === today ? 8 : 5);
  const at = picked === null ? -1 : days.indexOf(picked);
  return (
    <View>
      {at >= 0 && <View style={{ position: 'absolute', left: 13 + cell * at, width: cell - 2, top: -5, bottom: -2, borderRadius: 18, backgroundColor: color.tint }} />}
      <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
        {days.map((d, i) => (
          <Txt key={d} kind="note" maxFontSizeMultiplier={1.1} style={{ width: cell, textAlign: 'center', ...((d === today || d === picked) && { fontFamily: font.heavy, color: color.ink }) }}>{DAYS_SHORT[i]}</Txt>
        ))}
      </View>
      <View><Svg width={width} height={LANE}>
        {days.map((d, i) => (
          <Path key={d} d={`M${i ? x(i - 1) + edge(i - 1) : 0} ${cy}H${x(i) - edge(i)}`} stroke={d <= today ? color.ink : color.faint} strokeWidth={d <= today ? 2.8 : 2} strokeLinecap="round" />
        ))}
        <Path d={`M${x(6) + edge(6)} ${cy}H${width}`} stroke={color.faint} strokeWidth={2} strokeLinecap="round" />
        {days.map((d, i) => (
          <RingShape key={d} bare cx={x(i)} cy={cy} r={radius(d)} n={count(d)} goal={2} num={dateOf(d)} seed={i + 21} dim={d > today} halo={d === today} />
        ))}
      </Svg></View>
      <View style={{ position: 'absolute', left: 12, right: 12, top: -5, bottom: -2, flexDirection: 'row' }}>
        {days.map((d) => (
          <Press
            key={d}
            disabled={d > today}
            accessibilityRole="button"
            accessibilityState={{ selected: d === (picked ?? today), disabled: d > today }}
            accessibilityLabel={`${formatDayLong(d)}${d === today ? ', bugün' : ''}: ${d > today ? 'henüz gelmedi' : ['boş', 'bir kısmı tamam', 'hepsi tamam'][count(d)]}`}
            onPress={() => onDay(d)}
            style={{ flex: 1 }}
          >
            {null}
          </Press>
        ))}
      </View>
    </View>
  );
}
