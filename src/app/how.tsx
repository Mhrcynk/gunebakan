import { router } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { Ring } from '@/components/Ring';
import { lights, YearLights } from '@/components/YearLights';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { color, font } from '@/theme';
import { iki } from '../../ortak/dil';

/** Kısa maddeler: kalın kısım tek başına da anlaşılır, göz ona tutunur */
const Points = ({ items }: { items: [string, string][] }) => (
  <View style={{ gap: 10 }}>{items.map(([lead, rest]) => <Txt key={lead} style={{ color: color.soft }}><Txt style={{ fontFamily: font.heavy, color: color.ink }}>{lead}</Txt> {rest}</Txt>)}</View>
);
const ART = 88;
const steps = (): { art: ReactNode; title: string; body: string }[] => [
  { art: <Ring size={ART} n={1} goal={4} next />, title: iki('Her gün bir parça', 'A piece every day'), body: iki('Yaptığın gün Yaptım’a dokun. O haftanın halkasında bir parça yanar, sıradakinin yeri kor gibi durur. Günün işleri bittikçe ekran aydınlanır.', 'Tap I did it on a day you do it. A piece of that week’s ring lights up, and the next one glows faintly. The screen gets brighter as you finish the day’s work.') },
  { art: <Ring size={ART} n={4} goal={4} />, title: iki('Her hafta bir halka', 'A ring every week'), body: iki('Dört gün seçtiysen dört parçada kapanır. Boş geçemeyeceğin gün “Bugün şart” yazar. Kapanmazsa yarım kalır, pazartesi yenisi başlar.', 'If you chose four days, it closes in four pieces. On a day you can’t skip, it says “Needed today”. If it doesn’t close, it stays as it is and a new one starts on Monday.') },
  { art: <YearLights size={ART} weeks={lights(12, 52)} last />, title: iki('Her hafta bir ışık', 'A light every week'), body: iki('Kapanan her halka yılda bir ışık yakar. Boş hafta kazandığını silmez. Uzun aradan dönünce ilk halkan küçülür. Yılın bütün haftalarını Yıl’da görürsün, birine dokununca o haftan açılır.', 'Every ring you close lights one week of the year. An empty week doesn’t erase what you earned. After a long break, your first ring is smaller. You see the whole year in Year, and tapping a week opens it.') },
];
/** Üç adım açık durur, altı başlık merak edince açılır. Ötekiler (zincirin ucu, defter, yarına bir satır, gün sayısı) kendi ekranında anlatılır */
export default function How() {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <PageHead title={iki('Nasıl çalışır?', 'How it works')} onBack={back} />
      {steps().map((s) => (
        <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 20 }}>
          {s.art}
          <View style={{ flex: 1 }}>
            <Txt kind="strong">{s.title}</Txt>
            <Txt style={{ marginTop: 3, fontSize: 16, lineHeight: 23, color: color.soft }}>{s.body}</Txt>
          </View>
        </View>
      ))}
      <Box rows style={{ marginTop: 14 }}>
        <Fold title={iki('Unuttuğun günü işaretlemek', 'Marking a day you forgot')}>
          <Points items={[
            [iki('O günün noktasına dokun.', 'Tap that day’s dot.'), iki('Bir daha dokununca işaret kalkar.', 'Tap again and the mark goes away.')],
            [iki('Daha eski hafta için', 'For an older week,'), iki('Bugün ekranında yukarıdaki oka dokun.', 'tap the arrow at the top of the Today screen.')],
            [iki('Gece dörde kadar', 'Until four in the morning,'), iki('uygulama, günün dün için mi bugün için mi olduğunu sorar.', 'the app asks whether the day is for yesterday or today.')],
          ]} />
        </Fold>
        <Fold title={iki('Pazar akşamı', 'Sunday evening')}>
          <Points items={[
            [iki('Haftan tek sayfada biter.', 'Your week ends on one page.'), iki('Ne yaptığını görür, gelecek haftanın günlerini seçer, bir cümle bırakırsın.', 'You see what you did, choose next week’s days and leave a sentence.')],
            [iki('Üç ay tutan zincir oturur.', 'A chain you keep for three months settles.'), iki('İstersen artık her gün sorulmaz, günlerini pazar akşamı işaretlersin.', 'If you like, it’s no longer asked daily and you mark its days on Sunday evening.')],
          ]} />
        </Fold>
        <Fold title={iki('Bir şeyi bırakırken', 'When you’re quitting something')}>
          <Points items={[
            [iki('Canın çekince', 'When a craving comes,'), iki('zincirin altındaki Canım çekti’ye dokun. Dalgayı izle, yazdığın cümle de karşında durur.', 'tap I have a craving under the chain. Watch the wave, and the sentence you wrote stays in front of you.')],
            [iki('Geçen her dalga sayılır.', 'Every wave that passes is counted.'), iki('Haftalar yan yana durur, seyrekleşiyor mu görürsün. Bunu senden başkası görmez.', 'The weeks stand side by side, so you see whether they’re getting fewer. Nobody but you sees this.')],
          ]} />
        </Fold>
        <Fold title={iki('Arkadaşınla yapmak', 'Doing it with a friend')}>
          <Points items={[
            [iki('Önce arkadaşını ekle.', 'First add your friend.'), iki('Birlikte ekranından bağlantı gönder, açınca listene gelir.', 'Send a link from the Together screen, they join your list when they open it.')],
            [iki('Sonra zincirine çağır.', 'Then invite them to your chain.'), iki('Zincirin içinden çağırırsın. Bir zincirde en çok dört kişi olur.', 'You invite them from inside the chain. A chain can have up to four people.')],
            [iki('Herkesin hedefi kendine.', 'Everyone has their own goal.'), iki('Kimsenin boş günü ötekini bozmaz. Resminin çevresi yanıyorsa arkadaşın bugün işaretledi.', 'Nobody’s empty day spoils another’s. If there’s a light around the picture, your friend marked today.')],
            [iki('Işın gönder.', 'Send a ray.'), iki('Arkadaşın haftanın halkasını kapatınca Birlikte ekranında çıkar. Onun halkasını ışınlar sarar, bildirim gitmez.', 'It appears on the Together screen when your friend closes the week’s ring. Rays surround their ring, and no notification is sent.')],
          ]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <GroupRing r={34} slices={[{ q: 1 }, { q: 1 }, { q: 0.67, next: 0.33 }, { q: 0, next: 0.25 }]} />
            <View style={{ flex: 1 }}><Points items={[[iki('Ortak halkada herkesin payı var.', 'Everyone has a share in the shared ring.'), iki('Herkes kapatınca o da kapanır. İki hafta hiç işaretlemeyen ara vermiş sayılır, dönünce payı geri gelir.', 'It closes when everyone closes theirs. Someone who marks nothing for two weeks counts as taking a break, and their share comes back when they return.')]]} /></View>
          </View>
        </Fold>
        <Fold title={iki('Yan uygulamalar', 'Side apps')}>
          <Points items={[
            [iki('Sigarayı Bırak:', 'Quit Smoking:'), iki('canın çekince yanında durur, biriken parayı sayar.', 'stays by you through a craving and counts what you save.')],
            [iki('İngilizce Öğren:', 'Learn English:'), iki('haftada bir konuşma öğretir.', 'teaches you one conversation a week.')],
            [iki('Kitap Oku:', 'Read Books:'), iki('basılı kitabında kaldığın yeri tutar.', 'keeps your place in your paper book.')],
            [iki('Spor Yap:', 'Work Out:'), iki('haftanın programını kurarsın, çalışan kasların vücutta yanar.', 'set up your week’s program and see the muscles you worked light up on a body.')],
            [iki('Zincirine işlensin istersen', 'If you want it to count in your chain,'), iki('zinciri kurarken ya da Düzenle’de Bir uygulamaya bağla altından seç. Bugün’deki düğmesi o uygulamayı açar, bitirince gün işaretlenir.', 'choose it under Link it to an app when you start the chain or in Edit. Its button on Today opens that app, and the day is marked when you finish.')],
            [iki('Biten kitap ve ders', 'A finished book or lesson'), iki('zincirinde o haftanın halkasına takılır.', 'hangs on that week’s ring in your chain.')],
          ]} />
        </Fold>
        <Fold title={iki('Bildirim ve ana ekran', 'Notifications and the home screen')}>
          <Points items={[
            [iki('Açmak için', 'To turn them on,'), iki('alttan Ben’e, oradan Bildirimler’e gir. Her zincir kendi saatinde hatırlatır.', 'go to Me at the bottom, then Notifications. Every chain reminds you at its own time.')],
            [iki('iPhone’da önce ana ekrana ekle.', 'On iPhone, add it to your home screen first.'), iki('Safari’de giriş yap, Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun.', 'Sign in in Safari, tap Share, then Add to Home Screen.')],
            [iki('Ana ekrandan ilk açışta', 'The first time you open it from the home screen,'), iki('bir kez daha giriş yaparsın, kayıtların gelir.', 'you sign in once more and your record arrives.')],
          ]} />
        </Fold>
      </Box>
      <Txt kind="note" style={{ marginTop: 22 }}>{iki('Uygulama, Barış Özcan’ın Zinciri Kırma yönteminden esinlenir. Onunla resmi bir bağı yoktur.', 'The app is inspired by Barış Özcan’s Don’t Break the Chain method. It has no official connection to him.')}</Txt>
      <Button title={iki('Anladım', 'Got it')} onPress={back} style={{ marginTop: 20 }} />
    </Screen>
  );
}
