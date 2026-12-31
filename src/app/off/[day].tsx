import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Sheet } from '@/components/Sheet';
import { Button, Txt } from '@/components/ui';
import { formatDayLong, toDay } from '@/lib/calendar';
import { holidayOf } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { iki } from '../../../ortak/dil';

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
          <Txt style={{ marginTop: 4 }}>{iki(`${name ? `${name}, resmi tatil.` : 'Bu gün izinlisin.'} İş günü zincirlerin senden bir şey beklemez.`, `${name ? `${name}, a public holiday.` : 'You’re off this day.'} Your workday chains expect nothing from you.`)}</Txt>
        </>
      }
    >
      {(close) => (
        <>
          <Button title={iki('O gün çalışıyorum', 'I’m working that day')} look="outline" onPress={() => { dispatch({ type: 'working', day: at, on: true }); close(); }} />
          <Txt kind="note" style={{ marginTop: 8, textAlign: 'center' }}>{iki('Dokunursan gün, işaretlenebilen bir iş günü olur.', 'If you tap this, the day becomes a workday you can mark.')}</Txt>
          <Button title={iki('İzin günlerin ›', 'Your days off ›')} accessibilityLabel={iki('İzin günlerini aç', 'Open your days off')} look="text" onPress={() => { setTo('leave'); close(); }} style={{ marginTop: 6 }} />
        </>
      )}
    </Sheet>
  );
}
