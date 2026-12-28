import { router } from 'expo-router';
import { View } from 'react-native';

import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Button, IconButton, Txt } from '@/components/ui';

const STEPS = [
  { n: 1, title: 'Yaptığın her gün bir parça', body: 'Bugün yaptıysan işaretle, halkanın bir parçası karalansın.' },
  { n: 4, title: 'Hedefine varınca halka kapanır', body: 'Dört gün seçtiysen halka dört parçadır, üç gün seçtiysen üç. Hangi günler olduğu fark etmez. Hafta pazartesi başlar, pazar biter.' },
  { n: 6, title: 'Fazlası ışın olur', body: 'Hedefinden fazla yaptığın her gün halkanın çevresine bir ışın ekler.' },
  { n: 2, title: 'Yarım kalan yarım kalır', body: 'Ceza yok, sıfırlanma yok. Sonraki pazartesi yeni halka başlar.' },
];
export default function How() {
  return (
    <Screen footer={<Button title="Anladım" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 10 }}>Nasıl çalışır?</Txt>
      {STEPS.map((s, i) => (
        <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <Ring size={104} n={s.n} goal={4} num={4 + i * 7} seed={i + 3} />
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{s.title}</Txt>
            <Txt style={{ marginTop: 2 }}>{s.body}</Txt>
          </View>
        </View>
      ))}
      <Txt kind="label" style={{ marginTop: 14 }}>Halkanın içindeki sayı ne?</Txt>
      <Txt>O haftanın pazartesi günü. 4 yazıyorsa hafta ayın 4'ünde başlamıştır.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Zor bir gün geçiriyorsan</Txt>
      <Txt>Küçük halini yap. 10 sayfa yerine 1 sayfa da o günü sayar.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Kaç günde kapanacağını sen seçersin</Txt>
      <Txt>Haftada 1 günden her güne kadar. Zincirin içinde Düzenle'den değiştirebilirsin, eski halkaların bozulmaz.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Her gün seçtiysen</Txt>
      <Txt>Halka yedi günün tamamında boyanır. Bırakmak istediğin şeyler için böyle seç.</Txt>
      <Txt kind="note" style={{ marginTop: 22 }}>Çizim, Barış Özcan'ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.</Txt>
    </Screen>
  );
}
