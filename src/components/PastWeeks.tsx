import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { formatDayShort, formatWeek, mondayOf, yearOf } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { Group, partsOf, sharedWeeks, weeksOf } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { GroupShape } from './GroupRing';
import { Button, Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

const COLUMNS = 3;
/** Açılışta son altı hafta görünür */
const SOME = 6;

/** Birlikte geçen haftalar: her hafta bir grup halkası, birbirine zincir gibi bağlı */
export function PastWeeks({ chain, g }: { chain: Chain; g: Group }) {
  const { today, together } = useStore();
  const { width } = useStage();
  const [all, setAll] = useState(false);
  const every = weeksOf(chain, g, today);
  const weeks = all ? every : every.slice(-SOME);
  const done = sharedWeeks(chain, g, today);
  const current = mondayOf(today);
  const w = Math.min(width, 430) - 48;
  const cell = w / COLUMNS;
  const r = Math.min(40, cell * 0.33);
  const tall = r * 2 + 48;
  const spots = weeks.map((_, i) => ({ x: cell * ((i % COLUMNS) + 0.5), y: tall * Math.floor(i / COLUMNS) + r + 8 }));
  const rows = Math.ceil(weeks.length / COLUMNS);
  const height = tall * rows;
  // Her satır soldan sağa okunur. Zincir kenardan çıkar, alt satırın başından girer (ana ekrandaki hafta gibi)
  const last = spots[spots.length - 1];
  const line = Array.from({ length: rows }, (_, row) => `M${row || every.length > weeks.length ? 0 : spots[0].x} ${tall * row + r + 8}H${row < rows - 1 ? w : last.x}`).join('');
  if (!every.length) return null;
  return (
    <View style={{ marginTop: 28 }}>
      <Txt kind="label" accessibilityRole="header">{iki('Geçen haftalarınız', 'Your past weeks')}</Txt>
      <Txt kind="note" style={{ marginBottom: 12 }}>{done.length ? iki(`${done.length} haftayı hep birlikte kapattınız`, `You closed ${cogul(done.length, 'week')} all together`) : iki('Hepiniz aynı hafta kapatınca halka bütünüyle yanar', 'The whole ring lights up when you all close the same week')}</Txt>
      {every.length > weeks.length && <Button small look="text" title={iki(`Önceki ${every.length - weeks.length} haftayı göster`, `Show the previous ${cogul(every.length - weeks.length, 'week')}`)} onPress={() => setAll(true)} style={{ alignSelf: 'center', marginBottom: 8 }} />}
      <View style={{ width: w, height, alignSelf: 'center' }}>
        <Svg aria-hidden width={w} height={height} style={{ position: 'absolute' }}>
          <Path d={line} fill="none" stroke={color.template} strokeWidth={4} strokeLinejoin="round" />
          {spots.map((p, i) => <Circle key={`z${i}`} cx={p.x} cy={p.y} r={r + 8} fill={color.white} />)}
          {weeks.map((week, i) => <GroupShape key={week} cx={spots[i].x} cy={spots[i].y} r={r} slices={partsOf(chain, together.me, g, week, today)} />)}
        </Svg>
        {weeks.map((week, i) => {
          const parts = partsOf(chain, together.me, g, week);
          const n = parts.filter((p) => p.q >= 1).length;
          return (
            <View key={week} accessible accessibilityLabel={`${formatWeek(week)}: ${!parts.length ? iki('hepiniz izinliydiniz', 'you were all off') : n === parts.length ? iki('hepiniz kapattınız', 'you all closed it') : iki(`${parts.length} kişiden ${n} kişi kapattı`, `${n} of ${parts.length} people closed it`)}`} style={{ position: 'absolute', left: spots[i].x - cell / 2, top: spots[i].y - r, width: cell, height: r * 2 + 36, justifyContent: 'flex-end', alignItems: 'center' }}>
              <Txt style={{ fontSize: 14, lineHeight: 20, backgroundColor: color.white, paddingHorizontal: 4, ...(week === current ? { fontFamily: font.heavy } : { color: color.mute }) }}>{week === current ? iki('Bu hafta', 'This week') : `${formatDayShort(week)}${yearOf(week) === yearOf(today) ? '' : ` ’${String(yearOf(week)).slice(2)}`}`}</Txt>
            </View>
          );
        })}
      </View>
      <Txt kind="note" style={{ marginTop: 6 }}>{iki('Birinin kapatamadığı hafta zincirde durur, onun payı yarım kalır. İki hafta hiç işaretlemeyen ara vermiş sayılır, halka onsuz kapanır. Senin zincirin bunlardan etkilenmez.', 'A week someone couldn’t close stays in the chain with their share unfilled. Someone who marks nothing for two weeks counts as taking a break, and the ring closes without them. Your own chain isn’t affected.')}</Txt>
    </View>
  );
}
