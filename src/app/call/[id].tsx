import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { PersonRow, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { MOST, seatsOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { useInvite } from '@/state/useInvite';
import { whyNot } from '@/state/together';
import { color } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bu zinciri kimlerle yürüteceksin: listeden seçilir, seçtikçe halkada payları belirir */
function CallFriends() {
  const { id, kisi } = useLocalSearchParams<{ id: string; kisi?: string }>();
  const { today, cloud, together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [picked, setPicked] = useState<string[]>(kisi ? [kisi] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const link = useInvite(chain);
  if (!chain) return null;
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={`${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.`} />;
  const g = together.groupOf(chain);
  const inside = g ? [...g.mates.map((m) => m.uid), ...g.called] : [];
  const list = (together.friends ?? []).filter((f) => !inside.includes(f.uid));
  const chosen = list.filter((f) => picked.includes(f.uid));
  const room = MOST - 1 - inside.length;
  const mine = seatsOf(chain, together.me, g ?? { kod: '', mates: [], called: [], mine: true, since: 0, aim: null, blank: true, did: {} }, mondayOf(today), today);
  const slices = [...mine, ...(g?.called ?? []).map((uid) => ({ q: 0, pic: together.friends?.find((f) => f.uid === uid)?.resim })), ...chosen.map((f) => ({ q: 0, pic: f.resim })), ...(!chosen.length && room > 0 ? [{ q: 0, empty: true }] : [])];
  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await together.call(chain, chosen.map((f) => f.uid));
      router.replace({ pathname: '/together/[id]', params: { id } });
    } catch (e) {
      setError(whyNot(e));
      setBusy(false);
    }
  };
  const small = width < 360;
  const lonely = !!together.friends && !list.length && room > 0;
  return (
    <Screen
      footer={
        list.length > 0 ? (
          <>
            {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
            <Button title={busy ? 'Çağrılıyor' : chosen.length ? `${chosen.length} kişiyi çağır` : 'Kimi çağıracağını seç'} disabled={busy || !chosen.length} onPress={send} />
          </>
        ) : lonely ? (
          <>
            {!!link.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{link.error}</Txt>}
            <Button title={link.busy ? 'Bağlantı hazırlanıyor' : 'Bağlantı gönder'} disabled={link.busy} onPress={() => link.send()} />
          </>
        ) : undefined
      }
    >
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" numberOfLines={2} style={fit(`${chain.name}, kiminle?`, width - 48, 38, 2)}>{chain.name}, kiminle?</Txt>
      <Txt style={{ marginTop: 4 }}>Herkes kendi halkasını kapatır. En çok {MOST} kişi.</Txt>
      <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 4 }}><GroupRing r={small ? 42 : 50} face={small ? 34 : 38} slices={slices} label={`${slices.filter((s) => !('empty' in s)).length} kişilik halka`} /></View>
      {!together.friends && <Txt style={{ color: color.mute }}>Arkadaşların geliyor…</Txt>}
      {list.map((f) => {
        const on = picked.includes(f.uid);
        return <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={on ? 'Kendi halkasını kapatır' : undefined} on={on} disabled={!on && chosen.length >= room} onPress={() => setPicked(on ? picked.filter((x) => x !== f.uid) : [...picked, f.uid])} />;
      })}
      {!!together.friends && !list.length && <Txt style={{ marginTop: 4 }}>{together.friends.length && inside.length ? 'Listendeki herkes zaten burada. Başka birini bağlantıyla çağırabilirsin.' : 'Listende daha arkadaşın yok. Bağlantıyı açan hem arkadaşın olur hem bu zincire katılır.'}</Txt>}
      {list.length > 0 && chosen.length >= room && <Txt kind="note" style={{ marginTop: 10 }}>Bir zinciri en çok {MOST} kişi yürütür.</Txt>}
      {list.length > 0 && room > 0 && <Row icon="kisiEkle" title="Listende olmayan biri" note={link.error || (link.busy ? 'Bağlantı hazırlanıyor' : 'Bağlantı gönder: hem arkadaşın olur hem katılır')} disabled={link.busy} onPress={() => link.send()} />}
      <Fold icon="kilit" title="Senden neyi görürler?" note="Adın, resmin ve bu zincirin günleri"><WhatTheySee /></Fold>
    </Screen>
  );
}

export default withChain(CallFriends);
