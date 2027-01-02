import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box } from '@/components/Box';
import { EmptySeat } from '@/components/Duo';
import { Spark } from '@/components/Spark';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { Press } from '@/components/motion';
import { Calls } from '@/components/News';
import { PersonRow, WhatTheySee } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { SharedHero } from '@/components/SharedHero';
import { Chevron, Corner, EDGE, TabHead, topRoom } from '@/components/Head';
import { Button, IconButton, Txt } from '@/components/ui';
import { DAY, formatDay, localToday, mondayOf } from '@/lib/calendar';
import { isLive } from '@/lib/chains';
import { andList, friendLine, groupSay, seatsOf, startsLine } from '@/lib/together';
import { useInvite } from '@/state/useInvite';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { iki } from '../../../ortak/dil';

/** Bağlantının ne kadar daha açık olduğu */
const linkNote = (until: number) => {
  const left = Math.ceil((until - Date.now()) / DAY);
  return left < 1 ? iki('Süresi doldu', 'Expired') : left === 1 ? iki('Yarın kapanır', 'Closes tomorrow') : iki(`${formatDay(localToday(new Date(until)))} gününe kadar açık`, `Open until ${formatDay(localToday(new Date(until)))}`);
};
const Head = ({ children }: { children: string }) => <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>{children}</Txt>;

/** Birlikte: gelen çağrılar, birlikte yürüyen zincirler, arkadaşların ve yanıt bekleyen bağlantılar */
export default function Friends() {
  const { cloud } = useStore();
  if (cloud.status === 'in') return <List />;
  return (
    <Screen>
      <Top />
      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <Spark><EmptySeat size={92} /></Spark>
        <Txt style={{ textAlign: 'center', marginTop: 16 }}>{iki('Bir zinciri en çok dört kişi yan yana yürütür, herkes kendi halkasını kapatır. Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.', 'Up to four people run a chain side by side, and everyone closes their own ring. You both need to sign in with Google to see each other.')}</Txt>
      </View>
      {cloud.status !== 'none' && <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 20 }} />}
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}

const Top = ({ add }: { add?: boolean }) => <TabHead ring title={iki('Birlikte', 'Together')}>{add && <IconButton ring icon="plus" label={iki('Arkadaş ekle', 'Add a friend')} onPress={() => router.push('/invite')} />}</TabHead>;

function List() {
  const { state, today, together } = useStore();
  const { friends, links } = together;
  const { busy, error, send } = useInvite();
  const insets = useSafeAreaInsets();
  const week = mondayOf(today);
  const none = !!friends && !friends.length && !links.length;
  const shared = state.chains.filter((c) => isLive(c, today)).flatMap((c) => { const g = together.groupOf(c); return g ? [{ c, g }] : []; });
  const chainNote = ({ c, g }: (typeof shared)[number]) => {
    if (!g.mates.length) return iki('Arkadaşın bekleniyor', 'Waiting for your friend');
    const soon = startsLine(c, g, week);
    if (soon) return soon;
    if (g.mates.length === 1) return iki(`${g.mates[0].ad.split(' ')[0]} ile, ${friendLine(g.mates[0].chain, week, today)}`, `With ${g.mates[0].ad.split(' ')[0]}, ${friendLine(g.mates[0].chain, week, today)}`);
    return iki(`${g.mates.length + 1} kişi, ${groupSay(c, together.me, g, week, today)}`, `${g.mates.length + 1} people, ${groupSay(c, together.me, g, week, today)}`);
  };
  const friendNote = (uid: string) => {
    const names = shared.filter(({ g }) => g.mates.some((m) => m.uid === uid)).map(({ c }) => c.name);
    return names.length ? andList(names) : iki('Ortak zinciriniz yok', 'No shared chain yet');
  };
  // İlk ortak zincir ekranın başında büyük durur, ötekiler altında satır satır
  const lead = shared.find(({ g }) => g.mates.length > 0);
  const others = shared.filter((x) => x !== lead);
  return (
    <Screen light={lead && { top: 290, power: 0.34 }}>
      {lead ? (
        <>
          <SharedHero chain={lead.c} g={lead.g} />
          {!!friends && <View style={{ position: 'absolute', right: EDGE, top: topRoom(insets.top) }}><Corner ring><IconButton ring icon="plus" label={iki('Arkadaş ekle', 'Add a friend')} onPress={() => router.push('/invite')} /></Corner></View>}
        </>
      ) : <Top add={!!friends && !none} />}
      {none && (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Spark><EmptySeat size={92} /></Spark>
          <Txt style={{ textAlign: 'center', marginTop: 16 }}>{iki('Arkadaşına bir bağlantı gönder. Kabul edince burada görünür, sonra istediğin zincirine çağırırsın.', 'Send a friend a link. Once they accept, they appear here and you can invite them to any of your chains.')}</Txt>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
          <Button title={busy ? iki('Bağlantı hazırlanıyor', 'Preparing the link') : iki('Bağlantı gönder', 'Send a link')} disabled={busy} onPress={() => send(true)} style={{ alignSelf: 'stretch', marginTop: 20, marginBottom: 12 }} />
          <Box rows style={{ alignSelf: 'stretch' }}><Fold title={iki('Neleri görür?', 'What do they see?')} note={iki('Yalnızca adın ve resmin', 'Only your name and picture')}><WhatTheySee friend /></Fold></Box>
        </View>
      )}
      {!friends && <Txt accessibilityLiveRegion="polite" style={{ color: color.mute, marginTop: 8 }}>{iki('Arkadaşların geliyor…', 'Your friends are loading…')}</Txt>}
      {together.closed && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginVertical: 6 }}>{iki('Arkadaş listesi şu an açılamıyor. Biraz sonra yeniden dene.', 'The friends list can’t be opened right now. Try again in a while.')}</Txt>}
      <Calls />
      {others.length > 0 && <Head>{lead ? iki('Öteki zincirleriniz', 'Your other shared chains') : iki('Zincirleriniz', 'Your shared chains')}</Head>}
      <Box rows>{others.map((x) => (
        <Press key={x.c.id} to={0.985} accessibilityRole="button" accessibilityLabel={`${x.c.name}: ${chainNote(x)}`} onPress={() => router.push({ pathname: '/together/[id]', params: { id: x.c.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingVertical: 8, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -2.25 }}><GroupRing r={19} slices={x.g.mates.length ? seatsOf(x.c, together.me, x.g, week, today) : [...seatsOf(x.c, together.me, x.g, week, today), { q: 0, empty: true }]} /></View>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{x.c.name}</Txt>
            <Txt kind="note">{chainNote(x)}</Txt>
          </View>
          <Chevron />
        </Press>
      ))}</Box>
      {!!friends?.length && <Head>{iki('Arkadaşların', 'Your friends')}</Head>}
      <Box rows>{friends?.map((f) => <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={friendNote(f.uid)} noteLines={1} onPress={() => router.push({ pathname: '/friend/[uid]', params: { uid: f.uid } })} />)}</Box>
      {links.length > 0 && <Head>{iki('Yanıt bekleyenler', 'Waiting for a reply')}</Head>}
      <Box rows>{links.map((l) => (
        <Press key={l.kod} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/invite', params: { kod: l.kod } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 8, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -5 }}><EmptySeat size={52} /></View>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{l.zincir || iki('Gönderdiğin bağlantı', 'The link you sent')}</Txt>
            <Txt kind="note">{linkNote(l.until)}</Txt>
          </View>
          <Chevron />
        </Press>
      ))}</Box>
    </Screen>
  );
}
