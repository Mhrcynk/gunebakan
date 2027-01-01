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
import { iki } from '../../ortak/dil';

const kinds = (): { kind: keyof Notify; icon: SimgeName; title: string; note: string }[] => [
  { kind: 'daily', icon: 'zil', title: iki('Günlük hatırlatma', 'Daily reminder'), note: iki('İşaretlemediğin gün gelir', 'On unmarked days') },
  { kind: 'weekly', icon: 'takvim', title: iki('Haftalık özet', 'Weekly summary'), note: iki('Pazar 20.00’de gelir', 'On Sundays at 20:00') },
  { kind: 'friends', icon: 'kisiler', title: iki('Arkadaş haberleri', 'News from friends'), note: iki('Çağrılar ve ortak halkanız', 'Invites and shared ring') },
];

export default function Notifications() {
  const { state, dispatch, cloud } = useStore();
  const { web, mode, on, busy, error, toggle } = usePush();
  const block =
    mode === null ? null
    : mode === 'install' ? { title: iki('Önce ana ekrana ekle', 'Add it to your home screen first'), body: iki('iPhone, bildirimi yalnızca ana ekrana eklenen sayfalara izin veriyor. Safari’de Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun. Günebakan’ı oradan açıp bu sayfaya dön.', 'iPhone only allows notifications from pages on the home screen. In Safari, tap Share, then Add to Home Screen. Open Günebakan from there and come back to this page.') }
    : mode === 'none' ? { title: iki('Bu tarayıcı bildirim göstermiyor', 'This browser doesn’t show notifications'), body: iki('Chrome, Edge ya da güncel Safari ile aç.', 'Open it with Chrome, Edge or an up-to-date Safari.') }
    : mode === 'denied' ? { title: iki('Bildirim izni kapalı', 'Notifications are blocked'), body: iki('Adres çubuğunun solundaki simgeye dokunup Günebakan için bildirimlere izin ver, sonra sayfayı yenile.', 'Tap the icon to the left of the address bar, allow notifications for Günebakan, then reload the page.') }
    : web && cloud.status !== 'in' ? { title: iki('Önce giriş yap', 'Sign in first'), body: iki('Tarayıcı kapalıyken hatırlatabilmek için zincirlerinin Google hesabında olması gerekiyor.', 'To remind you while the browser is closed, your chains need to be in your Google account.') }
    : web && !cloud.pushKey ? { title: iki('Bildirimler şu an gönderilemiyor', 'Notifications can’t be sent right now'), body: iki('Biraz sonra yeniden bak, düzelince burası kendiliğinden açılır.', 'Check again in a while, this opens by itself once it’s fixed.') }
    : null;

  return (
    <Screen>
      <PageHead title={iki('Bildirimler', 'Notifications')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      {block ? (
        <Card>
          <Txt kind="strong">{block.title}</Txt>
          <Txt style={{ marginTop: 4 }}>{block.body}</Txt>
          {web && cloud.status === 'out' && mode !== 'install' && mode !== 'none' && mode !== 'denied' && <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} style={{ marginTop: 14 }} />}
        </Card>
      ) : (
        <Box rows><Row title={iki('Bu cihazda bildirim al', 'Notify this device')} note={on ? iki('Açık', 'On') : iki('Kapalı', 'Off')} on={on} disabled={busy || mode === null} onPress={toggle} /></Box>
      )}
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 2 }}>{iki('Neler haber verilsin?', 'What should you hear about?')}</Txt>
      <Box rows>
        {kinds().filter((k) => web || k.kind !== 'friends').map((k) => (
          <Row key={k.kind} icon={k.icon} title={k.title} note={k.note} on={state.notify[k.kind]} onPress={() => dispatch({ type: 'notify', kind: k.kind, on: !state.notify[k.kind] })} />
        ))}
      </Box>
      <Txt kind="note" style={{ marginTop: 14 }}>{iki(`Her zincir kendi saatinde hatırlatır, aynı saattekiler tek bildirimde gelir. Saati zincirin içinde, Düzenle’den değiştirirsin.${web ? ' Arkadaş haberleri gece 23.00 ile 08.00 arasında bekletilir.' : ''}${web && cloud.sisters.gecer ? ' Sigarada zor saatinden önce haber istersen Sigarayı Bırak’ta, Zor anların’dan aç.' : ''}`, `Every chain reminds you at its own time, and those at the same time come in one notification. You change the time in the chain, under Edit.${web ? ' News from friends is held between 23:00 and 08:00.' : ''}${web && cloud.sisters.gecer ? ' If you want a warning before your hard hour with smoking, turn it on in Quit Smoking, under Your hard moments.' : ''}`)}</Txt>
    </Screen>
  );
}
