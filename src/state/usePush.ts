import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform } from 'react-native';

import { askPermission, hasPermission } from '@/lib/notifications';
import { deviceId, PushState, pushState, startPush, stopPush } from '@/lib/push';
import { useStore } from './store';
import { iki } from '../../ortak/dil';

/** Bu cihazın bildirimi: açık mı, açılabilir mi, aç/kapa. Bildirimler sayfası ve bağlantı ekranı kullanır */
export const usePush = () => {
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
      setError(iki('Bildirim açılamadı. Sayfayı yenileyip yeniden dene.', 'Notifications couldn’t be turned on. Reload the page and try again.'));
    }
    setBusy(false);
  };
  /** Buradan açılabilir ya da zaten açık: izin reddedilmemiş, giriş yapılmış, gönderici hazır */
  const ready = web && (mode === 'on' || mode === 'off') && cloud.status === 'in' && !!cloud.pushKey;
  return { web, ready, mode, on, busy, error, toggle };
};
