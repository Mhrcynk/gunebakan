import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { EmptySeat } from '@/components/Duo';
import { Fold } from '@/components/Fold';
import { Enter } from '@/components/motion';
import { Avatar } from '@/components/Avatar';
import { Person, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Back, PageHead } from '@/components/Head';
import { Button, Card, Txt } from '@/components/ui';
import { formatDay, localToday } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import { copyLink, shareLink } from '@/lib/share';
import type { Link } from '@/lib/together';
import { useStore } from '@/state/store';
import { inviteText, useInvite } from '@/state/useInvite';
import { usePush } from '@/state/usePush';
import { linkUrl, whyNot } from '@/state/together';
import { color, font } from '@/theme';
import { iki } from '../../ortak/dil';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Arkadaş ekleme bağlantısı: gönder, bekle. Zincire çağıran bağlantı zincirin çağırma ekranından gönderilir */
export default function Invite() {
  const { kod } = useLocalSearchParams<{ kod?: string }>();
  const { cloud, together, state } = useStore();
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={iki('Arkadaşını bir kez eklersin, sonra istediğin zinciri yan yana yürütürsünüz.', 'You add your friend once, then you can run any chain side by side.')} />;
  if (!kod) return <Ready />;
  const link = together.links.find((l) => l.kod === kod);
  if (link) return <Waiting link={link} chain={state.chains.find((c) => c.ortak?.kod === link.grup)} />;
  return (
    <Screen>
      <PageHead title={iki('Bağlantı', 'Link')} onBack={back} />
      <Txt>{together.friends ? iki('Bu bağlantı kabul edilmiş ya da geri çekilmiş.', 'This link has been accepted or withdrawn.') : iki('Bağlantın geliyor…', 'Your link is loading…')}</Txt>
      {!!together.friends && <Button title={iki('Arkadaşlarına bak', 'See your friends')} look="outline" onPress={() => router.dismissTo('/friends')} style={{ marginTop: 18 }} />}
    </Screen>
  );
}

function Ready() {
  const { state, together } = useStore();
  const { busy, error, send } = useInvite();
  const google = !state.profile.ad && !state.profile.resim;
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={busy ? iki('Bağlantı hazırlanıyor', 'Preparing the link') : iki('Bağlantı gönder', 'Send a link')} disabled={busy} onPress={() => send()} />
        </>
      }
    >
      <PageHead title={iki('Arkadaş ekle', 'Add a friend')} icon="close" onBack={back} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 14 }}>
        <Avatar pic={together.me.resim} size={92} />
        <View style={{ marginLeft: -14 }}><EmptySeat size={114} /></View>
      </View>
      {[iki('Bağlantıyı arkadaşına gönder.', 'Send the link to your friend.'), iki('Bağlantıyı açıp giriş yapınca listene gelir.', 'When they open it and sign in, they join your list.'), iki('Onu istediğin zincirine çağır.', 'Invite them to any of your chains.')].map((t, i) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ fontFamily: font.heavy, fontSize: 15, lineHeight: 20 }}>{i + 1}</Txt></View>
          <Txt style={{ flex: 1 }}>{t}</Txt>
        </View>
      ))}
      <Txt kind="label" style={{ marginTop: 20, marginBottom: 10 }}>{iki('Seni böyle görecek', 'They’ll see you like this')}</Txt>
      <Person pic={together.me.resim} name={together.me.ad} note={google ? iki('Google adın ve resmin', 'Your Google profile') : iki('Seçtiğin ad ve resim', 'The name and picture you chose')} right={<Button small look="outline" title={iki('Değiştir', 'Change')} accessibilityLabel={iki('Adını ve resmini değiştir', 'Change your name and picture')} onPress={() => router.push('/profile')} />} />
      <Box rows style={{ marginTop: 14 }}><Fold icon="kilit" title={iki('Neleri görür?', 'What do they see?')} note={iki('Yalnızca adın ve resmin', 'Only your name and picture')}><WhatTheySee friend /></Fold></Box>
    </Screen>
  );
}

