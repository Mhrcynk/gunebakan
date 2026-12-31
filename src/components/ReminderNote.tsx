import { router } from 'expo-router';

import { usePush } from '@/state/usePush';
import { Box } from './Box';
import { Row } from './Row';
import { iki } from '../../ortak/dil';

/** Hatırlatma saatinin altında: bildirim kapalıysa söyler, açıksa hiç görünmez. later verilirse iş bitince açılır (yeni zincir) */
export function ReminderNote({ later, onLater }: { later?: boolean; onLater?: (on: boolean) => void }) {
  const { mode, on } = usePush();
  if (mode === null || on) return null;
  if (onLater) return <Box rows><Row icon="zil" title={iki('Bildirimler kapalı', 'Notifications are off')} note={iki('Başlayınca izin istenir', 'Asks when you start')} on={!!later} onPress={() => onLater(!later)} /></Box>;
  return <Box rows><Row icon="zil" title={iki('Bildirimler kapalı', 'Notifications are off')} note={iki('Hatırlatma gelmesi için aç', 'Turn them on to get reminders')} onPress={() => router.push('/notifications')} /></Box>;
}
