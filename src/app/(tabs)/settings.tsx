import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Collapse, Enter, Press } from '@/components/motion';
import { Person } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Chevron, TabHead } from '@/components/Head';
import { WholeSun } from '@/components/YearSun';
import { Button, Card, Txt } from '@/components/ui';
import { canBackup, loss } from '@/lib/backupFile';
import { canGrow, useLook } from '@/lib/look';
import { openPrivacy } from '@/lib/openSister';
import { mondayOf } from '@/lib/calendar';
import { allPages, isLive, wholeSun } from '@/lib/chains';
import { deviceId, stopPush } from '@/lib/push';
import { shareApp } from '@/lib/share';
import { andList } from '@/lib/together';
import { chainsIn, openYear } from '@/lib/yearPage';
import { usePush } from '@/state/usePush';
import { leaveNote, showsLeave } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

const looks = () => ({ cihaz: iki('Cihaza uyar', 'Same as device'), acik: iki('Açık', 'Light'), koyu: iki('Koyu', 'Dark') });
const Head = ({ children }: { children: string }) => <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>{children}</Txt>;

/** Ben: adın ve resmin, birikmiş emeğin, uygulamanın ayarları. Hesaptan çıkış en altta durur */
export default function Settings() {
  const { state, today, dispatch, cloud, together } = useStore();
  const push = usePush();
  const look = useLook();
  const kinds = [state.notify.daily && iki('günlük', 'daily'), state.notify.weekly && iki('haftalık', 'weekly'), push.web && state.notify.friends && iki('arkadaş', 'friends')].filter((k): k is string => !!k);
  // Satır bu cihazın gerçek durumunu söyler
  const bell = push.mode === null ? ' ' : !push.on ? iki('Bu cihazda kapalı', 'Off on this device') : kinds.length === (push.web ? 3 : 2) ? iki('Hepsi açık', 'All on') : kinds.length ? iki(`Açık: ${andList(kinds)}`, `On: ${andList(kinds)}`) : iki('Hiçbiri seçili değil', 'None selected');
  const [asking, setAsking] = useState(false);
  /** Bilgisayarda bağlantı kopyalanınca satırın altında yazar */
  const [sent, setSent] = useState('');
  const [erase, setErase] = useState<'' | 'ask' | 'busy'>('');
  const live = state.chains.filter((c) => isLive(c, today)).length;
  const old = state.chains.filter((c) => c.archived).length;
  const mates = state.chains.filter((c) => c.ortak?.kod);
  const friends = together.friends ?? [];
  const lines = state.chains.reduce((n, c) => n + allPages(c).length, 0);
  // Dokununca açılan Yıl sayfası da bu yılı gösterir
  const year = openYear(state.chains, today);
  const sun = useMemo(() => (year === undefined ? [] : wholeSun(chainsIn(state.chains, year, today), year)), [state.chains, year, today]);
  const rays = sun.filter((w) => w.n).length;
  const leave = () => {
    // Çıkılan hesabın bildirimleri bu cihaza gelmeye devam etmesin. İnternet yoksa çıkış beklemez.
    stopPush().catch(() => {});
    if (cloud.devices.includes(deviceId())) cloud.saveDevice(deviceId(), null).catch(() => {});
    cloud.signOut();
    router.dismissTo('/');
  };
  return (
    <Screen>
      <TabHead title={iki('Ben', 'Me')} />
      {cloud.status === 'in' && (
        <Box rows><Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`${together.me.ad}, adını ve resmini değiştir`, `${together.me.ad}, change your name and picture`)} onPress={() => router.push('/profile')} style={{ paddingVertical: 14 }}>
          <Person pic={together.me.resim} name={together.me.ad} note={cloud.email} noteLines={1} right={<Chevron />} />
        </Press></Box>
      )}
      {cloud.status !== 'in' && cloud.status !== 'none' && (
        <Card style={{ marginTop: 12 }}>
          <Txt kind="strong">{iki('Kayıtların yalnızca bu cihazda', 'Your record is only on this device')}</Txt>
          <Txt style={{ marginTop: 2 }}>{iki(`${state.chains.length ? `${loss()} ` : ''}Giriş yaparsan zincirlerin hesabında saklanır, her cihazda açılır.`, `${state.chains.length ? `${loss()} ` : ''}If you sign in, your chains are kept in your account and open on every device.`)}</Txt>
          <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 14 }} />
        </Card>
      )}
      {!!cloud.error && <Enter><Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{cloud.error}</Txt></Enter>}
      <Head>{iki('Emeğin', 'Your progress')}</Head>
      <Box rows>
      {year === undefined ? (
        <Row icon="yil" title={iki('Yıl sayfası', 'Year page')} note={iki('Bütün zincirlerin tek kâğıtta', 'All your chains on one sheet')} onPress={() => router.push('/year')} />
      ) : (
        <Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`${year} güneşin: ${rays ? `${rays} haftada halka kapattın` : 'ilk ışınını bekliyor'}. Yıl sayfasını aç`, `Your ${year} sun: ${rays ? `you closed a ring in ${cogul(rays, 'week')}` : 'waiting for its first ray'}. Open the year page`)} onPress={() => router.push('/year')} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: color.line }}>
          <WholeSun size={196} weeks={sun} now={mondayOf(today)} />
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <View style={{ flex: 1, paddingRight: 14 }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{iki(`${year} güneşin`, `Your ${year} sun`)}</Txt>
              <Txt kind="note">{rays ? iki('Halka kapattıkça ışınların uzar', 'Its rays grow as you close rings') : iki('İlk halkan ilk ışını ekler', 'Your first ring adds the first ray')}</Txt>
            </View>
            <Chevron />
          </View>
        </Press>
      )}
      <Row icon="bayrak" title={iki('Biten zincirler', 'Ended chains')} note={old ? iki(`${old} zincir`, cogul(old, 'chain')) : iki('Henüz yok', 'None yet')} onPress={() => router.push('/archive')} />
      <Row icon="defter" title={iki('Defterin', 'Your notebook')} note={lines ? iki(`Kapanan haftalardan ${lines} cümle`, `${cogul(lines, 'sentence')} from closed weeks`) : iki('Cümlelerin ve ayların sayfası', 'Sentences and month pages')} onPress={() => router.push('/book')} />
      </Box>
      <Head>{iki('Uygulama', 'App')}</Head>
      <Box rows>
      <Row icon="zil" title={iki('Bildirimler', 'Notifications')} note={bell} onPress={() => router.push('/notifications')} />
      <Row icon="gorunum" title={iki('Görünüm ve dil', 'Look and language')} note={`${looks()[look.g]}${canGrow ? iki(`, ${look.y === 'buyuk' ? 'büyük' : 'normal'} yazı`, `, ${look.y === 'buyuk' ? 'large' : 'normal'} text`) : ''}`} onPress={() => router.push('/look')} />
      {showsLeave(state.chains, state.izin, today) && <Row icon="takvim" title={iki('İzin günlerin', 'Your days off')} note={leaveNote(state.izin, today)} onPress={() => router.push('/leave')} />}
      {live > 1 && <Row icon="sirala" title={iki('Sıralama', 'Order')} note={iki('Zincirlerinin Bugün’deki sırası', 'Chain order in Today')} onPress={() => router.push('/order')} />}
      <Row icon="ses" title={iki('Çizim sesi', 'Drawing sound')} note={iki('Gün işaretlerken çıkan ses', 'When you mark a day')} on={state.sound} onPress={() => dispatch({ type: 'sound', on: !state.sound })} />
      {canBackup && <Row icon="yedek" title={iki('Yedek', 'Backup')} note={iki('Dosyaya al ya da geri yükle', 'Save to a file or restore')} onPress={() => router.push('/backup')} />}
      <Row icon="soru" title={iki('Nasıl çalışır?', 'How it works')} note={iki('Halka, zincir ve arkadaşlar', 'Rings, chains and friends')} onPress={() => router.push('/how')} />
      <Row icon="paylas" title={iki('Uygulamayı paylaş', 'Share the app')} note={sent || iki('Bağlantısını gönder', 'Send its link')} onPress={() => shareApp().then((r) => setSent(r === 'copied' ? iki('Bağlantı kopyalandı', 'Link copied') : ''))} />
      <Row icon="kilit" title={iki('Gizlilik', 'Privacy')} note={iki('Hangi bilgi nerede durur', 'What is kept where')} onPress={openPrivacy} />
      </Box>
      {cloud.status === 'in' && (
        <View style={{ marginTop: 18 }}>
          <Collapse open={!asking && !erase}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button small title={iki('Çıkış yap', 'Sign out')} look="outline" onPress={() => setAsking(true)} style={{ flexGrow: 1, flexBasis: 140 }} />
              <Button small title={iki('Hesabımı sil', 'Delete my account')} look="danger" onPress={() => setErase('ask')} style={{ flexGrow: 1, flexBasis: 140 }} />
            </View>
          </Collapse>
          <Collapse open={!!erase}>
            <Txt kind="strong">{iki('Hesabın silinsin mi?', 'Delete your account?')}</Txt>
            <Txt style={{ marginTop: 2 }}>{iki(`Zincirlerin, notların ve yan uygulamalardaki kayıtların Google’dan ve bu cihazdan silinir.${mates.length || friends.length ? ' Arkadaşların artık seni göremez, listelerinden çıkarsın.' : ''} Geri alınamaz. Google ile bir kez daha girmen istenebilir.`, `Your chains, your notes and your records in the side apps are deleted from Google and from this device.${mates.length || friends.length ? ' Your friends can no longer see you, and you leave their lists.' : ''} This can’t be undone. You may be asked to sign in with Google once more.`)}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Button small title={erase === 'busy' ? iki('Siliniyor', 'Deleting') : iki('Evet, hepsini sil', 'Yes, delete everything')} icon="cop" look="danger" disabled={erase === 'busy'} onPress={() => { setErase('busy'); cloud.erase().then((ok) => !ok && setErase('ask')); }} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" disabled={erase === 'busy'} onPress={() => setErase('')} />
            </View>
          </Collapse>
          <Collapse open={asking}>
            <Txt kind="strong">{iki('Çıkış yapılsın mı?', 'Sign out?')}</Txt>
              <Txt style={{ marginTop: 4 }}>{iki('Yan uygulamalardan da çıkılır. Zincirlerin Google hesabında kalır, bu cihazdan kaldırılır.', 'You’ll be signed out of the side apps too. Your chains stay in your Google account and are removed from this device.')}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Button small title={iki('Evet, çık', 'Yes, sign out')} onPress={leave} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setAsking(false)} />
            </View>
          </Collapse>
        </View>
      )}
    </Screen>
  );
}
