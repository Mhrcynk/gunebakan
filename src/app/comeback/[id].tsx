import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import Svg, { Path } from 'react-native-svg';

import { RingShape } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Button, Card, Txt } from '@/components/ui';
import { dateOf, formatDayLong, mondayOf, WEEK, weekday } from '@/lib/calendar';
import { countIn, goalOf, lastDay } from '@/lib/chains';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

export default function Comeback() {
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
  const back = (mark: 1 | 2) => () => {
    seen();
    const r = markDay(chain.id, mark);
    router.replace({ pathname: r.closes ? '/closing/[id]' : '/day/[id]', params: { id: chain.id, play: String(r.index), comeback: '1' } });
  };
  const rings = [week - 2 * WEEK, week - WEEK, week];
  return (
    <Screen
      footer={
        <>
          {chain.tiny ? <Button title={`Küçük haliyle dön: ${chain.tiny}`} onPress={back(2)} /> : null}
          <Button title="Bugün tamamını yaptım" look={chain.tiny ? 'outline' : 'solid'} onPress={back(1)} />
          <Button title="Bugün değil" look="text" onPress={() => (seen(), router.dismissTo('/'))} />
        </>
      }
    >
      <Svg width="100%" height={140} viewBox="0 0 342 140" accessibilityLabel="Son üç haftanın halkaları">
        <Path d="M99 84H121M215 84H243" stroke={color.template} strokeWidth={4} strokeLinecap="round" />
        {rings.map((w, i) => (
          <RingShape key={w} cx={[52, 168, 290][i]} cy={84} r={42} n={countIn(chain, w)} goal={goalOf(chain, w)} num={dateOf(w)} seed={i + 2} templateWidth={3} />
        ))}
      </Svg>
      <Txt kind="display" accessibilityRole="header" style={{ marginTop: 22 }}>Sıradaki halka seni bekliyor</Txt>
      <Txt style={{ marginTop: 10, fontSize: 18, lineHeight: 25 }}>
        {chain.name} için son işaretin {formatDayLong(last)}. {half ? 'O hafta yarım kaldı, öyle kalsın. ' : ''}
        {hope}
      </Txt>
      {!!chain.why && (
        <Card style={{ marginTop: 20 }}>
          <Txt kind="note" style={{ color: '#5F5644' }}>Başlarken kendine yazmıştın</Txt>
          <Txt kind="strong" style={{ marginTop: 4 }}>{chain.why}</Txt>
        </Card>
      )}
    </Screen>
  );
}
