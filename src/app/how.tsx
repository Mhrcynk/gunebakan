import { router } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { Ring } from '@/components/Ring';
import { YearSun } from '@/components/YearSun';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { font } from '@/theme';

/** Kısa maddeler: kalın kısım tek başına da anlaşılır, göz ona tutunur */
const Points = ({ items }: { items: [string, string][] }) => (
  <View style={{ gap: 9 }}>{items.map(([lead, rest]) => <Txt key={lead}><Txt style={{ fontFamily: font.heavy }}>{lead}</Txt> {rest}</Txt>)}</View>
);
const ART = 88;
const STEPS: { art: ReactNode; title: string; body: string }[] = [
  { art: <Ring bare size={ART} n={1} goal={4} seed={3} hot />, title: 'Her gün bir parça', body: 'Yaptığın gün Yaptım’a dokun. O haftanın halkasına bir parça eklenir. Bugünkü zincirlerin hepsi tamamlanınca Bugün’ün güneşi doğar.' },
  { art: <Ring bare size={ART} n={4} goal={4} seed={4} />, title: 'Her hafta bir halka', body: 'Dört gün seçtiysen dört parçada kapanır. Kapanmazsa yarım kalır, pazartesi yenisi başlar.' },
  { art: <YearSun size={ART} n={10} total={52} />, title: 'Her yıl bir güneş', body: 'Kapanan her halka güneşe bir ışın ekler. Boş hafta kazandığını silmez. Bütün zincirlerinin ortak güneşi Ben ekranında durur.' },
];
/** Üç adım açık durur, beş başlık merak edince açılır. Ötekiler (zincirin ucu, defter, yarına bir satır, gün sayısı) kendi ekranında anlatılır */
export default function How() {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <PageHead title="Nasıl çalışır?" onBack={back} />
      {STEPS.map((s) => (
        <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 }}>
          {s.art}
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{s.title}</Txt>
            <Txt style={{ marginTop: 1 }}>{s.body}</Txt>
          </View>
        </View>
      ))}
      <Box rows style={{ marginTop: 14 }}>
        <Fold title="Unuttuğun günü işaretlemek">
          <Points items={[
            ['O günün yuvarlağına dokun.', 'Bir daha dokununca işaret kalkar.'],
            ['Daha eski hafta için', 'Bugün ekranında yukarıdaki oka dokun.'],
            ['Gece dörde kadar', 'uygulama, günün dün için mi bugün için mi olduğunu sorar.'],
          ]} />
        </Fold>
        <Fold title="Bir şeyi bırakırken">
          <Points items={[
            ['Canın çekince', 'zincirin kutusundaki Canım çekti’ye dokun. Dalgayı izle, yazdığın cümle de karşında durur.'],
            ['Geçen her dalga sayılır.', 'Haftalar yan yana çizilir, seyrekleşiyor mu görürsün. Bunu senden başkası görmez.'],
          ]} />
        </Fold>
        <Fold title="Arkadaşınla yapmak">
          <Points items={[
            ['Önce arkadaşını ekle.', 'Birlikte ekranından bağlantı gönder, açınca listene gelir.'],
            ['Sonra zincirine çağır.', 'Zincirin içinden çağırırsın. Bir zincirde en çok dört kişi olur.'],
            ['Herkesin hedefi kendine.', 'Kimsenin boş günü ötekini bozmaz. Resminin çevresi turuncuysa arkadaşın bugün işaretledi.'],
            ['Işın gönder.', 'Arkadaşın haftanın halkasını kapatınca Birlikte ekranında çıkar. Onun halkasını ışınlar sarar, bildirim gitmez.'],
          ]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <GroupRing r={34} slices={[{ q: 1 }, { q: 1 }, { q: 0.67, hot: 0.33 }, { q: 0 }]} />
            <View style={{ flex: 1 }}><Points items={[['Ortak halkada herkesin payı var.', 'Herkes kapatınca o da kapanır. İki hafta hiç işaretlemeyen ara vermiş sayılır, dönünce payı geri gelir.']]} /></View>
          </View>
        </Fold>
        <Fold title="Yan uygulamalar">
          <Points items={[
            ['Geçer', 'sigarayı bırakırken yanında durur.'],
            ['Dile Gel', 'İngilizce konuşturur.'],
            ['Sayfa Arası', 'basılı kitabında kaldığın yeri tutar.'],
            ['Zincirine işlensin istersen', 'Uygulamalar ekranında anahtarını aç ve zincirini seç. Orada yaptığın gün burada da işaretlenir.'],
            ['Biten kitap ve ders', 'zincirinde o haftanın halkasına takılır.'],
          ]} />
        </Fold>
        <Fold title="Bildirim ve ana ekran">
          <Points items={[
            ['Açmak için', 'alttan Ben’e, oradan Bildirimler’e gir. Her zincir kendi saatinde hatırlatır.'],
            ['iPhone’da önce ana ekrana ekle.', 'Safari’de giriş yap, Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun.'],
            ['Ana ekrandan ilk açışta', 'bir kez daha giriş yaparsın, kayıtların gelir.'],
          ]} />
        </Fold>
      </Box>
      <Txt kind="note" style={{ marginTop: 22 }}>Çizim, Barış Özcan’ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.</Txt>
      <Button title="Anladım" onPress={back} style={{ marginTop: 20 }} />
    </Screen>
  );
}
