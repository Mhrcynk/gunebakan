import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import Svg, { Path } from 'react-native-svg';

import { withChain } from '@/components/Gone';
import { OwnLine } from '@/components/OwnLine';
import { RingShape } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Button, Card, Txt } from '@/components/ui';
import { dateOf, formatDayLong, mondayOf, WEEK, weekday } from '@/lib/calendar';
import { countIn, doneToday, daysIn, goalOf, lastDay, lineFor } from '@/lib/chains';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

function Comeback() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch, markDay } = useStore();
  const live = useChain(id);
  // İşaretlenince metin değişmesin diye ekrana girildiği andaki hâli gösterilir
  const [chain] = useState(live);
  if (!chain) return null;
  const week = mondayOf(today);
  const last = lastDay(chain, today) ?? today;
  const lastWeek = mondayOf(last);
  const half = lastWeek < week && countIn(chain, lastWeek) < goalOf(chain, lastWeek);
  const need = goalOf(chain, week) - countIn(chain, week);
  const left = 7 - weekday(today);
  const hope =
    left > need ? `Bu halka hâlâ kapanabilir: pazara kadar ${left} gün var, ${need} gün yeter.` : left === need ? `Bu halka hâlâ kapanabilir: pazara kadar tam ${left} gün var.` : 'Bu halka yarım kalabilir, olsun. Zincir dönünce sürer.';
  const seen = () => dispatch({ type: 'sawComeback', id: chain.id, today });
  const back = () => {
    seen();
    const r = markDay(chain.id, 1);
    router.replace({ pathname: r.closes ? '/closing/[id]' : '/day/[id]', params: { id: chain.id, play: String(r.index), comeback: '1' } });
  };
  const rings = [week - 2 * WEEK, week - WEEK, week];
  return (
    <Screen
      footer={
        <>
          <Button title={doneToday(chain)} onPress={back} />
          <Button title="Bugün değil" look="text" onPress={() => (seen(), router.dismissTo('/'))} />
        </>
      }
    >
      <Svg width="100%" height={140} viewBox="0 0 342 140" accessibilityLabel="Son üç haftanın halkaları">
        <Path d="M99 84H121M215 84H243" stroke={color.template} strokeWidth={4} strokeLinecap="round" />
        {rings.map((w, i) => (
          <RingShape key={w} cx={[52, 168, 290][i]} cy={84} r={42} n={countIn(chain, w)} goal={goalOf(chain, w)} days={daysIn(chain, w)} num={dateOf(w)} seed={i + 2} templateWidth={3} />
        ))}
      </Svg>
      <Txt kind="display" accessibilityRole="header" style={{ marginTop: 22 }}>Sıradaki halka seni bekliyor</Txt>
      <Txt style={{ marginTop: 10, fontSize: 17, lineHeight: 25 }}>
        {chain.name} için son işaretin {formatDayLong(last)}. {half ? 'O hafta yarım kaldı, öyle kalsın. ' : ''}
        {hope}
      </Txt>
      <OwnLine text={lineFor(chain, today)} style={{ marginTop: 20 }} />
      {!!chain.why && (
        <Card style={{ marginTop: 20 }}>
          <Txt kind="note" style={{ color: color.mute }}>Başlarken kendine yazmıştın</Txt>
          <Txt kind="strong" style={{ marginTop: 4 }}>{chain.why}</Txt>
        </Card>
      )}
    </Screen>
  );
}

export default withChain(Comeback);
