import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Sheet } from '@/components/Sheet';
import { Button, Txt } from '@/components/ui';
import { formatDayLong, mondayOf, toDay } from '@/lib/calendar';
import { endOf } from '@/lib/chains';
import { holidayOf, worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { iki } from '../../../ortak/dil';

/** Tatil ya da izin gününe dokununca: o gün çalışıyorsa gün iş günü olur, işaretlenebilir */
export default function OffSheet() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { state, dispatch } = useStore();
  const [to, setTo] = useState<'leave' | null>(null);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const at = toDay(day);
  const name = holidayOf(at);
  // O gün hiçbir iş günü zincirin yoksa işaretlenecek bir şey de yoktur
  const any = state.chains.some((c) => !c.archived && toDay(c.start) <= at && at < endOf(c) && worksIn(c, mondayOf(at)));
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
          {any && <Button title={iki('O gün çalışıyorum', 'I’m working that day')} look="outline" onPress={() => { dispatch({ type: 'working', day: at, on: true }); close(); }} />}
          {any && <Txt kind="note" style={{ marginTop: 8, textAlign: 'center' }}>{iki('Dokunursan gün, işaretlenebilen bir iş günü olur.', 'If you tap this, the day becomes a workday you can mark.')}</Txt>}
          <Button title={iki('İzin günlerin ›', 'Your days off ›')} accessibilityLabel={iki('İzin günlerini aç', 'Open your days off')} look="text" onPress={() => { setTo('leave'); close(); }} style={{ marginTop: 6 }} />
        </>
      )}
    </Sheet>
  );
}
