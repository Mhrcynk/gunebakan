import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { AimCard, DoneList } from '@/components/Aim';
import { Screen } from '@/components/Screen';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { aimState } from '@/lib/aim';
import { useStage } from '@/lib/stage';
import { useChain, useStore } from '@/state/store';

/** Zincirin ucundaki: hedef, kalan halkalar ve yapılanlar. Birlikte yürüyen zincirde aynı kart birlikte zincirinizin üstündedir */
function AimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, together } = useStore();
  const { width } = useStage();
  const chain = useChain(id);
  if (!chain) return null;
  const g = together.groupOf(chain);
  if (g?.mates.length) return <Redirect href={{ pathname: '/together/[id]', params: { id } }} />;
  const s = aimState(chain, g, today);
  const waiting = !!chain.ortak?.kod && !g;
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit('Zincirin ucunda', width - 48, 37)}>Zincirin ucunda</Txt>
      <Txt kind="note" style={{ marginBottom: 14 }}>{chain.name}</Txt>
      {waiting && <Txt accessibilityLiveRegion="polite">Ortak kaydınız geliyor…</Txt>}
      {s && <AimCard chain={chain} g={g} s={s} />}
      {!s && !waiting && !chain.archived && (
        <View>
          <Txt>Halkaların kapanınca yapacağın bir şey yaz. Kaçan hafta onu silmez, bir hafta ileri kaydırır.</Txt>
          <Button title="Ucuna yaz" onPress={() => router.push({ pathname: '/aim-write/[id]', params: { id } })} style={{ marginTop: 18 }} />
        </View>
      )}
      <DoneList chain={chain} />
    </Screen>
  );
}

export default withChain(AimScreen);
