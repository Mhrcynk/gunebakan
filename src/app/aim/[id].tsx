import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Spark } from '@/components/Spark';
import { AimCard, DoneList } from '@/components/Aim';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { aimState } from '@/lib/aim';
import { useChain, useStore } from '@/state/store';
import { iki } from '../../../ortak/dil';

/** Zincirin ucundaki: hedef, kalan halkalar ve yapılanlar. Birlikte yürüyen zincirde aynı kart birlikte zincirinizin üstündedir */
function AimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, together } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  const g = together.groupOf(chain);
  if (g?.mates.length) return <Redirect href={{ pathname: '/together/[id]', params: { id } }} />;
  const s = aimState(chain, g, today);
  const waiting = !!chain.ortak?.kod && !g;
  return (
    <Screen>
      <PageHead title={iki('Zincirin ucunda', 'At the end of the chain')} note={chain.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {waiting && <Txt accessibilityLiveRegion="polite">{iki('Ortak kaydınız geliyor…', 'Your shared record is loading…')}</Txt>}
      {s && <AimCard chain={chain} g={g} s={s} />}
      {!s && !waiting && !chain.archived && (
        <View>
          <View style={{ alignItems: 'center', marginTop: 20 }}><Spark /></View>
          <Txt style={{ marginTop: 20, textAlign: 'center' }}>{iki('Halkaların kapanınca yapacağın bir şey yaz. Kaçan hafta onu silmez, bir hafta ileri kaydırır.', 'Write something you’ll do when your rings close. A missed week doesn’t erase it, it moves it one week ahead.')}</Txt>
          <Button title={iki('Zincirin ucuna yaz', 'Write at the end of the chain')} onPress={() => router.push({ pathname: '/aim-write/[id]', params: { id } })} style={{ marginTop: 20 }} />
        </View>
      )}
      <DoneList chain={chain} />
    </Screen>
  );
}

export default withChain(AimScreen);
