import { router } from 'expo-router';
import { View } from 'react-native';

import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Card, IconButton, type LineName, Txt } from '@/components/ui';
import type { Notify } from '@/lib/reminders';
import { useStore } from '@/state/store';
import { usePush } from '@/state/usePush';
import { color } from '@/theme';

const KINDS: { kind: keyof Notify; icon: LineName; title: string; note: string }[] = [
  { kind: 'daily', icon: 'zil', title: 'Günlük hatırlatma', note: 'Seçtiğin saatte, o gün işaretlemediysen. Kendine satır bıraktıysan onu yazar.' },
  { kind: 'weekly', icon: 'takvim', title: 'Haftalık özet', note: 'Pazar 20.00. Kaç halkan kapandı?' },
  { kind: 'friends', icon: 'kisiler', title: 'Arkadaş haberleri', note: 'Arkadaş oldunuz, çağrı geldi, zincirine katıldı, halkanız kapandı.' },
];

export default function Notifications() {
  const { state, dispatch, cloud } = useStore();
  const { web, mode, on, busy, error, toggle } = usePush();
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
          {web && cloud.status === 'out' && mode !== 'install' && mode !== 'none' && mode !== 'denied' && <Button title="Google ile giriş yap" onPress={cloud.signIn} style={{ marginTop: 14 }} />}
        </Card>
      ) : (
        <Row title="Bu cihazda bildirim al" note={on ? 'Açık' : 'Kapalı'} on={on} disabled={busy || mode === null} onPress={toggle} />
      )}
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 2 }}>Neler haber verilsin?</Txt>
      <View>
        {KINDS.filter((k) => web || k.kind !== 'friends').map((k) => (
          <Row key={k.kind} icon={k.icon} title={k.title} note={k.note} on={state.notify[k.kind]} onPress={() => dispatch({ type: 'notify', kind: k.kind, on: !state.notify[k.kind] })} />
        ))}
      </View>
      <Txt kind="note" style={{ marginTop: 14 }}>Her zincir kendi saatinde hatırlatır, aynı saattekiler tek bildirimde gelir. Saati zincirin içinde, Düzenle’den değiştirirsin.{web ? ' Arkadaş haberleri gece 23.00 ile 08.00 arasında bekletilir.' : ''}</Txt>
    </Screen>
  );
}
