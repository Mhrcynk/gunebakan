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
  { art: <Ring size={ART} n={1} goal={4} seed={3} hot />, title: 'Her gün bir parça', body: 'Yapınca zincirinin kutusunda Bugün yaptım’a dokun. Halkana bir parça eklenir.' },
  { art: <Ring size={ART} n={4} goal={4} seed={4} />, title: 'Hedefine varınca kapanır', body: 'Dört gün seçtiysen dört parça. Hangi günler olduğu fark etmez.' },
  { art: <Ring size={ART} n={2} goal={4} seed={6} />, title: 'Yarım kalan yarım kalır', body: 'Ceza yok, sıfırlanma yok. O hafta yaptığın her gün yine sayılır, pazartesi yeni halka başlar.' },
  { art: <YearSun size={ART} n={10} total={52} />, title: 'Kapanan halka yılına ışın olur', body: '52 hafta, bir güneş. Boş geçen hafta kazandığını silmez.' },
];
/** Dört adım açık durur, gerisi merak edince açılır */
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
        <Fold title="Birlikte yapmak">
          <Points items={[
            ['Önce arkadaşını ekle.', 'Birlikte ekranından bağlantı gönder, açınca listene gelir.'],
            ['Sonra zincirine çağır.', 'Zincirin içinden çağırırsın. Bir zincirde en çok dört kişi olur.'],
            ['Herkesin hedefi kendine.', 'Kimsenin boş günü ötekini bozmaz.'],
          ]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <GroupRing r={34} slices={[{ q: 1 }, { q: 1 }, { q: 0.67, hot: 0.33 }, { q: 0 }]} />
            <View style={{ flex: 1 }}><Points items={[['Ortak halkada herkesin payı var.', 'Herkes kapatınca o da kapanır. İki hafta hiç işaretlemeyen ara vermiş sayılır, dönünce payı geri gelir.']]} /></View>
          </View>
        </Fold>
        <Fold title="Zincirin ucunda">
          <Points items={[
            ['Halkaların kapanınca ne yapacaksın?', 'Onu yazarsın, kaç halka sonra olacağını da sen seçersin.'],
            ['Kaçan hafta onu silmez.', 'Yalnızca bir hafta ileri kaydırır.'],
            ['Birlikte yürüyorsanız', 'herkesin kapattığı haftalar sayılır, gününü birlikte seçersiniz.'],
            ['Yeri:', 'zincirin içinde, aşağıda.'],
          ]} />
        </Fold>
        <Fold title="Yan uygulamalar">
          <Points items={[
            ['Geçer', 'sigarayı bırakırken yanında durur.'],
            ['Dile Gel', 'İngilizce konuşturur.'],
            ['Sayfa Arası', 'basılı kitabında kaldığın yeri tutar.'],
            ['Zincirine kendiliğinden işlenir.', 'Google ile giriş yaptıysan orada yaptığın gün burada da işaretlenir.'],
          ]} />
        </Fold>
        <Fold title="Bildirimler ve ana ekran">
          <Points items={[
            ['Açmak için', 'alttan Ben’e, oradan Bildirimler’e gir. Her zincir kendi saatinde hatırlatır.'],
            ['iPhone’da önce ana ekrana ekle.', 'Safari’de giriş yap, Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun.'],
            ['Ana ekrandan ilk açışta', 'bir kez daha giriş yaparsın, kayıtların gelir.'],
          ]} />
        </Fold>
        <Fold title="Haftada kaç gün">
          <Points items={[
            ['1 ile 7 gün arası seçersin.', 'Düzenle’den değiştirirsin, eski halkaların bozulmaz.'],
            ['Halkanın çevresindeki kısa çizgiler', 'haftanın kalan günleridir. Hedefinden fazla yaptığın her gün biri koyulaşır.'],
          ]} />
        </Fold>
        <Fold title="Yarına bir satır ve defter">
          <Points items={[
            ['Yarına bir satır:', 'günü işaretleyince yarınki kendine yazarsın. Yarın zincirinin altında çıkar, o günü yapınca kaybolur.'],
            ['Defter:', 'halkan kapanınca haftadan aklında kalanı yazarsın. Cümlelerin zincirin içinde ve Ben ekranında birikir.'],
            ['İkisi de isteğe bağlı.', 'Boş geçebilirsin.'],
          ]} />
        </Fold>
        <Fold title="Bir şeyi bırakmak">
          <Points items={[
            ['Yeni zincirde Bırakacağım’ı seç.', 'Uzak durduğun her gün bir parça olur.'],
            ['Olmadığı gün boş kalır.', 'Zincir ertesi gün sürer.'],
          ]} />
        </Fold>
        <Fold title="Günler ve sayılar">
          <Points items={[
            ['İşaretlemek için', 'Bugün yaptım’a dokun. Unuttuğun geçmiş gün için o günün yuvarlağına dokun.'],
            ['Eski haftalara', 'yukarıdaki oktan gidersin.'],
            ['Her zincir kendi kutusundadır.', 'Adının yanındaki halka o haftanındır.'],
            ['Zincire git', 'zincirin bütün yılını açar.'],
            ['Arkadaşının resminin çevresi', 'bugün işaretlediyse turuncu olur.'],
            ['Gece dörde kadar', 'uygulama, günün dün için mi bugün için mi olduğunu sorar.'],
            ['Zincirin içindeki sayı', 'o haftanın pazartesisidir. Hafta pazartesi başlar, pazar biter.'],
          ]} />
        </Fold>
      </Box>
      <Txt kind="note" style={{ marginTop: 22 }}>Çizim, Barış Özcan’ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.</Txt>
      <Button title="Anladım" onPress={back} style={{ marginTop: 20 }} />
    </Screen>
  );
}
