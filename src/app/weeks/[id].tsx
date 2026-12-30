import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { withChain } from '@/components/Gone';
import { AimCard, DoneList } from '@/components/Aim';
import { GroupShape } from '@/components/GroupRing';
import { Screen } from '@/components/Screen';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { aimState } from '@/lib/aim';
import { dateOf, formatWeek, mondayOf, monthOf, MONTHS } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { partsOf, sharedWeeks, sinceWeek, weeksOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

/** İlk açılışta gösterilen hafta */
const SOME = 12;
const COLUMNS = 3;

/** Birlikte geçen haftalar: grup halkaları birbirine bağlanır, en yenisi sonda */
function Weeks() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [all, setAll] = useState(false);
  const g = chain && together.withOthers(chain);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Zincir artık tek yürüyorsa beklenecek bir şey yoktur
  if (chain && !chain.ortak?.kod) return <Redirect href={{ pathname: '/together/[id]', params: { id } }} />;
  if (!chain || !g)
    return (
      <Screen>
        <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
        <Txt accessibilityLiveRegion="polite">Haftalarınız geliyor…</Txt>
      </Screen>
    );
  const every = weeksOf(chain, g, today);
  const weeks = all ? every : every.slice(-SOME);
  const done = sharedWeeks(chain, g, today);
  const current = mondayOf(today);
  const w = Math.min(width, 430) - 48;
  const cell = w / COLUMNS;
  const r = Math.min(40, cell * 0.33);
  const tall = r * 2 + 48;
  // Yılan gibi dolanır: çift satır soldan sağa, tek satır sağdan sola
  const at = (i: number) => {
    const row = Math.floor(i / COLUMNS);
    const col = row % 2 ? COLUMNS - 1 - (i % COLUMNS) : i % COLUMNS;
    return { x: cell * (col + 0.5), y: tall * row + r + 8 };
  };
  const spots = weeks.map((_, i) => at(i));
  const s = aimState(chain, g, today);
  const height = tall * Math.ceil(weeks.length / COLUMNS);
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(`${chain.name}, birlikte`, width - 48, 34)}>{chain.name}, birlikte</Txt>
      <Txt kind="note" style={{ marginBottom: 12 }}>{every.length ? sinceWeek(every[0]) : ''}{every.length > 1 ? `, ${every.length} hafta` : ''}</Txt>
      {s && <View style={{ marginBottom: 18 }}><AimCard chain={chain} g={g} s={s} /></View>}
      {every.length > weeks.length && <Button small look="text" title={`Önceki ${every.length - weeks.length} haftayı göster`} onPress={() => setAll(true)} style={{ alignSelf: 'center', marginBottom: 8 }} />}
      <View style={{ width: w, height, alignSelf: 'center' }}>
        <Svg width={w} height={height} style={{ position: 'absolute' }}>
          <Path d={spots.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')} fill="none" stroke={color.ink} strokeWidth={5} strokeLinejoin="round" />
          {weeks.map((week, i) => <GroupShape key={week} cx={spots[i].x} cy={spots[i].y} r={r} slices={partsOf(chain, together.me, g, week, today)} seed={i + 3} />)}
        </Svg>
        {weeks.map((week, i) => {
          const parts = partsOf(chain, together.me, g, week);
          const n = parts.filter((p) => p.q >= 1).length;
          return (
            <View key={week} accessible accessibilityLabel={`${formatWeek(week)}: ${n === parts.length ? 'hepiniz kapattınız' : `${parts.length} kişiden ${n} kişi kapattı`}`} style={{ position: 'absolute', left: spots[i].x - cell / 2, top: spots[i].y - r, width: cell, height: r * 2 + 34, justifyContent: 'flex-end', alignItems: 'center' }}>
              <Txt style={{ fontSize: 14, lineHeight: 20, backgroundColor: color.white, paddingHorizontal: 5, ...(week === current ? { fontFamily: font.heavy } : { color: color.mute }) }}>{week === current ? 'Bu hafta' : `${dateOf(week)} ${MONTHS[monthOf(week)].slice(0, 3)}`}</Txt>
            </View>
          );
        })}
      </View>
      <Txt kind="strong" style={{ marginTop: 14 }}>{done.length ? `${done.length} haftayı hep birlikte kapattınız.` : 'Hepiniz aynı hafta kapatınca halka boyanır.'}</Txt>
      <DoneList chain={chain} many />
      <Txt kind="note" style={{ marginTop: 18 }}>Birinin kapatamadığı hafta zincirde durur, onun payı yarım kalır. İki hafta hiç işaretlemeyen ara vermiş sayılır, halka onsuz kapanır. Senin zincirin bunlardan etkilenmez.</Txt>
    </Screen>
  );
}

export default withChain(Weeks);
