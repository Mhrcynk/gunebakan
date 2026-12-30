import { router, useLocalSearchParams } from 'expo-router';

import { withChain } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { WeekRings } from '@/components/WeekRings';
import { formatWeek, mondayOf } from '@/lib/calendar';
import { countIn, isLive, isWaiting } from '@/lib/chains';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

function Sunday() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, today, dispatch } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today) && !isWaiting(c, today));
  const n = countIn(chain, week);
  const leave = () => (dispatch({ type: 'sawSunday', today }), router.dismissTo('/'));
  return (
    <Screen
      footer={
        <>
          <Button title="Tamam" onPress={leave} />
          <Button title="Zinciri düzenle" look="text" onPress={() => (dispatch({ type: 'sawSunday', today }), router.replace({ pathname: '/edit/[id]', params: { id: chain.id } }))} />
        </>
      }
    >
      <Txt kind="display" accessibilityRole="header">Hafta batıyor</Txt>
      <Txt style={{ color: color.mute, marginTop: 4, marginBottom: 14 }}>{formatWeek(week)}</Txt>
      <WeekRings chains={live} today={today} />
      <Txt kind="strong" style={{ marginTop: 24, marginBottom: 4, fontSize: 19, lineHeight: 26 }}>
        {chain.name} {n ? `${n} günde kaldı` : 'bu hafta boş kaldı'}, öyle kalsın.
      </Txt>
      <Txt>Yarın yeni halka başlıyor.</Txt>
    </Screen>
  );
}

export default withChain(Sunday);
