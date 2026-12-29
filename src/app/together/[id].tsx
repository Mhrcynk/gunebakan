import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';


import { EmptySeat, FaceRing } from '@/components/Duo';
import { Collapse, Enter } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { formatDay, localToday, mondayOf, toISO } from '@/lib/calendar';
import { friendLine, INVITE_URL, inviteState, sharedWeeks, sinceText } from '@/lib/together';
import { copyLink, shareLink } from '@/lib/share';
import { useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bir zincirin arkadaşı: davet et, bekle, birlikte. Hangisi olduğu ortak kayıttan anlaşılır. */
export default function TogetherScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cloud, together, today } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  if (cloud.status !== 'in') return <SignInFirst name={chain.name} />;
  const pair = together.pairOf(chain);
  if (!chain.ortak?.kod) return <Invite id={id} />;
  if (!pair)
    return (
      <Screen>
        <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
        <Txt kind="display" accessibilityRole="header">Birlikte</Txt>
        <Txt style={{ marginTop: 10 }}>{chain.ortak.ad ? `${chain.ortak.ad} ile ortak kaydın geliyor…` : 'Davetin geliyor…'}</Txt>
        <Txt kind="note" style={{ marginTop: 6 }}>Gelmezse internetini kontrol et. Zincirin bu cihazda durur.</Txt>
      </Screen>
    );
  if (together.friendOf(chain)) return <Paired id={id} today={today} />;
  return <Waiting id={id} />;
}

function SignInFirst({ name }: { name: string }) {
  const { cloud } = useStore();
  return (
    <Screen footer={cloud.status === 'none' ? undefined : <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} />}>
      <IconButton icon="close" label="Kapat" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Arkadaşla yap</Txt>
      <Txt style={{ marginTop: 8 }}>{name} zincirini bir arkadaşınla yan yana yürütebilirsin. Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.</Txt>
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}

function Invite({ id }: { id: string }) {
  const { state, together } = useStore();
  const chain = useChain(id)!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const google = !state.profile.ad && !state.profile.resim;
  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const url = await together.invite(chain);
      if ((await shareLink(textFor(chain.name, !!chain.quit), url)) !== 'no') router.setParams({ sent: '1' });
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
          <Button title={busy ? 'Davet hazırlanıyor' : 'Davet gönder'} disabled={busy} onPress={send} />
        </>
      }
    >
      <IconButton icon="close" label="Kapat" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Arkadaşla yap</Txt>
      <Txt style={{ marginTop: 8 }}>{chain.name} zincirini bir arkadaşınla yan yana yürüt. Herkes kendi halkasını kapatır, onun boş günü seninkini bozmaz.</Txt>
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 10 }}>Seni böyle görecek</Txt>
      <Person pic={together.me.resim} name={together.me.ad} note={google ? 'Google’daki adın ve resmin' : 'Seçtiğin ad ve resim'} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
      <Txt kind="label" style={{ marginTop: 24 }}>Arkadaşın neyi görür?</Txt>
      <WhatTheySee />
    </Screen>
  );
}
const textFor = (name: string, quit: boolean) => (quit ? 'Bir şeyi birlikte bırakalım mı? Günebakan’da yan yana gidelim:' : `${name} zincirimi Günebakan’da birlikte yürütelim mi?`);

