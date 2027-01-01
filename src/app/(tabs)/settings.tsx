import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Enter, Press } from '@/components/motion';
import { Person } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Chevron, TabHead } from '@/components/Head';
import { WholeSun } from '@/components/YearSun';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { loss } from '@/lib/backupFile';
import { aimLine, aimState, doneList, doneNote } from '@/lib/aim';
import { monthKey, monthPage, monthSum, monthTitle } from '@/lib/month';
import { mondayOf } from '@/lib/calendar';
import { allPages, wholeSun } from '@/lib/chains';
import { chainsIn, openYear } from '@/lib/yearPage';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

const Head = ({ children }: { children: string }) => <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>{children}</Txt>;

/** Ben: adın ve resmin, birikmiş emeğin ve defterin */
export default function Settings() {
  const { state, today, cloud, together } = useStore();
  const old = state.chains.filter((c) => c.archived).length;
  const pages = state.chains.flatMap(allPages);
  const lines = pages.length;
  const quote = pages.sort((a, b) => b.week - a.week).find((p) => p.line.trim())?.line;
  const ay = monthKey(today);
  const month = monthPage(state.chains, cloud.sisters, ay);
  const goals = state.chains.flatMap((chain) => {
    const group = together.groupOf(chain);
    const aim = chain.archived ? null : aimState(chain, group, today);
    const done = doneList({ ...chain, yapilan: { ...chain.yapilan, ...group?.did } })[0];
    return aim || done ? [{ chain, aim, done, shared: !!group?.mates.length }] : [];
  });
  // Dokununca açılan Yıl sayfası da bu yılı gösterir
  const year = openYear(state.chains, today);
  const sun = useMemo(() => (year === undefined ? [] : wholeSun(chainsIn(state.chains, year, today), year)), [state.chains, year, today]);
  const rays = sun.filter((w) => w.n).length;
  return (
    <Screen>
      <TabHead title={iki('Ben', 'Me')} room={48}>
        <IconButton icon="gear" label={iki('Ayarlar', 'Settings')} onPress={() => router.push('/preferences')} />
      </TabHead>
      {cloud.status === 'in' && (
        <Box rows><Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`${together.me.ad}, adını ve resmini değiştir`, `${together.me.ad}, change your name and picture`)} onPress={() => router.push('/profile')} style={{ paddingVertical: 14 }}>
          <Person pic={together.me.resim} name={together.me.ad} note={cloud.email} noteLines={1} right={<Chevron />} />
        </Press></Box>
      )}
      {!!cloud.error && <Enter><Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{cloud.error}</Txt></Enter>}
      <Head>{iki('Emeğin', 'Your progress')}</Head>
      <Box rows>
      {year === undefined ? (
        <Row icon="yil" title={iki('Yıl sayfası', 'Year page')} note={iki('Bütün zincirlerin tek kâğıtta', 'All your chains on one sheet')} onPress={() => router.push('/year')} />
      ) : (
        <Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`${year} güneşin: ${rays ? `${rays} haftada halka kapattın` : 'ilk ışınını bekliyor'}. Yıl sayfasını aç`, `Your ${year} sun: ${rays ? `you closed a ring in ${cogul(rays, 'week')}` : 'waiting for its first ray'}. Open the year page`)} onPress={() => router.push('/year')} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: color.line }}>
          <WholeSun size={160} weeks={sun} now={mondayOf(today)} />
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <View style={{ flex: 1, paddingRight: 14 }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{iki(`${year} güneşin`, `Your ${year} sun`)}</Txt>
              <Txt kind="note">{rays ? iki('Halka kapattıkça ışınların uzar', 'Its rays grow as you close rings') : iki('İlk halkan ilk ışını ekler', 'Your first ring adds the first ray')}</Txt>
            </View>
            <Chevron />
          </View>
        </Press>
      )}
      <Row icon="takvim" title={monthTitle(ay, today)} note={monthSum(month)} onPress={() => router.push({ pathname: '/month/[ay]', params: { ay } })} />
      <Row icon="bayrak" title={iki('Biten zincirler', 'Ended chains')} note={old ? iki(`${old} zincir`, cogul(old, 'chain')) : iki('Henüz yok', 'None yet')} onPress={() => router.push('/archive')} />
      <Row icon="defter" title={iki('Defterin', 'Your notebook')} note={lines ? iki(`Kapanan haftalardan ${lines} cümle`, `${cogul(lines, 'sentence')} from closed weeks`) : iki('Cümlelerin ve ayların sayfası', 'Sentences and month pages')} onPress={() => router.push('/book')} />
      </Box>
      {!!quote && (
        <Press accessibilityRole="button" onPress={() => router.push('/book')} style={{ borderRadius: 20, backgroundColor: color.sand, padding: 16, marginTop: 12 }}>
          <Txt kind="note">{iki('Defterinden', 'From your notebook')}</Txt>
          <Txt numberOfLines={3} style={{ fontFamily: font.book, fontSize: 19, lineHeight: 26, marginTop: 4 }}>“{quote}”</Txt>
        </Press>
      )}
      {!!goals.length && <Head>{iki('Zincirlerinin ucunda', 'At the end of your chains')}</Head>}
      <Box rows>
        {goals.map(({ chain, aim, shared }) => aim && (
          <Row key={chain.id} icon="uc" title={aim.aim.ad} note={`${chain.name}${shared ? iki(' · Birlikte', ' · Together') : ''} · ${aimLine(aim)}`} onPress={() => router.push({ pathname: '/aim/[id]', params: { id: chain.id } })} />
        ))}
        {goals.map(({ chain, done }) => done && (
          <Row key={`done-${chain.id}`} icon="uc" title={done.ad} note={`${chain.name} · ${doneNote(done, today)}`} onPress={() => router.push({ pathname: '/aim/[id]', params: { id: chain.id } })} />
        ))}
      </Box>
      {cloud.status !== 'in' && cloud.status !== 'none' && (
        <Card style={{ marginTop: 12 }}>
          <Txt kind="strong">{iki('Kayıtların yalnızca bu cihazda', 'Your record is only on this device')}</Txt>
          <Txt style={{ marginTop: 2 }}>{iki(`${state.chains.length ? `${loss()} ` : ''}Giriş yaparsan zincirlerin hesabında saklanır, her cihazda açılır.`, `${state.chains.length ? `${loss()} ` : ''}If you sign in, your chains are kept in your account and open on every device.`)}</Txt>
          <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 14 }} />
        </Card>
      )}
    </Screen>
  );
}
