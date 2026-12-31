import { router } from 'expo-router';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Card, type SimgeName, Txt } from '@/components/ui';
import type { Notify } from '@/lib/reminders';
import { useStore } from '@/state/store';
import { usePush } from '@/state/usePush';
import { color } from '@/theme';

const KINDS: { kind: keyof Notify; icon: SimgeName; title: string; note: string }[] = [
  { kind: 'daily', icon: 'zil', title: 'Günlük hatırlatma', note: 'O günü işaretlemediysen seçtiğin saatte gelir. Haftanın neresinde olduğunu, yarına bir satır yazdıysan onu söyler.' },
  { kind: 'weekly', icon: 'takvim', title: 'Haftalık özet', note: 'Pazar 20.00’de o hafta kaç halkanın kapandığını söyler.' },
  { kind: 'friends', icon: 'kisiler', title: 'Arkadaş haberleri', note: 'Çağrı gelince, biri zincirine katılınca ve ortak halkanız kapanınca gelir.' },
];

export default function Notifications() {
  const { state, dispatch, cloud } = useStore();
  const { web, mode, on, busy, error, toggle } = usePush();
  const block =
    mode === null ? null
    : mode === 'install' ? { title: 'Önce ana ekrana ekle', body: "iPhone, bildirimi yalnızca ana ekrana eklenen sayfalara izin veriyor. Safari’de Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun. Günebakan’ı oradan açıp bu sayfaya dön." }
    : mode === 'none' ? { title: 'Bu tarayıcı bildirim göstermiyor', body: 'Chrome, Edge ya da güncel Safari ile aç.' }
    : mode === 'denied' ? { title: 'Bildirim izni kapalı', body: 'Adres çubuğunun solundaki simgeye dokunup Günebakan için bildirimlere izin ver, sonra sayfayı yenile.' }
    : web && cloud.status !== 'in' ? { title: 'Önce giriş yap', body: 'Tarayıcı kapalıyken hatırlatabilmek için zincirlerinin Google hesabında olması gerekiyor.' }
    : web && !cloud.pushKey ? { title: 'Bildirimler şu an gönderilemiyor', body: 'Biraz sonra yeniden bak, düzelince burası kendiliğinden açılır.' }
    : null;

  return (
    <Screen>
      <PageHead title="Bildirimler" onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      {block ? (
        <Card>
          <Txt kind="strong">{block.title}</Txt>
          <Txt style={{ marginTop: 4 }}>{block.body}</Txt>
          {web && cloud.status === 'out' && mode !== 'install' && mode !== 'none' && mode !== 'denied' && <Button title="Google ile giriş yap" onPress={cloud.signIn} style={{ marginTop: 14 }} />}
        </Card>
      ) : (
        <Box rows><Row title="Bu cihazda bildirim al" note={on ? 'Açık' : 'Kapalı'} on={on} disabled={busy || mode === null} onPress={toggle} /></Box>
      )}
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 2 }}>Neler haber verilsin?</Txt>
      <Box rows>
        {KINDS.filter((k) => web || k.kind !== 'friends').map((k) => (
          <Row key={k.kind} icon={k.icon} title={k.title} note={k.note} on={state.notify[k.kind]} onPress={() => dispatch({ type: 'notify', kind: k.kind, on: !state.notify[k.kind] })} />
        ))}
      </Box>
      <Txt kind="note" style={{ marginTop: 14 }}>Her zincir kendi saatinde hatırlatır, aynı saattekiler tek bildirimde gelir. Saati zincirin içinde, Düzenle’den değiştirirsin.{web ? ' Arkadaş haberleri gece 23.00 ile 08.00 arasında bekletilir.' : ''}{web && cloud.sisters.gecer ? ' Sigarada zor saatinden önce haber istersen Geçer’de, Zor anların’dan aç.' : ''}</Txt>
    </Screen>
  );
}
