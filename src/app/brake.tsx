import { router } from 'expo-router';

import { Screen } from '@/components/Screen';
import { Button, Card, Txt } from '@/components/ui';
import { WeekRings } from '@/components/WeekRings';
import { formatDayLong, mondayOf } from '@/lib/calendar';
import { endOf, isLive, lastDayOf } from '@/lib/chains';
import { useStore } from '@/state/store';
import { color } from '@/theme';

const WORD = ['', '', '', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz'];

/** Üç zincirden sonra bir kez sorar, engellemez */
export default function Brake() {
  const { state, today } = useStore();
  const live = state.chains.filter((c) => isLive(c, today));
  const soon = live.filter((c) => c.weeks).sort((a, b) => endOf(a) - endOf(b))[0];
  return (
    <Screen
      footer={
        <>
          <Button title="Şimdilik bekleyeyim" onPress={() => router.back()} />
          <Button title="Yine de ekle" look="outline" onPress={() => router.replace('/new')} />
        </>
      }
    >
      <Txt kind="display" accessibilityRole="header">Önce bunlar otursun mu?</Txt>
      <Txt style={{ marginTop: 10, marginBottom: 20 }}>{WORD[live.length] ?? live.length} zincirin var. Hepsini birden taşımak zor olabilir.</Txt>
      <WeekRings chains={live} week={mondayOf(today)} />
      {soon && (
        <Card style={{ marginTop: 24 }}>
          <Txt kind="strong">{soon.name} {formatDayLong(lastDayOf(soon))} bitiyor.</Txt>
          <Txt style={{ marginTop: 4, color: color.mute }}>Ertesi pazartesi yeni bir zincir için güzel bir gün.</Txt>
        </Card>
      )}
    </Screen>
  );
}
