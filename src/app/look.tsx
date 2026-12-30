import { router } from 'expo-router';
import { Platform } from 'react-native';

import { Chips, IconButton, Txt } from '@/components/ui';
import { Screen } from '@/components/Screen';
import { canGrow, type Choice, setLook, useLook } from '@/lib/look';

const VIEWS: { value: Choice['g']; label: string }[] = [
  { value: 'cihaz', label: 'Cihaza uy' },
  { value: 'acik', label: 'Açık' },
  { value: 'koyu', label: 'Koyu' },
];
const SIZES: { value: Choice['y']; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'buyuk', label: 'Büyük' },
];

/** Görünüm ve yazı boyu. Örnek gösterilmez: seçim bu sayfada hemen görünür */
export default function LookPage() {
  const look = useLook();
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 16 }}>Görünüm</Txt>
      <Txt kind="label" accessibilityRole="header" style={{ marginBottom: 8 }}>Renkler</Txt>
      <Chips columns={3} options={VIEWS} value={look.g} onChange={(g) => setLook({ g })} />
      <Txt kind="note" style={{ marginTop: 8 }}>{look.g === 'cihaz' ? `Telefonun ya da bilgisayarın hangisini kullanıyorsa o. Şimdi ${look.dark ? 'koyu' : 'açık'}.` : `Cihazının ayarı ne olursa olsun ${look.g === 'koyu' ? 'koyu' : 'açık'} kalır.`}</Txt>
      {canGrow ? (
        <>
          <Txt kind="label" accessibilityRole="header" style={{ marginTop: 26, marginBottom: 8 }}>Yazı boyu</Txt>
          <Chips options={SIZES} value={look.y} onChange={(y) => setLook({ y })} />
        </>
      ) : (
        Platform.OS === 'ios' && <Txt kind="note" style={{ marginTop: 26 }}>Yazı boyu, telefonunun yazı ayarına uyar.</Txt>
      )}
      <Txt kind="note" style={{ marginTop: 14 }}>Bu seçim yalnızca bu cihazda geçerlidir{canGrow ? '. Geçer, Dile Gel ve Sayfa Arası da buna uyar' : ''}.</Txt>
    </Screen>
  );
}
