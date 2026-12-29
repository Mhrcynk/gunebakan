import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Collapse, Enter } from '@/components/motion';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { openSister } from '@/lib/openSister';
import { deviceId, stopPush } from '@/lib/push';
import { SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color } from '@/theme';

export default function Settings() {
  const { state, dispatch, cloud } = useStore();
  const [asking, setAsking] = useState(false);
  const old = state.chains.filter((c) => c.archived).length;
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
              <Txt kind="strong">Google hesabına kaydediliyor</Txt>
              <Txt style={{ marginTop: 2 }}>{cloud.email}</Txt>
              <Collapse open={!asking}>
                <Button small title="Çıkış yap" look="outline" onPress={() => setAsking(true)} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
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
      <Row title="Bildirimler" note="Günlük, haftalık, aylık, yıllık" onPress={() => router.push('/notifications')} />
      <Row title="Çizim sesi" note="Gün işaretlerken çıkan ses" on={state.sound} onPress={() => dispatch({ type: 'sound', on: !state.sound })} />
      <Row title="Biten zincirler" note={old ? `${old} zincir` : 'Henüz yok'} onPress={() => router.push('/archive')} />
      <Row title="Nasıl çalışır?" onPress={() => router.push('/how')} />
      <Txt kind="label" accessibilityRole="header" style={{ marginTop: 26 }}>Yan uygulamalar</Txt>
      {SISTERS.map((s) => {
        const chain = state.chains.find((c) => c.id === cloud.sisters[s.id]?.zincir);
        return <Row key={s.id} title={s.name} note={chain ? `“${chain.name}” zincirine bağlı` : s.about} onPress={() => openSister(s)} />;
      })}
    </Screen>
  );
}
