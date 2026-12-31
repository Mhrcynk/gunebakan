import { router } from 'expo-router';

import { usePush } from '@/state/usePush';
import { Box } from './Box';
import { Row } from './Row';

/** Hatırlatma saatinin altında: bildirim kapalıysa söyler, açıksa hiç görünmez. later verilirse iş bitince açılır (yeni zincir) */
export function ReminderNote({ later, onLater }: { later?: boolean; onLater?: (on: boolean) => void }) {
  const { mode, on } = usePush();
  if (mode === null || on) return null;
  if (onLater) return <Box rows><Row icon="zil" title="Bildirimler kapalı" note="Açarsan zincir başlayınca izin istenir" on={!!later} onPress={() => onLater(!later)} /></Box>;
  return <Box rows><Row icon="zil" title="Bildirimler kapalı" note="Hatırlatma gelmesi için aç" onPress={() => router.push('/notifications')} /></Box>;
}
