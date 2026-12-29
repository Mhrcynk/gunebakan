import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { GroupRing } from '@/components/GroupRing';
import { PersonRow, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { MOST, partsOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bu zinciri kimlerle yürüteceksin: listeden seçilir, seçtikçe halkada payları belirir */
export default function CallFriends() {
  const { id, kisi } = useLocalSearchParams<{ id: string; kisi?: string }>();
  const { today, cloud, together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [picked, setPicked] = useState<string[]>(kisi ? [kisi] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!chain) return null;
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={`${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.`} />;
  const g = together.groupOf(chain);
  const inside = g ? [...g.mates.map((m) => m.uid), ...g.called] : [];
  // Kaydı olmayan kişi yalnızca eski ortak zincirden tanınır, çağrı için arkadaş kaydı gerekir
  const list = (together.friends ?? []).filter((f) => f.kod && !inside.includes(f.uid));
  const chosen = list.filter((f) => picked.includes(f.uid));
  const room = MOST - 1 - inside.length;
  const mine = g ? partsOf(chain, together.me, g, mondayOf(today), today) : partsOf(chain, together.me, { kod: '', mates: [], called: [], mine: true, since: 0 }, mondayOf(today), today);
  const slices = [...mine, ...(g?.called ?? []).map((uid) => ({ q: 0, pic: together.friends?.find((f) => f.uid === uid)?.resim })), ...chosen.map((f) => ({ q: 0, pic: f.resim }))];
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
  return (
    <Screen
      footer={
        list.length > 0 ? (
          <>
            {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
            <Button title={busy ? 'Çağrılıyor' : chosen.length ? `${chosen.length} kişiyi çağır` : 'Kimi çağıracağını seç'} disabled={busy || !chosen.length} onPress={send} />
          </>
        ) : undefined
      }
    >
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={fit(`${chain.name} zincirini kimlerle yapacaksın?`, (width - 48) * 1.1, 32, 2)}>{`${chain.name} zincirini\nkimlerle yapacaksın?`}</Txt>
      <View style={{ alignItems: 'center', marginTop: 8 }}><GroupRing r={small ? 42 : 50} face={small ? 34 : 38} slices={slices} label={`${slices.length} kişilik halka`} /></View>
      {!together.friends && <Txt style={{ color: color.mute }}>Arkadaşların geliyor…</Txt>}
      {list.map((f) => {
        const on = picked.includes(f.uid);
        return <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={on ? 'Kendi halkasını kapatır' : undefined} on={on} disabled={!on && chosen.length >= room} onPress={() => setPicked(on ? picked.filter((x) => x !== f.uid) : [...picked, f.uid])} />;
      })}
      {!!together.friends && !list.length && <Txt style={{ marginTop: 4 }}>{together.friends.length && inside.length ? 'Listendeki herkes bu zincirde ya da çağrıldı.' : 'Listende daha arkadaşın yok. Bir bağlantı gönder, açan hem arkadaşın olur hem bu zincire katılır.'}</Txt>}
      {list.length > 0 && chosen.length >= room && <Txt kind="note" style={{ marginTop: 10 }}>Bir zinciri en çok {MOST} kişi yürütür.</Txt>}
      {!!together.friends && room > 0 && <Row icon="kisiEkle" title="Listede olmayan birini çağır" note="Bağlantı gönderirsin" onPress={() => router.push({ pathname: '/invite', params: { id } })} />}
      <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>Katılanlar neyi görür?</Txt>
      <WhatTheySee />
    </Screen>
  );
}