function Waiting({ link, chain }: { link: Link; chain?: Chain }) {
  const { sent } = useLocalSearchParams<{ sent?: string }>();
  const { together } = useStore();
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const late = Date.now() >= link.until;
  const url = linkUrl(link.kod);
  const send = async () => {
    const r = await shareLink(inviteText(link.zincir, chain?.quit), url);
    if (r === 'copied') setNote(iki('Bağlantı kopyalandı. Arkadaşına yapıştırıp gönder.', 'Link copied. Paste it and send it to your friend.'));
    if (r !== 'no') router.setParams({ sent: '1' });
  };
  const again = async () => {
    setBusy(true);
    setNote('');
    try {
      const kod = await together.invite(chain);
      together.unlink({ ...link, grup: undefined }).catch(() => {});
      router.setParams({ kod, sent: '' });
    } catch (e) {
      setNote(whyNot(e));
    }
    setBusy(false);
  };
  const cancel = () => together.unlink(link).then(back, (e) => (setAsking(false), setNote(whyNot(e))));
  return (
    <Screen
      footer={
        asking ? (
          // Soru altta sorulur ki kısa ekranda düğmelerin arkasında kalmasın
          <Enter y={10}>
            <Txt kind="strong" style={{ textAlign: 'center' }}>{late ? iki('Bağlantı silinsin mi?', 'Delete the link?') : iki('Bağlantı geri çekilsin mi?', 'Withdraw the link?')}</Txt>
            <Txt style={{ textAlign: 'center', marginTop: 2, marginBottom: 12 }}>{iki('Gönderdiğin bağlantı bir daha açılmaz.', 'The link you sent won’t open again.')}</Txt>
            <Button look="danger" title={late ? iki('Evet, sil', 'Yes, delete') : iki('Evet, geri çek', 'Yes, withdraw')} onPress={cancel} />
            <Button look="text" title={iki('Vazgeç', 'Cancel')} onPress={() => setAsking(false)} style={{ marginTop: 6 }} />
          </Enter>
        ) : (
          <>
            {!!note && <Txt kind="note" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{note}</Txt>}
            <Button title={late ? iki('Yeni bağlantı hazırla', 'Prepare a new link') : sent ? iki('Bağlantıyı yeniden gönder', 'Send the link again') : iki('Bağlantıyı gönder', 'Send the link')} disabled={busy} onPress={late ? again : send} />
            {!late && <Button title={iki('Bağlantıyı kopyala', 'Copy the link')} look="outline" onPress={() => copyLink(url).then((r) => setNote(r === 'copied' ? iki('Bağlantı kopyalandı.', 'Link copied.') : iki('Kopyalanamadı. Gönder düğmesini dene.', 'It couldn’t be copied. Try the Send button.')))} />}
          </>
        )
      }
    >
      <Back onPress={back} />
      <View style={{ alignItems: 'center', paddingTop: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Avatar pic={together.me.resim} size={104} />
          <EmptySeat size={130} />
        </View>
        <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 18 }}>{late ? iki('Bağlantının süresi doldu', 'Your link has expired') : sent ? iki('Bağlantın yolda', 'Your link is on its way') : iki('Bağlantın hazır', 'Your link is ready')}</Txt>
        <Txt style={{ textAlign: 'center', marginTop: 8 }}>
          {late
            ? iki('Bağlantı 7 gün açık kaldı, kabul eden olmadı. Yenisini hazırlayabilirsin.', 'The link was open for 7 days and nobody accepted it. You can prepare a new one.')
            : iki(`Arkadaşın dokunup girince listende belirir${link.zincir ? ` ve ${link.zincir} zincirine katılır` : ''}. Bağlantı tek kişi içindir, ${formatDay(localToday(new Date(link.until)))} gününe kadar açık.`, `When your friend taps it and signs in, they appear on your list${link.zincir ? ` and join ${link.zincir}` : ''}. The link is for one person and stays open until ${formatDay(localToday(new Date(link.until)))}.`)}
        </Txt>
      </View>
      {!late && !asking && <Haber />}
      <View style={{ marginTop: 14 }}>{!asking && <Button title={late ? iki('Bağlantıyı sil', 'Delete the link') : iki('Bağlantıyı geri çek', 'Withdraw the link')} look="text" onPress={() => setAsking(true)} />}</View>
    </Screen>
  );
}

/** Bildirimi kapalı olan, arkadaşı kabul edince haber almayı buradan açar. Zaten açıksa hiç görünmez */
function Haber() {
  const { state, dispatch } = useStore();
  const push = usePush();
  const open = push.on && state.notify.friends;
  const [seen, setSeen] = useState(false);
  if (!seen && push.web && push.ready && !open) setSeen(true);
  if (!seen) return null;
  const change = async () => {
    if (open) return dispatch({ type: 'notify', kind: 'friends', on: false });
    if (!state.notify.friends) dispatch({ type: 'notify', kind: 'friends', on: true });
    if (!push.on) await push.toggle();
  };
  return (
    <Enter y={8}>
      <Box rows style={{ marginTop: 20 }}>
        <Row bare title={iki('Kabul edince haber ver', 'Tell me when they accept')} note={push.error || (open ? iki('Bu telefona bildirim gelecek', 'This phone will be notified') : iki('Bu telefona bildirim gelir', 'Notifies this phone'))} on={open} disabled={push.busy} onPress={change} />
      </Box>
    </Enter>
  );
}
