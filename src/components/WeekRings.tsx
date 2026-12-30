import { View } from 'react-native';

import { Day, mondayOf, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf } from '@/lib/chains';
import { font } from '@/theme';
import { Ring } from './Ring';
import { Txt } from './ui';

/** Süren zincirlerin bu haftaki halkaları yan yana */
export function WeekRings({ chains, today }: { chains: Chain[]; today: Day }) {
  const week = mondayOf(today);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 12 }}>
      {chains.map((c, i) => (
        <View key={c.id} accessible accessibilityLabel={`${c.name}, ${countIn(c, week)} gün`} style={{ width: 80, alignItems: 'center' }}>
          <Ring size={80} n={countIn(c, week)} goal={goalOf(c, week)} days={daysIn(c, week)} seed={i + 3} hot={!!c.days[toISO(today)]} />
          <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 13.5, lineHeight: 18, textAlign: 'center' }}>{c.name}</Txt>
          <Txt kind="note">{countIn(c, week)} gün</Txt>
        </View>
      ))}
    </View>
  );
}
