import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { askPermission, hasPermission } from '@/lib/notifications';
import { deviceId, PushState, pushState, startPush, stopPush } from '@/lib/push';
import type { Notify } from '@/lib/reminders';
import { useStore } from '@/state/store';
import { color } from '@/theme';

const KINDS: { kind: keyof Notify; title: string; note: string }[] = [
  { kind: 'daily', title: 'Günlük hatırlatma', note: 'Seçtiğin saatte, o gün işaretlemediysen. Söz verdiysen onu hatırlatır, kendine satır bıraktıysan onu yazar.' },
  { kind: 'comeback', title: 'Ara verince çağır', note: 'Beş günden uzun ara verirsen geri çağırır.' },
  { kind: 'weekly', title: 'Haftalık özet', note: 'Pazar 20.00. Kaç halkan kapandı?' },
  { kind: 'monthly', title: 'Aylık özet', note: 'Ayın son günü 20.00. O ay kaç gün, kaç halka?' },
  { kind: 'yearly', title: 'Yıllık özet', note: 'Yılın zinciri bitince ve yenisi başlayınca.' },
  { kind: 'finish', title: 'Zincir biterken', note: 'Süreli zincirin son günü 20.00.' },
];

export default function Notifications() {
  const { state, dispatch, cloud } = useStore();
  const web = Platform.OS === 'web';
  const [mode, setMode] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const look = useCallback(async () => {
    if (web) return setMode(await pushState());
    setMode((await hasPermission()) && state.reminders ? 'on' : 'off');
  }, [web, state.reminders]);
  useFocusEffect(
    useCallback(() => {
      look().catch(() => setMode('none'));
    }, [look]),
  );
  // Tarayıcı aboneliği var ama hesapta kayıtlı değilse kapalı sayılır, yeniden açılabilir
  const on = mode === 'on' && (!web || (cloud.status === 'in' && cloud.devices.includes(deviceId())));

  const toggle = async () => {
    setError('');
    setBusy(true);
    try {
      if (!web) {
        if (on) dispatch({ type: 'reminders', on: false });
        else {
          const ok = await askPermission();
          dispatch({ type: 'reminders', on: true });
          setMode(ok ? 'on' : 'off');
          if (!ok) Linking.openSettings().catch(() => {});
        }
      } else if (on) {
        await stopPush();
        await cloud.saveDevice(deviceId(), null);
        setMode('off');
      } else {
        const sub = await startPush(cloud.pushKey);
        if (sub) await cloud.saveDevice(deviceId(), sub);
        setMode(await pushState());
      }
    } catch (e) {
      console.warn('Bildirim açılamadı', e);
      setError('Bildirim açılamadı. Sayfayı yenileyip yeniden dene.');
    }
    setBusy(false);
  };

  const block =
    mode === null ? null
    : mode === 'install' ? { title: 'Önce ana ekrana ekle', body: "iPhone, bildirimi yalnızca ana ekrana eklenen sayfalara izin veriyor. Safari'de Paylaş düğmesine, sonra Ana Ekrana Ekle'ye dokun. Günebakan'ı oradan açıp bu sayfaya dön." }
    : mode === 'none' ? { title: 'Bu tarayıcı bildirim göstermiyor', body: 'Chrome, Edge ya da güncel Safari ile aç.' }
    : mode === 'denied' ? { title: 'Bildirim izni kapalı', body: 'Adres çubuğunun solundaki simgeye dokunup Günebakan için bildirimlere izin ver, sonra sayfayı yenile.' }
    : web && cloud.status !== 'in' ? { title: 'Önce giriş yap', body: 'Tarayıcı kapalıyken hatırlatabilmek için zincirlerinin Google hesabında olması gerekiyor.' }
    : web && !cloud.pushKey ? { title: 'Gönderici henüz çalışmadı', body: 'Kurulum bittikten sonra ilk çalışmada burası kendiliğinden açılır.' }
    : null;

  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 14 }}>Bildirimler</Txt>
      {block ? (
        <Card>
          <Txt kind="strong">{block.title}</Txt>
          <Txt style={{ marginTop: 4 }}>{block.body}</Txt>
          {web && cloud.status === 'out' && mode !== 'install' && mode !== 'none' && <Button title="Google ile giriş yap" onPress={cloud.signIn} style={{ marginTop: 14 }} />}
        </Card>
      ) : (
        <Row title="Bu cihazda bildirim al" note={on ? 'Açık' : 'Kapalı'} on={on} disabled={busy || mode === null} onPress={toggle} />
      )}
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 2 }}>Neler haber verilsin?</Txt>
      <View>
        {KINDS.map((k) => (
          <Row key={k.kind} title={k.title} note={k.note} on={state.notify[k.kind]} onPress={() => dispatch({ type: 'notify', kind: k.kind, on: !state.notify[k.kind] })} />
        ))}
      </View>
      <Txt kind="note" style={{ marginTop: 14 }}>Kaç zincirin olursa olsun günde en çok bir hatırlatma gelir. Saatini zincirin içinden değiştirebilirsin.</Txt>
    </Screen>
  );
}
