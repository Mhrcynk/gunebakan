import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { withChain } from '@/components/Gone';
import { Fold } from '@/components/Fold';
import { Collapse } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Back, PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { andList, roomIn, shortNames } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { cogul, iki } from '../../../ortak/dil';

/** Birlikte yürüyen zincirin seyrek kullanılan işleri: çağır, çıkar, ne görünür, bırak */
function GroupSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { together } = useStore();
  const chain = useChain(id);
  const [dropping, setDropping] = useState('');
  const g = chain && together.groupOf(chain);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!chain || !g)
    return (
      <Screen>
        <Back onPress={back} />
        <Txt accessibilityLiveRegion="polite">{chain?.ortak?.kod ? iki('Ortak kaydınız geliyor…', 'Your shared record is loading…') : iki('Bu zinciri tek yürütüyorsun.', 'You’re doing this chain on your own.')}</Txt>
      </Screen>
    );
  const alone = !g.mates.length;
  const spare = roomIn(g);
  const gone = g.mates.find((m) => m.uid === dropping);
  const names = andList(shortNames(g.mates.map((m) => m.ad)));
  return (
    <Screen>
      <PageHead title={iki('Birlikte ayarları', 'Together settings')} onBack={back} />
      <Box rows>
      {g.mine && spare > 0 && <Row icon="kisiEkle" title={iki('Birini daha çağır', 'Invite someone else')} note={iki(`${spare} kişilik yer var`, `Room for ${cogul(spare, 'more person', 'more people')}`)} onPress={() => router.push({ pathname: '/call/[id]', params: { id } })} />}
      {g.mine && g.mates.length > 1 && (
        <Fold icon="kisiler" title={iki('Birini çıkar', 'Remove someone')} note={iki('Ortak halkadaki payı da kalkar', 'Their share of the ring goes too')}>
          <Collapse open={!gone}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.mates.map((m) => <Button key={m.uid} small look="outline" title={m.ad} accessibilityLabel={iki(`${m.ad} zincirden çıksın`, `Remove ${m.ad} from the chain`)} onPress={() => setDropping(m.uid)} />)}</View>
          </Collapse>
          <Collapse open={!!gone}>
            <Txt kind="strong">{iki(`${gone?.ad} zincirden çıksın mı?`, `Remove ${gone?.ad} from the chain?`)}</Txt>
            <Txt style={{ marginTop: 4 }}>{iki('Kendi zinciri onda durur. Uygulamayı açınca çıktığını görür.', 'Their own chain stays with them. They’ll see that they were removed when they open the app.')}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <Button small title={iki('Evet, çıkar', 'Yes, remove')} onPress={() => (together.drop(chain, dropping), setDropping(''))} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setDropping('')} />
            </View>
          </Collapse>
        </Fold>
      )}
      <Fold icon="kilit" title={iki('Neleri görüyorlar?', 'What do they see?')} note={iki('Adın, resmin, zincirin günleri', 'Name, picture, chain days')}>
        <Person pic={together.me.resim} name={together.me.ad} note={iki(`${chain.name} zinciri`, `Chain: ${chain.name}`)} right={<Button small look="outline" title={iki('Değiştir', 'Change')} accessibilityLabel={iki('Adını ve resmini değiştir', 'Change your name and picture')} onPress={() => router.push('/profile')} />} />
        <View style={{ marginTop: 6 }}><WhatTheySee /></View>
      </Fold>
      <Fold icon="cikis" title={alone ? iki('Çağrıyı kapat', 'Close the invitation') : iki('Birlikte yapmayı bırak', 'Stop doing it together')} note={iki('Zincirin ve günlerin sende kalır', 'You keep your chain and days')}>
        <Txt>
          {alone
            ? iki('Çağırdıkların artık katılamaz. Zincirin olduğu gibi sürer.', 'The people you invited can no longer join. Your chain goes on as it is.')
            : g.mates.length > 1
              ? iki('Ötekiler kendi aralarında sürdürür, ayrıldığını görürler.', 'The others carry on among themselves and see that you left.')
              : iki(`Bu zincirde ${names} ile birbirinizi göremezsiniz, birlikte kapanan haftaların işareti kalkar. Arkadaşlığınız sürer.`, `In this chain you and ${names} can no longer see each other, and the marks of the weeks you closed together go away. You stay friends.`)}
          {g.aim ? iki(` ${g.aim.ad} sende de kalır, sayımı sürer.`, ` ${g.aim.ad} stays with you too, and its count goes on.`) : ''}
        </Txt>
        <Button small title={alone ? iki('Evet, kapat', 'Yes, close') : iki('Evet, bırak', 'Yes, stop')} onPress={() => (together.end(chain), router.dismissTo('/'))} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
      </Fold>
      </Box>
    </Screen>
  );
}

export default withChain(GroupSettings);
