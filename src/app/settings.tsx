import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Collapse, Enter, Press } from '@/components/motion';
import { Person } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Card, Icon, IconButton, Txt } from '@/components/ui';
import { openPrivacy } from '@/lib/openSister';
import { deviceId, stopPush } from '@/lib/push';
import { shareApp } from '@/lib/share';
import { SISTERS } from '@/lib/sisters';
import { andList, shortNames } from '@/lib/together';
import { usePush } from '@/state/usePush';
import { useStore } from '@/state/store';
import { color } from '@/theme';

export default function Settings() {
  const { state, dispatch, cloud, together } = useStore();
  const push = usePush();
  const kinds = [state.notify.daily && 'günlük', state.notify.weekly && 'haftalık', push.web && state.notify.friends && 'arkadaş haberleri'].filter((k): k is string => !!k);
  // Satır bu cihazın gerçek durumunu söyler
  const bell = push.mode === null ? ' ' : !push.on ? 'Bu cihazda kapalı' : kinds.length ? `Açık: ${andList(kinds)}` : 'Hiçbiri seçili değil';
  const [asking, setAsking] = useState(false);
  /** Bilgisayarda bağlantı kopyalanınca satırın altında yazar */
  const [sent, setSent] = useState('');
  const [erase, setErase] = useState<'' | 'ask' | 'busy'>('');
  const old = state.chains.filter((c) => c.archived).length;
  const mates = state.chains.filter((c) => c.ortak?.kod);
  const friends = together.friends ?? [];
  const waiting = together.calls.length;
  const shown = SISTERS.filter((s) => state.dock[s.id] !== false).map((s) => s.name);
  const leave = () => {
    // Çıkılan hesabın bildirimleri bu cihaza gelmeye devam etmesin. İnternet yoksa çıkış beklemez.
    stopPush().catch(() => {});
    if (cloud.devices.includes(deviceId())) cloud.saveDevice(deviceId(), null).catch(() => {});
    cloud.signOut();
    router.dismissTo('/');
  };
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.dismissTo('/')} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 14 }}>Ayarlar</Txt>
      {cloud.status !== 'none' && (
        <Card style={{ marginBottom: 12 }}>
          {cloud.status === 'in' ? (
            <>
              <Press to={0.985} accessibilityRole="button" accessibilityLabel={`${together.me.ad}, adını ve resmini değiştir`} onPress={() => router.push('/profile')}>
                <Person pic={together.me.resim} name={together.me.ad} note={cloud.email} noteLines={1} right={<Icon name="next" />} />
              </Press>
              <Txt kind="note" style={{ marginTop: 10 }}>Kayıtların Google hesabında durur.</Txt>
              <Collapse open={!asking && !erase}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <Button small title="Çıkış yap" look="outline" onPress={() => setAsking(true)} />
                  <Button small title="Hesabımı sil" look="text" onPress={() => setErase('ask')} />
                </View>
              </Collapse>
              <Collapse open={!!erase}>
                <Txt kind="strong" style={{ paddingTop: 14 }}>Hesabın silinsin mi?</Txt>
                <Txt style={{ marginTop: 2 }}>Zincirlerin, notların ve yan uygulamalardaki kayıtların Google’dan ve bu cihazdan silinir.{mates.length || friends.length ? ' Arkadaşların artık seni göremez, listelerinden çıkarsın.' : ''} Geri alınamaz. Google ile bir kez daha girmen istenebilir.</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  <Button small title={erase === 'busy' ? 'Siliniyor' : 'Evet, hepsini sil'} icon="trash" look="danger" disabled={erase === 'busy'} onPress={() => { setErase('busy'); cloud.erase().then((ok) => !ok && setErase('ask')); }} />
                  <Button small title="Vazgeç" look="text" disabled={erase === 'busy'} onPress={() => setErase('')} />
                </View>
              </Collapse>
              <Collapse open={asking}>
                <Txt style={{ paddingTop: 12 }}>Yan uygulamalardan da çıkılır. Zincirlerin Google hesabında kalır, bu cihazdan kaldırılır.</Txt>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <Button small title="Evet, çık" onPress={leave} />
                  <Button small title="Vazgeç" look="text" onPress={() => setAsking(false)} />
                </View>
              </Collapse>
            </>
          ) : (
            <>
              <Txt kind="strong">Kayıtların yalnızca bu cihazda</Txt>
              <Txt style={{ marginTop: 2 }}>Giriş yaparsan zincirlerin hesabında saklanır, her cihazda açılır.</Txt>
              <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} style={{ marginTop: 14 }} />
            </>
          )}
          {!!cloud.error && <Enter><Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{cloud.error}</Txt></Enter>}
        </Card>
      )}
      <Row icon="zil" title="Bildirimler" note={bell} onPress={() => router.push('/notifications')} />
      {cloud.status !== 'none' && <Row icon="kisiEkle" title={friends.length ? 'Arkadaşların' : 'Arkadaş ekle'} note={waiting ? `${waiting} çağrı seni bekliyor` : friends.length ? andList(friends.length > 3 ? [...shortNames(friends.slice(0, 2).map((f) => f.ad)), `${friends.length - 2} kişi daha`] : shortNames(friends.map((f) => f.ad))) : 'Bir zinciri birlikte yürütün'} onPress={() => router.push('/friends')} />}
      <Row icon="ses" title="Çizim sesi" note="Gün işaretlerken çıkan ses" on={state.sound} onPress={() => dispatch({ type: 'sound', on: !state.sound })} />
      <Row icon="uygulamalar" title="Uygulamalar" note={shown.length === SISTERS.length ? 'Alttaki güneşe dokununca açılanlar' : shown.length ? shown.join(', ') : 'Yalnızca Günebakan'} onPress={() => router.push('/apps')} />
      <Row icon="bayrak" title="Biten zincirler" note={old ? `${old} zincir` : 'Henüz yok'} onPress={() => router.push('/archive')} />
      <Row icon="soru" title="Nasıl çalışır?" note="Halkalar, yan uygulamalar, bildirim" onPress={() => router.push('/how')} />
      <Row icon="paylas" title="Uygulamayı paylaş" note={sent || 'Bağlantısını bir arkadaşına gönder'} onPress={() => shareApp().then((r) => setSent(r === 'copied' ? 'Bağlantı kopyalandı, istediğin yere yapıştır' : ''))} />
      <Row icon="kilit" title="Gizlilik" note="Hangi bilgi nerede durur" onPress={openPrivacy} />
    </Screen>
  );
}
