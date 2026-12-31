import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { withChain } from '@/components/Gone';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { PersonRow, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { MOST, seatsOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { useInvite } from '@/state/useInvite';
import { whyNot } from '@/state/together';
import { color } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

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
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={iki(`${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.`, `You can run ${chain.name} side by side with your friends.`)} />;
  const g = together.groupOf(chain);
  const inside = g ? [...g.mates.map((m) => m.uid), ...g.called] : [];
  const list = (together.friends ?? []).filter((f) => !inside.includes(f.uid));
  const chosen = list.filter((f) => picked.includes(f.uid));
  const room = MOST - 1 - inside.length;
  const mine = seatsOf(chain, together.me, g ?? { kod: '', mates: [], called: [], mine: true, since: 0, aim: null, blank: true, did: {}, sent: {} }, mondayOf(today), today);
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
            <Button title={busy ? iki('Çağrılıyor', 'Inviting') : chosen.length ? iki(`${chosen.length} kişiyi çağır`, `Invite ${cogul(chosen.length, 'person', 'people')}`) : iki('Kimi çağıracağını seç', 'Choose who to invite')} disabled={busy || !chosen.length} onPress={send} />
          </>
        ) : lonely ? (
          <>
            {!!link.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{link.error}</Txt>}
            <Button title={link.busy ? iki('Bağlantı hazırlanıyor', 'Preparing the link') : iki('Bağlantı gönder', 'Send a link')} disabled={link.busy} onPress={() => link.send()} />
          </>
        ) : undefined
      }
    >
      <PageHead title={iki(`${chain.name}, kiminle?`, `${chain.name}: with whom?`)} lines={2} onBack={back} />
      <Txt>{iki(`Herkes kendi halkasını kapatır. En çok ${MOST} kişi.`, `Everyone closes their own ring. Up to ${MOST} people.`)}</Txt>
      <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 4 }}><GroupRing r={small ? 42 : 50} face={small ? 34 : 38} slices={slices} label={iki(`${slices.filter((s) => !('empty' in s)).length} kişilik halka`, `A ring for ${cogul(slices.filter((s) => !('empty' in s)).length, 'person', 'people')}`)} /></View>
      {!together.friends && <Txt style={{ color: color.mute }}>{iki('Arkadaşların geliyor…', 'Your friends are loading…')}</Txt>}
      <Box rows>{list.map((f) => {
        const on = picked.includes(f.uid);
        return <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={on ? iki('Kendi halkasını kapatır', 'Closes their own ring') : undefined} on={on} disabled={!on && chosen.length >= room} onPress={() => setPicked(on ? picked.filter((x) => x !== f.uid) : [...picked, f.uid])} />;
      })}</Box>
      {!!together.friends && !list.length && <Txt style={{ marginTop: 4 }}>{together.friends.length && inside.length ? iki('Listendeki herkes zaten burada. Başka birini bağlantıyla çağırabilirsin.', 'Everyone on your list is already here. You can invite someone else with a link.') : iki('Listende henüz arkadaşın yok. Bağlantıyı açan hem arkadaşın olur hem bu zincire katılır.', 'You have no friends on your list yet. Whoever opens the link becomes your friend and joins this chain.')}</Txt>}
      {list.length > 0 && chosen.length >= room && <Txt kind="note" style={{ marginTop: 10 }}>{iki(`Bir zinciri en çok ${MOST} kişi yürütür.`, `Up to ${MOST} people can run a chain.`)}</Txt>}
      <Box rows>
      {list.length > 0 && room > 0 && <Row icon="kisiEkle" title={iki('Listende olmayan biri', 'Someone not on your list')} note={link.error || (link.busy ? iki('Bağlantı hazırlanıyor', 'Preparing the link') : iki('Ona bir bağlantı gönder', 'Send them a link'))} disabled={link.busy} onPress={() => link.send()} />}
      <Fold icon="kilit" title={iki('Neleri görürler?', 'What do they see?')} note={iki('Adın, resmin, zincirin günleri', 'Name, picture, chain days')}><WhatTheySee /></Fold>
      </Box>
    </Screen>
  );
}

export default withChain(CallFriends);
