import { router } from 'expo-router';
import { View } from 'react-native';

import { GroupRing } from '@/components/GroupRing';
import { Ring } from '@/components/Ring';
import { YearSun } from '@/components/YearSun';
import { Screen } from '@/components/Screen';
import { Button, IconButton, Txt } from '@/components/ui';

const STEPS = [
  { n: 1, title: 'Her gün bir parça', body: 'Yaptığın ya da uzak durduğun günü işaretle, halkanın bir parçası çizilsin. Bugünün parçası turuncudur.' },
  { n: 4, title: 'Hedefine varınca halka kapanır', body: 'Dört gün seçtiysen halka dört parçadır, üç gün seçtiysen üç. Tamamlanınca güneş gibi boyanır. Hangi günler olduğu fark etmez. Hafta pazartesi başlar, pazar biter.' },
  { n: 6, title: 'Fazlası haftanın ışını olur', body: 'Haftanın kalan günleri halkanın çevresinde ışındır. Hedefinden fazla her gün bir ışını koyulaştırır.' },
  { n: 2, title: 'Yarım kalan yarım kalır', body: 'Ceza yok, sıfırlanma yok. Sonraki pazartesi yeni halka başlar.' },
];
export default function How() {
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 10 }}>Nasıl çalışır?</Txt>
      {STEPS.map((s, i) => (
        <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <Ring size={104} n={s.n} goal={4} seed={i + 3} hot={i === 0} />
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{s.title}</Txt>
            <Txt style={{ marginTop: 2 }}>{s.body}</Txt>
          </View>
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <YearSun size={104} n={10} total={52} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong">Kapanan halka yılın ışını olur</Txt>
          <Txt style={{ marginTop: 2 }}>Her kapanan halka yılın güneşine bir ışın ekler. Boş geçen hafta hiçbirini silmez.</Txt>
        </View>
      </View>
      <Txt kind="label" style={{ marginTop: 14 }}>Ana ekranın başındaki günler ne?</Txt>
      <Txt>Bütün zincirlerin bir arada. O günün işinin bir kısmı tamamsa halka yarım, hepsi tamamsa dolu görünür. Geçmiş bir güne dokununca o gün açılır, unuttuğunu oradan işaretlersin.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Zincirin içindeki sayılar ne?</Txt>
      <Txt>O haftanın pazartesi günü. İlk halkada 4 yazıyorsa hafta 4 Ocak'ta başlar.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Yarına bir satır ne işe yarar?</Txt>
      <Txt>Günü işaretleyince yarınki kendine bir satır bırakabilirsin: kaldığın yer, işe yarayan bir şey. Yarın güneşin altında çıkar, o günü yapınca kaybolur.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Defterde ne var?</Txt>
      <Txt>Halkan kapandığı gün o haftadan aklında kalanı sorarız. Cümlelerin zincirin içinde, Defter'de birikir. İkisini de boş geçebilirsin.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Arkadaşla yapmak istersen</Txt>
      <Txt>Ayarlar'dan bağlantı göndererek arkadaşını bir kez eklersin, listende kalır. Sonra zincirin içindeki Arkadaşla yap'tan listenden seçip çağırırsın. Bir zinciri en çok altı kişi yürütür. Herkesin kendi zinciri ve kendi hedefi olur, birinin boş günü ötekilerinkini bozmaz.</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
        <GroupRing r={36} slices={[{ q: 1 }, { q: 1 }, { q: 0.67, hot: 0.33 }, { q: 0 }]} />
        <Txt style={{ flex: 1 }}>Güneşinin yanındaki küçük halka grubundur. Kişi sayısı kadar payı vardır. Payın kendi günlerinle dolar, bugünkü parça turuncudur. İki hafta hiç işaretlemeyen ara vermiş sayılır, dönünce payı geri gelir. Herkes kapatınca grubun halkası da kapanır, yılın şeklinde o haftaya küçük turuncu bir halka takılır.</Txt>
      </View>
      <Txt kind="label" style={{ marginTop: 14 }}>Bir şeyi bırakıyorsan</Txt>
      <Txt>Yeni zincirde Bırakacağım'ı seç. Uzak durduğun her gün bir parça olur. Olmadığı gün boş kalır, zincir ertesi gün sürer.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Kaç günde kapanacağını sen seçersin</Txt>
      <Txt>Haftada 1 günden her güne kadar. Zincirin içinde Düzenle'den değiştirebilirsin, eski halkaların bozulmaz.</Txt>
      <Txt kind="label" style={{ marginTop: 14 }}>Her gün seçtiysen</Txt>
      <Txt>Halka yedi parçadır, ışını yoktur. Yedi günün tamamında boyanır.</Txt>
      <Txt kind="note" style={{ marginTop: 22 }}>Çizim, Barış Özcan'ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.</Txt>
      <Button title="Anladım" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginTop: 20 }} />
    </Screen>
  );
}
