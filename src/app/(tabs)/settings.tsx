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
import { canBackup, LOSS } from '@/lib/backupFile';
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

const LOOKS = { cihaz: 'Cihaza uyar', acik: 'Açık', koyu: 'Koyu' };
const Head = ({ children }: { children: string }) => <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>{children}</Txt>;

/** Ben: adın ve resmin, birikmiş emeğin, uygulamanın ayarları. Hesaptan çıkış en altta durur */
export default function Settings() {
  const { state, today, dispatch, cloud, together } = useStore();
  const push = usePush();
  const look = useLook();
  const kinds = [state.notify.daily && 'günlük', state.notify.weekly && 'haftalık', push.web && state.notify.friends && 'arkadaş haberleri'].filter((k): k is string => !!k);
  // Satır bu cihazın gerçek durumunu söyler
  const bell = push.mode === null ? ' ' : !push.on ? 'Bu cihazda kapalı' : kinds.length ? `Açık: ${andList(kinds)}` : 'Hiçbiri seçili değil';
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
      <TabHead title="Ben" />
      {cloud.status === 'in' && (
        <Box rows><Press to={0.985} accessibilityRole="button" accessibilityLabel={`${together.me.ad}, adını ve resmini değiştir`} onPress={() => router.push('/profile')} style={{ paddingVertical: 14 }}>
          <Person pic={together.me.resim} name={together.me.ad} note={cloud.email} noteLines={1} right={<Chevron />} />
        </Press></Box>
      )}
      {cloud.status !== 'in' && cloud.status !== 'none' && (
        <Card style={{ marginTop: 12 }}>
          <Txt kind="strong">Kayıtların yalnızca bu cihazda</Txt>
          <Txt style={{ marginTop: 2 }}>{state.chains.length ? `${LOSS} ` : ''}Giriş yaparsan zincirlerin hesabında saklanır, her cihazda açılır.</Txt>
          <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 14 }} />
        </Card>
      )}
      {!!cloud.error && <Enter><Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{cloud.error}</Txt></Enter>}
      <Head>Emeğin</Head>
      <Box rows>
      {year === undefined ? (
        <Row icon="yil" title="Yıl sayfası" note="Yılın adı ve bütün zincirlerin tek kâğıtta" onPress={() => router.push('/year')} />
      ) : (
        <Press to={0.985} accessibilityRole="button" accessibilityLabel={`${year} güneşin: ${rays ? `${rays} haftada halka kapattın` : 'ilk ışınını bekliyor'}. Yıl sayfasını aç`} onPress={() => router.push('/year')} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: color.line }}>
          <WholeSun size={196} weeks={sun} now={mondayOf(today)} />
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <View style={{ flex: 1, paddingRight: 14 }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{`${year} güneşin`}</Txt>
              <Txt kind="note">{rays ? 'Her hafta bir ışın, kapattığın halka kadar uzar. Dokununca yıl sayfan açılır' : 'Kapanan ilk halkan ilk ışını ekler. Dokununca yıl sayfan açılır'}</Txt>
            </View>
            <Chevron />
          </View>
        </Press>
      )}
      <Row icon="bayrak" title="Biten zincirler" note={old ? `${old} zincir` : 'Henüz yok'} onPress={() => router.push('/archive')} />
      <Row icon="defter" title="Defterin" note={lines ? `Kapanan haftalardan ${lines} cümle` : 'Yazdığın cümleler ve ayların sayfası'} onPress={() => router.push('/book')} />
      </Box>
      <Head>Uygulama</Head>
      <Box rows>
      <Row icon="zil" title="Bildirimler" note={bell} onPress={() => router.push('/notifications')} />
      <Row icon="gorunum" title="Görünüm" note={`${LOOKS[look.g]}${canGrow ? `, ${look.y === 'buyuk' ? 'büyük' : 'normal'} yazı` : ''}`} onPress={() => router.push('/look')} />
      {showsLeave(state.chains, state.izin, today) && <Row icon="takvim" title="İzin günlerin" note={leaveNote(state.izin, today)} onPress={() => router.push('/leave')} />}
      {live > 1 && <Row icon="sirala" title="Sıralama" note="Zincirlerin Bugün ekranındaki sırası" onPress={() => router.push('/order')} />}
      <Row icon="ses" title="Çizim sesi" note="Gün işaretlerken çıkan ses" on={state.sound} onPress={() => dispatch({ type: 'sound', on: !state.sound })} />
      {canBackup && <Row icon="yedek" title="Yedek" note="Kayıtlarını dosyaya al ya da geri yükle" onPress={() => router.push('/backup')} />}
      <Row icon="soru" title="Nasıl çalışır?" onPress={() => router.push('/how')} />
      <Row icon="paylas" title="Uygulamayı paylaş" note={sent || undefined} onPress={() => shareApp().then((r) => setSent(r === 'copied' ? 'Bağlantı kopyalandı, istediğin yere yapıştır' : ''))} />
      <Row icon="kilit" title="Gizlilik" note="Hangi bilgi nerede durur" onPress={openPrivacy} />
      </Box>
      {cloud.status === 'in' && (
        <View style={{ marginTop: 18 }}>
          <Collapse open={!asking && !erase}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button small title="Çıkış yap" look="outline" onPress={() => setAsking(true)} style={{ flexGrow: 1 }} />
              <Button small title="Hesabımı sil" look="danger" onPress={() => setErase('ask')} style={{ flexGrow: 1 }} />
            </View>
          </Collapse>
          <Collapse open={!!erase}>
            <Txt kind="strong">Hesabın silinsin mi?</Txt>
            <Txt style={{ marginTop: 2 }}>Zincirlerin, notların ve yan uygulamalardaki kayıtların Google’dan ve bu cihazdan silinir.{mates.length || friends.length ? ' Arkadaşların artık seni göremez, listelerinden çıkarsın.' : ''} Geri alınamaz. Google ile bir kez daha girmen istenebilir.</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Button small title={erase === 'busy' ? 'Siliniyor' : 'Evet, hepsini sil'} icon="cop" look="danger" disabled={erase === 'busy'} onPress={() => { setErase('busy'); cloud.erase().then((ok) => !ok && setErase('ask')); }} />
              <Button small title="Vazgeç" look="text" disabled={erase === 'busy'} onPress={() => setErase('')} />
            </View>
          </Collapse>
          <Collapse open={asking}>
            <Txt kind="strong">Çıkış yapılsın mı?</Txt>
              <Txt style={{ marginTop: 4 }}>Yan uygulamalardan da çıkılır. Zincirlerin Google hesabında kalır, bu cihazdan kaldırılır.</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Button small title="Evet, çık" onPress={leave} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(false)} />
            </View>
          </Collapse>
        </View>
      )}
    </Screen>
  );
}
