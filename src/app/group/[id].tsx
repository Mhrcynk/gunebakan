import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Fold } from '@/components/Fold';
import { Collapse } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { useStage } from '@/lib/stage';
import { andList, roomIn, shortNames } from '@/lib/together';
import { useChain, useStore } from '@/state/store';

/** Birlikte yürüyen zincirin seyrek kullanılan işleri: çağır, çıkar, ne görünür, bırak */
function GroupSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [dropping, setDropping] = useState('');
  const g = chain && together.groupOf(chain);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!chain || !g)
    return (
      <Screen>
        <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
        <Txt accessibilityLiveRegion="polite">{chain?.ortak?.kod ? 'Ortak kaydınız geliyor…' : 'Bu zinciri tek yürütüyorsun.'}</Txt>
      </Screen>
    );
  const alone = !g.mates.length;
  const spare = roomIn(g);
  const gone = g.mates.find((m) => m.uid === dropping);
  const names = andList(shortNames(g.mates.map((m) => m.ad)));
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={[{ marginBottom: 10 }, fit('Birlikte ayarları', width - 48, 38)]}>Birlikte ayarları</Txt>
      {g.mine && spare > 0 && <Row icon="kisiEkle" title="Birini daha çağır" note={`${spare} kişilik yer var`} onPress={() => router.push({ pathname: '/call/[id]', params: { id } })} />}
      {g.mine && g.mates.length > 1 && (
        <Fold icon="kisiler" title="Birini çıkar" note="Payı halkadan kalkar">
          <Collapse open={!gone}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.mates.map((m) => <Button key={m.uid} small look="outline" title={m.ad} accessibilityLabel={`${m.ad} zincirden çıksın`} onPress={() => setDropping(m.uid)} />)}</View>
          </Collapse>
          <Collapse open={!!gone}>
            <Txt kind="strong">{gone?.ad} zincirden çıksın mı?</Txt>
            <Txt style={{ marginTop: 4 }}>Kendi zinciri onda durur. Uygulamayı açınca çıktığını görür.</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <Button small title="Evet, çıkar" onPress={() => (together.drop(chain, dropping), setDropping(''))} />
              <Button small title="Vazgeç" look="text" onPress={() => setDropping('')} />
            </View>
          </Collapse>
        </Fold>
      )}
      <Fold icon="kilit" title="Senden neyi görüyorlar?" note="Adın, resmin ve bu zincirin günleri">
        <Person pic={together.me.resim} name={together.me.ad} note={`${chain.name} zinciri`} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
        <View style={{ marginTop: 6 }}><WhatTheySee /></View>
      </Fold>
      <Fold icon="cikis" title={alone ? 'Çağrıyı kapat' : 'Birlikte yapmayı bırak'} note="Zincirin ve günlerin sende kalır">
        <Txt>
          {alone
            ? 'Çağırdıkların artık katılamaz. Zincirin olduğu gibi sürer.'
            : g.mates.length > 1
              ? 'Ötekiler kendi aralarında sürdürür, ayrıldığını görürler.'
              : `Bu zincirde ${names} ile birbirinizi göremezsiniz, birlikte kapanan haftaların işareti kalkar. Arkadaşlığınız sürer.`}
          {g.aim ? ` ${g.aim.ad} sende de kalır, sayımı sürer.` : ''}
        </Txt>
        <Button small title={alone ? 'Evet, kapat' : 'Evet, bırak'} onPress={() => (together.end(chain), router.dismissTo('/'))} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
      </Fold>
    </Screen>
  );
}

export default withChain(GroupSettings);
