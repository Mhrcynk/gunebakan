import { router } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { Ring } from '@/components/Ring';
import { YearSun } from '@/components/YearSun';
import { Screen } from '@/components/Screen';
import { Button, IconButton, Txt } from '@/components/ui';

const ART = 88;
const STEPS: { art: ReactNode; title: string; body: string }[] = [
  { art: <Ring size={ART} n={1} goal={4} seed={3} hot />, title: 'Her gün bir parça', body: 'Yaptığın ya da uzak durduğun gün Bugün ekranında bugünün yuvarlağına dokun. Halkana bir parça eklenir.' },
  { art: <Ring size={ART} n={4} goal={4} seed={4} />, title: 'Hedefine varınca kapanır', body: 'Dört gün seçtiysen dört parça. Hangi günler olduğu fark etmez.' },
  { art: <Ring size={ART} n={2} goal={4} seed={6} />, title: 'Yarım kalan yarım kalır', body: 'Ceza yok, sıfırlanma yok. O hafta yaptığın her gün yine sayılır, pazartesi yeni halka başlar.' },
  { art: <YearSun size={ART} n={10} total={52} />, title: 'Kapanan halka yılın ışını', body: '52 hafta, bir güneş. Boş hafta kazandığını silmez.' },
];
/** Dört adım açık durur, gerisi merak edince açılır */
export default function How() {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 8 }}>Nasıl çalışır?</Txt>
      {STEPS.map((s) => (
        <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 }}>
          {s.art}
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{s.title}</Txt>
            <Txt style={{ marginTop: 1 }}>{s.body}</Txt>
          </View>
        </View>
      ))}
      <View style={{ marginTop: 8 }}>
        <Fold title="Birlikte yapmak">
          <Txt>Alttaki Birlikte'den arkadaşını bağlantıyla bir kez eklersin, sonra zincirin içinden çağırırsın. En çok dört kişi. Herkesin hedefi kendine, kimsenin boş günü ötekini bozmaz.</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <GroupRing r={34} slices={[{ q: 1 }, { q: 1 }, { q: 0.67, hot: 0.33 }, { q: 0 }]} />
            <Txt style={{ flex: 1 }}>Birlikte ekranındaki halkada herkesin bir payı vardır. Herkes kapatınca o da kapanır. İki hafta hiç işaretlemeyen ara vermiş sayılır, dönünce payı geri gelir.</Txt>
          </View>
        </Fold>
        <Fold title="Zincirin ucunda">
          <Txt>Zincirin içinde, aşağıda durur. Halkaların kapanınca yapacağın bir şey yazabilirsin: ne olduğunu ve kaç halka sonra olacağını sen belirlersin. Kaçan hafta onu silmez, bir hafta ileri kaydırır. Birlikte yürüyen zincirde herkesin kapattığı haftalar sayılır, hepiniz yazıp gününü seçebilirsiniz.</Txt>
        </Fold>
        <Fold title="Yan uygulamalar">
          <Txt>Alttaki Uygulamalar'da üç küçük uygulama durur: Geçer sigarayı bırakırken, Dile Gel İngilizce konuşurken, Sayfa Arası kitap okurken yanında durur. Google ile giriş yaptıysan orada yaptığın gün buradaki zincirine kendiliğinden işlenir. Alttaki Bugün'e dokununca Günebakan'a dönersin.</Txt>
        </Fold>
        <Fold title="Bildirimler ve ana ekran">
          <Txt>Her zincir seçtiğin saatte hatırlatır. Bunun için alttan Ben'e, oradan Bildirimler'e gir ve bu cihazı aç. iPhone bunun için uygulamanın ana ekranda durmasını ister: Safari'de önce giriş yap, sonra Paylaş düğmesine ve Ana Ekrana Ekle'ye dokun. Ana ekrandaki simgede bir kez daha giriş yaparsın, kayıtların gelir.</Txt>
        </Fold>
        <Fold title="Haftada kaç gün">
          <Txt>Haftada 1 günden her güne kadar seçersin, Düzenle'den değiştirirsin; eski halkaların bozulmaz. Halkanın çevresindeki kısa çizgiler haftanın kalan günleridir, hedefinden fazla yaptığın her gün biri koyulaşır. Her gün seçtiysen çizgi olmaz.</Txt>
        </Fold>
        <Fold title="Yarına bir satır ve defter">
          <Txt>Günü işaretleyince yarınki kendine bir satır bırakabilirsin. Yarın Bugün ekranında zincirinin altında çıkar, o günü yapınca kaybolur. Halkan kapanınca haftadan aklında kalan sorulur; cümlelerin zincirin içinde, Defter'de birikir. Hepsi bir arada Ben ekranındadır. İkisini de boş geçebilirsin.</Txt>
        </Fold>
        <Fold title="Bir şeyi bırakmak">
          <Txt>Yeni zincirde Bırakacağım'ı seç. Uzak durduğun her gün bir parça olur. Olmadığı gün boş kalır, zincir ertesi gün sürer.</Txt>
        </Fold>
        <Fold title="Günler ve sayılar">
          <Txt>Bugün ekranında her zincirin yedi günü yan yana durur, bugünün sütunu boyalıdır, satırın ucunda haftanın halkası vardır. Bugüne ya da unuttuğun geçmiş güne dokunup işaretlersin. Eski haftalara yukarıdaki oktan gidersin. O gün hepsini yaptıysan sütun koyulaşır. Arkadaşın bugün işaretlediyse resminin çevresi turuncu olur. Gece dörde kadar uygulama günün dün için mi bugün için mi olduğunu sorar. Zincirin içindeki sayı o haftanın pazartesisidir. Hafta pazartesi başlar, pazar biter.</Txt>
        </Fold>
      </View>
      <Txt kind="note" style={{ marginTop: 22 }}>Çizim, Barış Özcan'ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.</Txt>
      <Button title="Anladım" onPress={back} style={{ marginTop: 20 }} />
    </Screen>
  );
}
