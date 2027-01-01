import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AimRings } from '@/components/Aim';
import { aimLine, aimState } from '@/lib/aim';
import { useStage } from '@/lib/stage';
import { whyNot } from '@/state/together';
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
import { andList, friendLine, groupSay, raySent, rayWeek, seatsOf, startsLine } from '@/lib/together';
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
        <EmptySeat size={150} />
        <Txt style={{ textAlign: 'center', marginTop: 10 }}>{iki('Bir zinciri en çok dört kişi yan yana yürütür, herkes kendi halkasını kapatır. Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.', 'Up to four people run a chain side by side, and everyone closes their own ring. You both need to sign in with Google to see each other.')}</Txt>
      </View>
      {cloud.status !== 'none' && <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 20 }} />}
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}

const Top = ({ add }: { add?: boolean }) => <TabHead ring title={iki('Birlikte', 'Together')}>{add && <IconButton ring="full" icon="plus" label={iki('Arkadaş ekle', 'Add a friend')} onPress={() => router.push('/invite')} />}</TabHead>;

function List() {
  const { state, today, together } = useStore();
  const { friends, links } = together;
  const { busy, error, send } = useInvite();
  const week = mondayOf(today);
  const none = !!friends && !friends.length && !links.length;
  const shared = state.chains.filter((c) => isLive(c, today)).flatMap((c) => { const g = together.groupOf(c); return g ? [{ c, g }] : []; });
  const { width } = useStage();
  const [sending, setSending] = useState('');
  const [failure, setFailure] = useState('');
  const nearest = shared.flatMap(({ c, g }) => {
    const s = g.mates.length ? aimState(c, g, today) : null;
    return s ? [{ c, g, s }] : [];
  }).sort((a, b) => a.s.left - b.s.left)[0];
  const rays = shared.flatMap(({ c, g }) => g.mates.flatMap((m) => {
    const w = rayWeek(m, g, today);
    return w === null || raySent(m, g, w) ? [] : [{ c, m, w, key: `${c.id}-${m.uid}-${w}` }];
  }));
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
  return (
    <Screen>
      <Top add={!!friends && !none} />
      {none && (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <EmptySeat size={150} />
          <Txt style={{ textAlign: 'center', marginTop: 10 }}>{iki('Arkadaşına bir bağlantı gönder. Kabul edince burada görünür, sonra istediğin zincirine çağırırsın.', 'Send a friend a link. Once they accept, they appear here and you can invite them to any of your chains.')}</Txt>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
          <Button title={busy ? iki('Bağlantı hazırlanıyor', 'Preparing the link') : iki('Bağlantı gönder', 'Send a link')} disabled={busy} onPress={() => send(true)} style={{ alignSelf: 'stretch', marginTop: 20, marginBottom: 12 }} />
          <Box rows style={{ alignSelf: 'stretch' }}><Fold icon="kilit" title={iki('Neleri görür?', 'What do they see?')} note={iki('Yalnızca adın ve resmin', 'Only your name and picture')}><WhatTheySee friend /></Fold></Box>
        </View>
      )}
      {!friends && <Txt accessibilityLiveRegion="polite" style={{ color: color.mute, marginTop: 8 }}>{iki('Arkadaşların geliyor…', 'Your friends are loading…')}</Txt>}
      {together.closed && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginVertical: 6 }}>{iki('Arkadaş listesi şu an açılamıyor. Biraz sonra yeniden dene.', 'The friends list can’t be opened right now. Try again in a while.')}</Txt>}
      <Calls />
      {nearest && (
        <Box style={{ marginTop: 12, backgroundColor: color.sand, borderColor: color.tint }}>
          <Press accessibilityRole="button" onPress={() => router.push({ pathname: '/aim/[id]', params: { id: nearest.c.id } })} style={{ padding: 16 }}>
            <Txt kind="note" style={{ color: color.own }}>{iki('Ortak hedefiniz', 'Shared goal')} · {nearest.c.name}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Txt kind="title" style={{ flex: 1 }}>{nearest.s.aim.ad}</Txt>
              <Chevron />
            </View>
            <Txt style={{ fontFamily: font.strong }}>{nearest.s.done} / {nearest.s.aim.n} · {aimLine(nearest.s)}</Txt>
            {nearest.s.kind === 'going' && <View style={{ marginTop: 10 }}><AimRings live width={Math.min(width, 430) - 88} n={nearest.s.aim.n} done={nearest.s.done} chain={nearest.c} g={nearest.g} /></View>}
          </Press>
        </Box>
      )}
      {rays.map(({ c, m, w, key }) => (
        <View key={key} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <View style={{ flex: 1, minWidth: 130 }}>
            <Txt kind="strong">{m.ad}</Txt>
            <Txt kind="note">{c.name} · {w === week ? iki('Halkasını kapattı', 'Closed their ring') : iki('Geçen haftayı kapattı', 'Closed last week')}</Txt>
          </View>
          <Button small title={sending === key ? iki('Gönderiliyor', 'Sending') : iki('Işın gönder', 'Send a ray')} disabled={!!sending} accessibilityLabel={iki(`${c.name} için ${m.ad} arkadaşına ışın gönder`, `Send a ray to ${m.ad} for ${c.name}`)} onPress={async () => {
            setSending(key);
            setFailure('');
            try { await together.sendRay(c, m, w); }
            catch (e) { setFailure(whyNot(e)); }
            finally { setSending(''); }
          }} />
        </View>
      ))}
      {!!failure && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 8 }}>{failure}</Txt>}
      {shared.length > 0 && <Head>{iki('Zincirleriniz', 'Your shared chains')}</Head>}
      <Box rows>{shared.map((x) => (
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
