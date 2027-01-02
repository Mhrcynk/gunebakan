import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { color } from '@/theme';
import { Button, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Beklenmedik hatada boş ekran yerine bu durur. Kayıtlara dokunmaz, yalnızca yeniden açar */
export function Oops({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.warn('Ekran açılamadı', error);
    if (Platform.OS === 'web') document.getElementById('acilis')?.remove();
  }, [error]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: color.white }}>
      <View style={{ width: '100%', maxWidth: 420 }}>
        <Txt kind="display" accessibilityRole="header">{iki('Bir şey ters gitti', 'Something went wrong')}</Txt>
        <Txt accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{iki('Kayıtların silinmedi. Yeniden açınca kaldığın yerden sürer.', 'Your record wasn’t deleted. Open it again and it continues where you left off.')}</Txt>
        <Button title={iki('Yeniden aç', 'Open again')} onPress={() => (Platform.OS === 'web' ? window.location.replace('/gunebakan/') : retry())} style={{ marginTop: 24 }} />
      </View>
    </View>
  );
}
