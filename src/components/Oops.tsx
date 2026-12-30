import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { color } from '@/theme';
import { Button, Txt } from './ui';

/** Beklenmedik hatada boş ekran yerine bu durur. Kayıtlara dokunmaz, yalnızca yeniden açar */
export function Oops({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.warn('Ekran açılamadı', error);
    if (Platform.OS === 'web') document.getElementById('acilis')?.remove();
  }, [error]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: color.white }}>
      <View style={{ width: '100%', maxWidth: 420 }}>
        <Txt kind="display" accessibilityRole="header">Bir şey ters gitti</Txt>
        <Txt accessibilityLiveRegion="polite" style={{ marginTop: 10 }}>Kayıtların silinmedi. Yeniden açınca kaldığın yerden sürer.</Txt>
        <Button title="Yeniden aç" onPress={() => (Platform.OS === 'web' ? window.location.replace('/gunebakan/') : retry())} style={{ marginTop: 24 }} />
      </View>
    </View>
  );
}
