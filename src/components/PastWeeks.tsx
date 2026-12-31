import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { dateOf, formatWeek, mondayOf, monthOf, MONTHS, yearOf } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { Group, partsOf, sharedWeeks, weeksOf } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { GroupShape } from './GroupRing';
import { Button, Txt } from './ui';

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
    <View style={{ marginTop: 26 }}>
      <Txt kind="label" accessibilityRole="header">Geçen haftalarınız</Txt>
      <Txt kind="note" style={{ marginBottom: 12 }}>{done.length ? `${done.length} haftayı hep birlikte kapattınız` : 'Hepiniz aynı hafta kapatınca halka boyanır'}</Txt>
      {every.length > weeks.length && <Button small look="text" title={`Önceki ${every.length - weeks.length} haftayı göster`} onPress={() => setAll(true)} style={{ alignSelf: 'center', marginBottom: 8 }} />}
      <View style={{ width: w, height, alignSelf: 'center' }}>
        <Svg width={w} height={height} style={{ position: 'absolute' }}>
          <Path d={line} fill="none" stroke={color.ink} strokeWidth={5} strokeLinejoin="round" />
          {weeks.map((week, i) => <GroupShape key={week} cx={spots[i].x} cy={spots[i].y} r={r} slices={partsOf(chain, together.me, g, week, today)} seed={i + 3} />)}
        </Svg>
        {weeks.map((week, i) => {
          const parts = partsOf(chain, together.me, g, week);
          const n = parts.filter((p) => p.q >= 1).length;
          return (
            <View key={week} accessible accessibilityLabel={`${formatWeek(week)}: ${!parts.length ? 'hepiniz izinliydiniz' : n === parts.length ? 'hepiniz kapattınız' : `${parts.length} kişiden ${n} kişi kapattı`}`} style={{ position: 'absolute', left: spots[i].x - cell / 2, top: spots[i].y - r, width: cell, height: r * 2 + 34, justifyContent: 'flex-end', alignItems: 'center' }}>
              <Txt style={{ fontSize: 14, lineHeight: 20, backgroundColor: color.white, paddingHorizontal: 5, ...(week === current ? { fontFamily: font.heavy } : { color: color.mute }) }}>{week === current ? 'Bu hafta' : `${dateOf(week)} ${MONTHS[monthOf(week)].slice(0, 3)}${yearOf(week) === yearOf(today) ? '' : ` ’${String(yearOf(week)).slice(2)}`}`}</Txt>
            </View>
          );
        })}
      </View>
      <Txt kind="note" style={{ marginTop: 6 }}>Birinin kapatamadığı hafta zincirde durur, onun payı yarım kalır. İki hafta hiç işaretlemeyen ara vermiş sayılır, halka onsuz kapanır. Senin zincirin bunlardan etkilenmez.</Txt>
    </View>
  );
}
