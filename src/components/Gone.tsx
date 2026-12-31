import { router, useLocalSearchParams } from 'expo-router';
import { ComponentType, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';
import { Ring } from './Ring';
import { Screen } from './Screen';
import { Button, Txt } from './ui';

/** Boş yer: boş halka, ne olduğu ve ne zaman dolacağı. Bütün boş ekranlar böyle görünür */
export const Empty = ({ title, body, main }: { title: string; body: string; /** Ekranın tek başlığı buysa */ main?: boolean }) => (
  <View style={{ alignItems: 'center', paddingTop: 48 }}>
    <Ring bare size={150} n={0} goal={4} />
    <Txt kind="title" accessibilityRole={main ? 'header' : undefined} style={{ textAlign: 'center', marginTop: 20 }}>{title}</Txt>
    <Txt style={{ textAlign: 'center', marginTop: 8 }}>{body}</Txt>
  </View>
);

/** Bulunamayan yer: ne olduğu ve çıkış yolu. Beyaz ekran kalmaz */
export function Missing({ title, body }: { title: string; body: string }) {
  return (
    <Screen footer={<Button title="Günebakan’a geç" onPress={() => router.replace('/')} />}>
      <Empty main title={title} body={body} />
    </Screen>
  );
}

/** Zincir hesaptan gelene kadar beklenir. Zincir ekrandayken silindiyse geri dönüş sürerken yazı parlamasın diye kısa bir an boş durur */
function Gone() {
  const { cloud } = useStore();
  const [late, setLate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLate(true), 500);
    return () => clearTimeout(t);
  }, []);
  if (!late) return null;
  if (cloud.status === 'loading' || cloud.fetching) return <Screen><Txt accessibilityLiveRegion="polite" style={{ marginTop: 40, textAlign: 'center', color: color.mute }}>Zincirin geliyor…</Txt></Screen>;
  return <Missing title="Bu zincir artık yok" body="Silinmiş ya da başka bir hesapta kalmış olabilir." />;
}

/** Tek zincirin ekranları bununla açılır: ekran ancak zincir varken kurulur, yoksa yazdıkları boş başlardı */
export const withChain = (Inner: ComponentType) =>
  function ChainScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return useChain(id) ? <Inner key={id} /> : <Gone />;
  };
