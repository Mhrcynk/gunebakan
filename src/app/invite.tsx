import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptySeat } from '@/components/Duo';
import { Fold } from '@/components/Fold';
import { Enter } from '@/components/motion';
import { Avatar } from '@/components/Avatar';
import { Person, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { formatDay, localToday } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import { copyLink, shareLink } from '@/lib/share';
import type { Link } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { usePush } from '@/state/usePush';
import { linkUrl, whyNot } from '@/state/together';
import { color, font } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const textFor = (name?: string, quit?: boolean) => (!name ? 'Günebakan’da arkadaş olalım, zincirlerimizi yan yana yürütelim:' : quit ? 'Bir şeyi birlikte bırakalım mı? Günebakan’da yan yana gidelim:' : `${name} zincirimi Günebakan’da birlikte yürütelim mi?`);

/** Arkadaş ekleme bağlantısı: hazırla, gönder, bekle. id verilirse kabul eden o zincire de çağrılır */
export default function Invite() {
  const { id, kod } = useLocalSearchParams<{ id?: string; kod?: string }>();
  const { cloud, together, state } = useStore();
  const chain = useChain(id);
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={chain ? `${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.` : 'Arkadaşını bir kez eklersin, sonra istediğin zinciri yan yana yürütürsünüz.'} />;
  if (!kod) return <Ready chain={chain} />;
  const link = together.links.find((l) => l.kod === kod);
  if (link) return <Waiting link={link} chain={state.chains.find((c) => c.ortak?.kod === link.grup)} />;
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Bağlantı</Txt>
      <Txt style={{ marginTop: 10 }}>{together.friends ? 'Bu bağlantı kabul edilmiş ya da geri çekilmiş.' : 'Bağlantın geliyor…'}</Txt>
      {!!together.friends && <Button title="Arkadaşlarına bak" look="outline" onPress={() => router.replace('/friends')} style={{ marginTop: 18 }} />}
    </Screen>
  );
}

function Ready({ chain }: { chain?: Chain }) {
  const { state, together } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const google = !state.profile.ad && !state.profile.resim;
  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const kod = await together.invite(chain);
      const sent = (await shareLink(textFor(chain?.name, chain?.quit), linkUrl(kod))) !== 'no';
      router.setParams({ kod, id: undefined, ...(sent ? { sent: '1' } : null) });
    } catch (e) {
      setError(whyNot(e));
      setBusy(false);
    }
  };
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={busy ? 'Bağlantı hazırlanıyor' : 'Bağlantı gönder'} disabled={busy} onPress={send} />
        </>
      }
    >
      <IconButton icon="close" label="Kapat" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">{chain ? 'Arkadaşla yap' : 'Arkadaş ekle'}</Txt>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 14 }}>
        <Avatar pic={together.me.resim} size={92} />
        <View style={{ marginLeft: -14 }}><EmptySeat size={114} /></View>
      </View>
      {(chain
        ? ['Bağlantıyı arkadaşına gönder.', `Açınca arkadaşın olur ve ${chain.name} zincirine katılır.`, 'Herkes kendi halkasını kapatır, boş gün ötekininkini bozmaz.']
        : ['Bağlantıyı arkadaşına gönder.', 'Açıp girince listende belirir.', 'Onu istediğin zincirine çağır.']
      ).map((t, i) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ fontFamily: font.heavy, fontSize: 15, lineHeight: 20 }}>{i + 1}</Txt></View>
          <Txt style={{ flex: 1 }}>{t}</Txt>
        </View>
      ))}
      <Txt kind="label" style={{ marginTop: 20, marginBottom: 10 }}>Seni böyle görecek</Txt>
      <Person pic={together.me.resim} name={together.me.ad} note={google ? 'Google’daki adın ve resmin' : 'Seçtiğin ad ve resim'} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
      <View style={{ marginTop: 10, borderTopWidth: 1, borderColor: color.line }}><Fold icon="kilit" title="Senden neyi görür?" note={chain ? 'Adın, resmin ve bu zincirin günleri' : 'Yalnızca adın ve resmin'}><WhatTheySee friend={!chain} /></Fold></View>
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
    const r = await shareLink(textFor(link.zincir, chain?.quit), url);
    if (r === 'copied') setNote('Bağlantı kopyalandı. Arkadaşına yapıştırıp gönder.');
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
            <Txt kind="strong" style={{ textAlign: 'center' }}>{late ? 'Bağlantı silinsin mi?' : 'Bağlantı geri çekilsin mi?'}</Txt>
            <Txt style={{ textAlign: 'center', marginTop: 2, marginBottom: 12 }}>Gönderdiğin bağlantı bir daha açılmaz.</Txt>
            <Button look="danger" title={late ? 'Evet, sil' : 'Evet, geri çek'} onPress={cancel} />
            <Button look="text" title="Vazgeç" onPress={() => setAsking(false)} style={{ marginTop: 6 }} />
          </Enter>
        ) : (
          <>
            {!!note && <Txt kind="note" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{note}</Txt>}
            <Button title={late ? 'Yeni bağlantı hazırla' : sent ? 'Bağlantıyı yeniden gönder' : 'Bağlantıyı gönder'} disabled={busy} onPress={late ? again : send} />
            {!late && <Button title="Bağlantıyı kopyala" look="outline" onPress={() => copyLink(url).then((r) => setNote(r === 'copied' ? 'Bağlantı kopyalandı.' : 'Kopyalanamadı. Gönder düğmesini dene.'))} />}
          </>
        )
      }
    >
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <View style={{ alignItems: 'center', paddingTop: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Avatar pic={together.me.resim} size={104} />
          <EmptySeat size={130} />
        </View>
        <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 18 }}>{late ? 'Bağlantının süresi doldu' : sent ? 'Bağlantın yolda' : 'Bağlantın hazır'}</Txt>
        <Txt style={{ textAlign: 'center', marginTop: 8 }}>
          {late
            ? 'Bağlantı 7 gün açık kaldı, kabul eden olmadı. Yenisini hazırlayabilirsin.'
            : `Arkadaşın dokunup girince listende belirir${link.zincir ? ` ve ${link.zincir} zincirine katılır` : ''}. Bağlantı tek kişi içindir, ${formatDay(localToday(new Date(link.until)))} gününe kadar açık.`}
        </Txt>
      </View>
      {!late && !asking && <Haber />}
      <View style={{ marginTop: 14 }}>{!asking && <Button title={late ? 'Bağlantıyı sil' : 'Bağlantıyı geri çek'} look="text" onPress={() => setAsking(true)} />}</View>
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
      <Card style={{ marginTop: 20, paddingVertical: 0 }}>
        <Row bare title="Kabul edince haber ver" note={push.error || (open ? 'Bu telefona bildirim gelecek' : 'Bu telefona bildirim gelir')} on={open} disabled={push.busy} onPress={change} />
      </Card>
    </Enter>
  );
}
