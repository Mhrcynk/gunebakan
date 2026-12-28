import { View } from 'react-native';

import { Day, mondayOf, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf } from '@/lib/chains';
import { shortName } from '@/lib/measure';
import { font } from '@/theme';
import { Ring } from './Ring';
import { Txt } from './ui';

/** Süren zincirlerin bu haftaki halkaları yan yana */
export function WeekRings({ chains, today }: { chains: Chain[]; today: Day }) {
  const week = mondayOf(today);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {chains.map((c, i) => (
        <View key={c.id} accessible accessibilityLabel={`${c.name}, ${countIn(c, week)} gün`} style={{ width: 80, alignItems: 'center' }}>
          <Ring size={80} n={countIn(c, week)} goal={goalOf(c, week)} days={daysIn(c, week)} seed={i + 3} hot={!!c.days[toISO(today)]} />
          <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 15 }}>{shortName(c.name)}</Txt>
          <Txt kind="note">{countIn(c, week)} gün</Txt>
        </View>
      ))}
    </View>
  );
}
