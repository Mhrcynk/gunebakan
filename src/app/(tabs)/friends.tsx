import { router } from 'expo-router';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { EmptySeat } from '@/components/Duo';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { Press } from '@/components/motion';
import { Calls } from '@/components/News';
import { PersonRow, WhatTheySee } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { Chevron, TabHead } from '@/components/Head';
import { Button, IconButton, Txt } from '@/components/ui';
import { DAY, formatDay, localToday, mondayOf } from '@/lib/calendar';
import { isLive } from '@/lib/chains';
import { andList, friendLine, groupLine, partsOf, seatsOf, startsLine } from '@/lib/together';
import { useInvite } from '@/state/useInvite';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Bağlantının ne kadar daha açık olduğu */
const linkNote = (until: number, zincir?: string) => {
  const left = Math.ceil((until - Date.now()) / DAY);
  const when = left < 1 ? 'Süresi doldu' : left === 1 ? 'Yarın kapanır' : `${formatDay(localToday(new Date(until)))} gününe kadar açık`;
  return zincir ? `${zincir}. ${when}` : when;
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
        <EmptySeat size={150} />
        <Txt style={{ textAlign: 'center', marginTop: 10 }}>Bir zinciri en çok dört kişi yan yana yürütür, herkes kendi halkasını kapatır. Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.</Txt>
      </View>
      {cloud.status !== 'none' && <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 20 }} />}
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}

const Top = ({ add }: { add?: boolean }) => <TabHead ring title="Birlikte">{add && <IconButton ring="full" icon="plus" label="Arkadaş ekle" onPress={() => router.push('/invite')} />}</TabHead>;

function List() {
  const { state, today, together } = useStore();
  const { friends, links } = together;
  const { busy, error, send } = useInvite();
  const week = mondayOf(today);
  const none = !!friends && !friends.length && !links.length;
  const shared = state.chains.filter((c) => isLive(c, today)).flatMap((c) => { const g = together.groupOf(c); return g ? [{ c, g }] : []; });
  const chainNote = ({ c, g }: (typeof shared)[number]) => {
    if (!g.mates.length) return 'Arkadaşın bekleniyor';
    const soon = startsLine(c, g, week);
    if (soon) return soon;
    if (g.mates.length === 1) return `${g.mates[0].ad.split(' ')[0]} ile, ${friendLine(g.mates[0].chain, week, today)}`;
    return `${g.mates.length + 1} kişi, ${groupLine(partsOf(c, together.me, g, week, today), today)}`;
  };
  const friendNote = (uid: string) => {
    const names = shared.filter(({ g }) => g.mates.some((m) => m.uid === uid)).map(({ c }) => c.name);
    return names.length ? andList(names) : 'Birlikte yürüttüğünüz zincir yok';
  };
  return (
    <Screen>
      <Top add={!!friends && !none} />
      {none && (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <EmptySeat size={150} />
          <Txt style={{ textAlign: 'center', marginTop: 10 }}>Arkadaşına bir bağlantı gönder. Kabul edince burada görünür, sonra istediğin zincirine çağırırsın.</Txt>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
          <Button title={busy ? 'Bağlantı hazırlanıyor' : 'Bağlantı gönder'} disabled={busy} onPress={() => send(true)} style={{ alignSelf: 'stretch', marginTop: 20, marginBottom: 12 }} />
          <Box rows style={{ alignSelf: 'stretch' }}><Fold icon="kilit" title="Neleri görür?" note="Yalnızca adın ve resmin"><WhatTheySee friend /></Fold></Box>
        </View>
      )}
      {!friends && <Txt accessibilityLiveRegion="polite" style={{ color: color.mute, marginTop: 8 }}>Arkadaşların geliyor…</Txt>}
      {together.closed && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginVertical: 6 }}>Arkadaş listesi şu an açılamıyor. Biraz sonra yeniden dene.</Txt>}
      <Calls />
      {shared.length > 0 && <Head>Zincirleriniz</Head>}
      <Box rows>{shared.map((x) => (
        <Press key={x.c.id} to={0.985} accessibilityRole="button" accessibilityLabel={`${x.c.name}: ${chainNote(x)}`} onPress={() => router.push({ pathname: '/together/[id]', params: { id: x.c.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -2.25 }}><GroupRing r={19} slices={x.g.mates.length ? seatsOf(x.c, together.me, x.g, week, today) : [...seatsOf(x.c, together.me, x.g, week, today), { q: 0, empty: true }]} /></View>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{x.c.name}</Txt>
            <Txt kind="note">{chainNote(x)}</Txt>
          </View>
          <Chevron />
        </Press>
      ))}</Box>
      {!!friends?.length && <Head>Arkadaşların</Head>}
      <Box rows>{friends?.map((f) => <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={friendNote(f.uid)} onPress={() => router.push({ pathname: '/friend/[uid]', params: { uid: f.uid } })} />)}</Box>
      {links.length > 0 && <Head>Yanıt bekleyenler</Head>}
      <Box rows>{links.map((l) => (
        <Press key={l.kod} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/invite', params: { kod: l.kod } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 8, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -5 }}><EmptySeat size={52} /></View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>Gönderdiğin bağlantı</Txt>
            <Txt kind="note">{linkNote(l.until, l.zincir)}</Txt>
          </View>
          <Chevron />
        </Press>
      ))}</Box>
    </Screen>
  );
}
