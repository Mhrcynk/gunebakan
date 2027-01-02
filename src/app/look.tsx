import { router } from 'expo-router';
import { Platform } from 'react-native';

import { iki } from '../../ortak/dil';
import { PageHead } from '@/components/Head';
import { Chips, Txt } from '@/components/ui';
import { Screen } from '@/components/Screen';
import { type Lang, language, setLanguage } from '@/lib/language';
import { canGrow, type Choice, setLook, useLook } from '@/lib/look';

const sizes = (): { value: Choice['y']; label: string }[] => [
  { value: 'normal', label: 'Normal' },
  { value: 'buyuk', label: iki('Büyük', 'Large') },
];
/** Her dil kendi adıyla yazar: yanlışlıkla değiştiren de kendi dilini bulur */
const LANGS: { value: Lang; label: string }[] = [
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
];

/** Dil ve yazı boyu. Örnek gösterilmez: seçim bu sayfada hemen görünür */
export default function LookPage() {
  const look = useLook();
  return (
    <Screen>
      <PageHead title={iki('Dil ve yazı', 'Language and text')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      <Txt kind="label" accessibilityRole="header" style={{ marginBottom: 8 }}>{iki('Dil', 'Language')}</Txt>
      <Chips options={LANGS} value={language()} onChange={setLanguage} />
      {canGrow ? (
        <>
          <Txt kind="label" accessibilityRole="header" style={{ marginTop: 26, marginBottom: 8 }}>{iki('Yazı boyu', 'Text size')}</Txt>
          <Chips options={sizes()} value={look.y} onChange={(y) => setLook({ y })} />
        </>
      ) : (
        Platform.OS === 'ios' && <Txt kind="note" style={{ marginTop: 26 }}>{iki('Yazı boyu, telefonunun yazı ayarına uyar.', 'Text size follows your phone’s text setting.')}</Txt>
      )}
      <Txt kind="note" style={{ marginTop: 14 }}>{iki(`Bu seçimler yalnızca bu cihazda geçerlidir${canGrow ? '. Yan uygulamalar da buna uyar' : ''}.`, `These choices apply only to this device${canGrow ? '. The side apps follow them too' : ''}.`)}</Txt>
    </Screen>
  );
}
