import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Box } from '@/components/Box';
import { Collapse, Enter, Press } from '@/components/motion';
import { Person } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Chevron, TabHead } from '@/components/Head';
import { Button, Card, Txt } from '@/components/ui';
import { canBackup, loss } from '@/lib/backupFile';
import { canGrow, useLook } from '@/lib/look';
import { openPrivacy } from '@/lib/openSister';
import { openSister } from '@/lib/openSister';
import { SISTERS } from '@/lib/sisters';
import { isLive } from '@/lib/chains';
import { deviceId, stopPush } from '@/lib/push';
import { shareApp } from '@/lib/share';
import { andList } from '@/lib/together';
import { usePush } from '@/state/usePush';
import { leaveNote, showsLeave } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';
import { logoSvg } from '../../../ortak/dock';

/** Ben: son cümlen, adın ve resmin, yardımcı uygulamalar, ayarlar. Defter ve biten zincirler Yıl'dadır. Hesaptan çıkış en altta durur */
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
  /** Haftan'da bıraktığın son cümle: ekranın başında durur, dokununca defter açılır */
  const word = Object.entries(state.cumleler).filter(([, t]) => t).sort(([a], [b]) => (a < b ? 1 : -1))[0]?.[1];
  const live = state.chains.filter((c) => isLive(c, today)).length;
  const mates = state.chains.filter((c) => c.ortak?.kod);
  const friends = together.friends ?? [];
  const leave = () => {
    // Çıkılan hesabın bildirimleri bu cihaza gelmeye devam etmesin. İnternet yoksa çıkış beklemez.
    stopPush().catch(() => {});
    if (cloud.devices.includes(deviceId())) cloud.saveDevice(deviceId(), null).catch(() => {});
    cloud.signOut();
    router.dismissTo('/');
  };
  return (
    <Screen>
      {word ? (
        <Press to={0.99} accessibilityRole="button" accessibilityLabel={iki(`Yazmıştın: ${word}. Defterini aç`, `You wrote: ${word}. Open your notebook`)} onPress={() => router.push('/book')} style={{ paddingTop: 8, paddingBottom: 12 }}>
          <Txt style={{ color: color.mute }}>{iki('Yazmıştın', 'You wrote')}</Txt>
          <Txt kind="title" numberOfLines={4} style={{ marginTop: 4, ...(word.length > 60 && { fontSize: 24, lineHeight: 30 }) }}>{word}</Txt>
        </Press>
      ) : <TabHead title={iki('Ben', 'Me')} />}
      {cloud.status === 'in' && (
        <Box rows><Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`${together.me.ad}, adını ve resmini değiştir`, `${together.me.ad}, change your name and picture`)} onPress={() => router.push('/profile')} style={{ paddingVertical: 12 }}>
          <Person pic={together.me.resim} name={together.me.ad} note={cloud.email} noteLines={1} right={<Chevron />} />
        </Press></Box>
      )}
      {cloud.status !== 'in' && cloud.status !== 'none' && (
        <Card style={{ marginTop: 12 }}>
          <Txt kind="strong">{iki('Kayıtların yalnızca bu cihazda', 'Your record is only on this device')}</Txt>
          <Txt style={{ marginTop: 2 }}>{iki(`${state.chains.length ? `${loss()} ` : ''}Giriş yaparsan zincirlerin hesabında saklanır, her cihazda açılır.`, `${state.chains.length ? `${loss()} ` : ''}If you sign in, your chains are kept in your account and open on every device.`)}</Txt>
          <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 16 }} />
        </Card>
      )}
      {!!cloud.error && <Enter><Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 12 }}>{cloud.error}</Txt></Enter>}
      <View style={{ flexDirection: 'row', marginTop: 24, marginHorizontal: -6 }}>
        {SISTERS.map((s) => {
          // Dört adın dördü de iki satırdır, daireler aynı hizada kalır
          const [first, ...rest] = s.name.split(' ');
          return (
            <Press key={s.id} to={0.92} accessibilityRole="link" accessibilityLabel={`${s.name}. ${s.about}`} onPress={() => openSister(s)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
              <SvgXml aria-hidden xml={logoSvg(s.id)} width={62} height={62} />
              <Txt maxFontSizeMultiplier={1.15} style={{ fontFamily: font.heavy, fontSize: 15, lineHeight: 19, textAlign: 'center' }}>{`${first}\n${rest.join(' ')}`}</Txt>
            </Press>
          );
        })}
      </View>
      <Box rows style={{ marginTop: 20 }}>
      <Row title={iki('Uygulama bağla', 'Link an app')} note={iki('Zincirine işler', 'Counts in a chain')} onPress={() => router.push('/apps')} />
      <Row title={iki('Bildirimler', 'Notifications')} note={bell} onPress={() => router.push('/notifications')} />
      <Row title={iki('Dil ve yazı', 'Language and text')} note={canGrow ? iki(`Türkçe, ${look.y === 'buyuk' ? 'büyük' : 'normal'} yazı`, `English, ${look.y === 'buyuk' ? 'large' : 'normal'} text`) : iki('Türkçe', 'English')} onPress={() => router.push('/look')} />
      {showsLeave(state.chains, state.izin, today) && <Row title={iki('İzin günlerin', 'Your days off')} note={leaveNote(state.izin, today)} onPress={() => router.push('/leave')} />}
      {live > 1 && <Row title={iki('Sıralama', 'Order')} note={iki('Bugün’deki yerleri', 'Order in Today')} onPress={() => router.push('/order')} />}
      <Row title={iki('Ses', 'Sound')} note={iki('Gün işaretlerken', 'When you mark a day')} on={state.sound} onPress={() => dispatch({ type: 'sound', on: !state.sound })} />
      {canBackup && <Row title={iki('Yedek', 'Backup')} note={iki('Al ya da yükle', 'Save or restore')} onPress={() => router.push('/backup')} />}
      <Row title={iki('Nasıl çalışır?', 'How it works')} note={iki('Halka ve zincir', 'Rings and chains')} onPress={() => router.push('/how')} />
      <Row title={iki('Uygulamayı paylaş', 'Share the app')} note={sent || iki('Bağlantısını gönder', 'Send its link')} onPress={() => shareApp().then((r) => setSent(r === 'copied' ? iki('Bağlantı kopyalandı', 'Link copied') : ''))} />
      <Row title={iki('Gizlilik', 'Privacy')} note={iki('Ne nerede durur', 'What’s kept where')} onPress={openPrivacy} />
      </Box>
      {cloud.status === 'in' && (
        <View style={{ marginTop: 20 }}>
          <Collapse open={!asking && !erase}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button small title={iki('Çıkış yap', 'Sign out')} look="outline" onPress={() => setAsking(true)} style={{ flexGrow: 1, flexBasis: 140 }} />
              <Button small title={iki('Hesabımı sil', 'Delete my account')} look="danger" onPress={() => setErase('ask')} style={{ flexGrow: 1, flexBasis: 140 }} />
            </View>
          </Collapse>
          <Collapse open={!!erase}>
            <Txt kind="strong">{iki('Hesabın silinsin mi?', 'Delete your account?')}</Txt>
            <Txt style={{ marginTop: 2 }}>{iki(`Zincirlerin, notların ve yan uygulamalardaki kayıtların Google’dan ve bu cihazdan silinir.${mates.length || friends.length ? ' Arkadaşların artık seni göremez, listelerinden çıkarsın.' : ''} Geri alınamaz. Google ile bir kez daha girmen istenebilir.`, `Your chains, your notes and your records in the side apps are deleted from Google and from this device.${mates.length || friends.length ? ' Your friends can no longer see you, and you leave their lists.' : ''} This can’t be undone. You may be asked to sign in with Google once more.`)}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <Button small title={erase === 'busy' ? iki('Siliniyor', 'Deleting') : iki('Evet, hepsini sil', 'Yes, delete everything')} look="danger" disabled={erase === 'busy'} onPress={() => { setErase('busy'); cloud.erase().then((ok) => !ok && setErase('ask')); }} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" disabled={erase === 'busy'} onPress={() => setErase('')} />
            </View>
          </Collapse>
          <Collapse open={asking}>
            <Txt kind="strong">{iki('Çıkış yapılsın mı?', 'Sign out?')}</Txt>
              <Txt style={{ marginTop: 4 }}>{iki('Zincirlerin Google hesabında kalır, bu cihazdan kaldırılır. Yan uygulamalardan da çıkılır, oradaki kayıtların bu cihazda durur.', 'Your chains stay in your Google account and are removed from this device. You’ll be signed out of the side apps too, but their records stay on this device.')}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button small title={iki('Evet, çık', 'Yes, sign out')} onPress={leave} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setAsking(false)} />
            </View>
          </Collapse>
        </View>
      )}
    </Screen>
  );
}
