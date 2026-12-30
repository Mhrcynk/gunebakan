import { router } from 'expo-router';

import { usePush } from '@/state/usePush';
import { Row } from './Row';

/** Hatırlatma saatinin altında: bildirim kapalıysa söyler, açıksa hiç görünmez. later verilirse iş bitince açılır (yeni zincir) */
export function ReminderNote({ later, onLater }: { later?: boolean; onLater?: (on: boolean) => void }) {
  const { mode, on } = usePush();
  if (mode === null || on) return null;
  if (onLater) return <Row icon="zil" title="Bildirimler kapalı" note="Açarsan zincir başlayınca izin istenir" on={!!later} onPress={() => onLater(!later)} />;
  return <Row icon="zil" title="Bildirimler kapalı" note="Hatırlatma gelmesi için aç" onPress={() => router.push('/notifications')} />;
}