function Waiting({ id }: { id: string }) {
  const { sent } = useLocalSearchParams<{ sent?: string }>();
  const { together, today } = useStore();
  const chain = useChain(id)!;
  const pair = together.pairOf(chain)!;
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const late = Date.now() >= pair.bitis;
  const url = INVITE_URL + chain.ortak!.kod;
  const send = async () => {
    const r = await shareLink(textFor(chain.name, !!chain.quit), url);
    if (r === 'copied') setNote('Bağlantı kopyalandı. Arkadaşına yapıştırıp gönder.');
    if (r !== 'no') router.setParams({ sent: '1' });
  };
  const again = async () => {
    setBusy(true);
    setNote('');
    await together.invite(chain).then(() => router.setParams({ sent: '' }), (e) => setNote(whyNot(e)));
    setBusy(false);
  };
  return (
    <Screen
      footer={
        asking ? (
          // Soru altta sorulur ki kısa ekranda düğmelerin arkasında kalmasın
          <Enter y={10}>
            <Txt kind="strong" style={{ textAlign: 'center' }}>Davet geri çekilsin mi?</Txt>
            <Txt style={{ textAlign: 'center', marginTop: 2, marginBottom: 12 }}>Gönderdiğin bağlantı bir daha açılmaz.</Txt>
            <Button look="danger" title="Evet, geri çek" onPress={() => (together.end(chain), back())} />
            <Button look="text" title="Vazgeç" onPress={() => setAsking(false)} style={{ marginTop: 6 }} />
          </Enter>
        ) : (
        <>
          {!!note && <Txt kind="note" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{note}</Txt>}
          <Button title={late ? 'Yeni davet hazırla' : sent ? 'Bağlantıyı yeniden gönder' : 'Bağlantıyı gönder'} disabled={busy} onPress={late ? again : send} />
          {!late && <Button title="Bağlantıyı kopyala" look="outline" onPress={() => copyLink(url).then((r) => setNote(r === 'copied' ? 'Bağlantı kopyalandı.' : 'Kopyalanamadı. Gönder düğmesini dene.'))} />}
        </>
        )
      }
    >
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <View style={{ alignItems: 'center', paddingTop: 24 }}>
        <View style={{ flexDirection: 'row' }}>
          <FaceRing chain={chain} week={mondayOf(today)} today={today} pic={together.me.resim} size={136} />
          <EmptySeat size={136} />
        </View>
        <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 18 }}>{late ? 'Davetin süresi doldu' : sent ? 'Davetin yolda' : 'Davetin hazır'}</Txt>
        <Txt style={{ textAlign: 'center', marginTop: 8 }}>
          {late ? 'Bağlantı 7 gün açık kaldı, katılan olmadı. Aynı zincir için yenisini hazırlayabilirsin.' : `Arkadaşın bağlantıya dokunup girince resmi ve halkası burada belirir. Bağlantı tek kişi içindir, ${formatDay(localToday(new Date(pair.bitis)))} gününe kadar açık.`}
        </Txt>
      </View>
      <View style={{ marginTop: 14 }}>
        {!asking && <Button title="Daveti geri çek" look="text" onPress={() => setAsking(true)} />}
      </View>
    </Screen>
  );
}

function Paired({ id, today }: { id: string; today: number }) {
  const { together } = useStore();
  const chain = useChain(id)!;
  const f = together.friendOf(chain)!;
  const [asking, setAsking] = useState(false);
  const week = mondayOf(today);
  const n = sharedWeeks(chain, f, today).length;
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 14 }}>Birlikte</Txt>
      <Person pic={f.resim} name={f.ad} note={sinceText(f)} size={64} />
      <Card style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 }}>
        <FaceRing chain={f.chain} week={week} today={today} pic={f.resim} size={92} hot={!!f.chain.days[toISO(today)]} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong">{f.chain.name}</Txt>
          <Txt>{friendLine(f.chain, week, today)}</Txt>
        </View>
      </Card>
      <Txt style={{ marginTop: 14 }}>{n ? `Şimdiye kadar ${n} haftayı birlikte kapattınız.` : 'İkiniz de aynı hafta kapatınca halkalarınız birbirine geçer.'}</Txt>
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 10 }}>Seni böyle görüyor</Txt>
      <Person pic={together.me.resim} name={together.me.ad} note={`${chain.name} zinciri`} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
      <Txt kind="label" style={{ marginTop: 24 }}>Senden neyi görüyor?</Txt>
      <WhatTheySee />
      <View style={{ marginTop: 22 }}>
        <Collapse open={!asking}><Button title="Birlikte yapmayı bırak" look="outline" onPress={() => setAsking(true)} /></Collapse>
        <Collapse open={asking}>
          <Card>
            <Txt kind="strong">{f.ad} ile birlikte yapmayı bırakıyor musun?</Txt>
            <Txt style={{ marginTop: 4 }}>Zincirin ve günlerin sende kalır. Birbirinizi göremezsiniz, birlikte kapanan haftaların işareti kalkar. {f.ad} uygulamayı açınca ayrıldığını görür.</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <Button small title="Evet, bırak" onPress={() => (together.end(chain), router.dismissTo('/'))} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(false)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}
