import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Collapse } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Card, Chips, Txt } from '@/components/ui';
import { WeekRings } from '@/components/WeekRings';
import { formatWeek, mondayOf, WEEK } from '@/lib/calendar';
import { topicOf } from '@/lib/advice';
import { Chain, countIn, isLive, isWaiting } from '@/lib/chains';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

type Reason = 'time' | 'much' | 'forgot' | 'mood';
const advice = (reason: Reason, c: Chain): { text: string; change: boolean } => {
  switch (reason) {
    case 'time':
      return c.tiny ? { text: `Zor günde ${c.tiny} yeter, o da günden sayılır. Yine de çok geliyorsa daha küçüğünü yaz.`, change: true } : { text: 'Zor günler için iki dakikalık küçük bir hali olsun. O da günden sayılır.', change: true };
    case 'much':
      return { text: c.goal > 1 && !topicOf(c.name)?.quit ? `Ölçüyü yarıya indir ya da halkayı ${c.goal - 1} günde kapat. Dört hafta kapanınca yeniden büyütürsün.` : 'Ölçüyü yarıya indir. Dört hafta kapanınca yeniden büyütürsün.', change: true };
    case 'forgot':
      return { text: `Şu an "${c.cue}" ve saat ${c.time}. Her gün kesin yaptığın bir ana bağla.`, change: true };
    case 'mood':
      return c.why ? { text: `Başlarken yazmıştın: "${c.why}" Hâlâ doğruysa yarın en küçüğüyle başla.`, change: false } : { text: 'Yarın yalnızca en küçüğüyle başla. İstek çoğu zaman başladıktan sonra gelir.', change: false };
  }
};

export default function Sunday() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, today, dispatch } = useStore();
  const chain = useChain(id);
  const [reason, setReason] = useState<Reason | null>(null);
  if (!chain) return null;
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today) && !isWaiting(c, today));
  const n = countIn(chain, week);
  const tip = reason && advice(reason, chain);
  const leave = () => (dispatch({ type: 'sawSunday', today }), router.dismissTo('/'));
  return (
    <Screen
      footer={
        <>
          {tip?.change ? (
            <Button title="Değiştireyim" onPress={() => (dispatch({ type: 'sawSunday', today }), router.replace({ pathname: '/edit/[id]', params: { id: chain.id } }))} />
          ) : (
            <Button title="Tamam" onPress={leave} />
          )}
          {tip?.change && <Button title="Böyle kalsın" look="text" onPress={leave} />}
        </>
      }
    >
      <Txt kind="display" accessibilityRole="header">Hafta batıyor</Txt>
      <Txt style={{ color: color.mute, marginTop: 4, marginBottom: 14 }}>{formatWeek(week)}</Txt>
      <WeekRings chains={live} week={week} />
      <Txt kind="strong" style={{ marginTop: 24, marginBottom: 12, fontSize: 21, lineHeight: 27 }}>
        {chain.name} {n ? `${n} günde kaldı` : 'bu hafta boş kaldı'}. Ne zorladı?
      </Txt>
      <Chips<Reason | null> value={reason} onChange={setReason} options={[{ value: 'time', label: 'Vakit yoktu' }, { value: 'much', label: 'Çok geldi' }, { value: 'forgot', label: 'Unuttum' }, { value: 'mood', label: 'İstemedim' }]} />
      <Collapse open={!!tip}>
        <Card style={{ marginTop: 16 }}>
          <Txt kind="note" style={{ color: '#5F5644' }}>{formatWeek(week + WEEK)} için öneri</Txt>
          <Txt kind="strong" style={{ marginTop: 4 }}>{tip?.text}</Txt>
        </Card>
      </Collapse>
    </Screen>
  );
}
