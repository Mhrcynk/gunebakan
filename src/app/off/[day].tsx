import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Sheet } from '@/components/Sheet';
import { Button, Txt } from '@/components/ui';
import { formatDayLong, toDay } from '@/lib/calendar';
import { holidayOf } from '@/lib/workdays';
import { useStore } from '@/state/store';

/** Tatil ya da izin gününe dokununca: o gün çalışıyorsa gün iş günü olur, işaretlenebilir */
export default function OffSheet() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { dispatch } = useStore();
  const [to, setTo] = useState<'leave' | null>(null);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const at = toDay(day);
  const name = holidayOf(at);
  const closed = () => {
    if (to) return router.replace('/leave');
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <Sheet
      onClosed={closed}
      head={
        <>
          <Txt kind="title" accessibilityRole="header">{formatDayLong(at)}</Txt>
          <Txt style={{ marginTop: 4 }}>{name ? `${name}, resmi tatil.` : 'Bu gün izinlisin.'} İş günü zincirlerin senden bir şey beklemez.</Txt>
        </>
      }
    >
      {(close) => (
        <>
          <Button title="O gün çalışıyorum" look="outline" onPress={() => { dispatch({ type: 'working', day: at, on: true }); close(); }} />
          <Txt kind="note" style={{ marginTop: 8, textAlign: 'center' }}>Dokunursan gün, işaretlenebilen bir iş günü olur.</Txt>
          <Button title="İzin günlerin ›" accessibilityLabel="İzin günlerini aç" look="text" onPress={() => { setTo('leave'); close(); }} style={{ marginTop: 6 }} />
        </>
      )}
    </Sheet>
  );
}
