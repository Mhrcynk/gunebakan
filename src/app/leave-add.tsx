import { router } from 'expo-router';
import { useState } from 'react';

import { Calendar } from '@/components/Calendar';
import { PageHead } from '@/components/Head';
import { Collapse } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Chips, Txt } from '@/components/ui';
import { DAY, Day, formatDay, formatDayLong, mondayOf, toISO, WEEK, weekday } from '@/lib/calendar';
import { addLeave, ALWAYS, backOn, holidayOf, isFree, spanText, workdaysIn } from '@/lib/workdays';
import { useStore } from '@/state/store';

type Which = 'bu' | 'gelecek' | 'sec';
/** İzin ekleme: hazır iki hafta ya da takvimden ilk ve son gün */
export default function LeaveAdd() {
  const { state, today, dispatch } = useStore();
  const week = mondayOf(today);
  // Hafta sonunda "bu hafta" kalmamıştır
  const late = weekday(today) > 4;
  const [which, setWhich] = useState<Which>('sec');
  const [span, setSpan] = useState<{ from: Day; to: Day; /** İlk gün seçildi, sonuncusu bekleniyor */ half: boolean } | null>(null);
  const picked = which === 'bu' ? { from: today, to: week + 4 * DAY } : which === 'gelecek' ? { from: week + WEEK, to: week + WEEK + 4 * DAY } : span;
  const days = picked ? workdaysIn(picked.from, picked.to, state.izin).filter((d) => !state.izin[toISO(d)]) : [];
  const tap = (d: Day) => setSpan(span?.half && d >= span.from ? { from: span.from, to: d, half: false } : { from: d, to: d, half: true });
  const close = () => (router.canGoBack() ? router.back() : router.replace('/leave'));
  const save = () => {
    if (!picked) return;
    dispatch({ type: 'leave', from: picked.from, to: picked.to, on: true });
    close();
  };
  const returns = picked && backOn({ start: ALWAYS, days: {}, is: { [ALWAYS]: 1 }, izin: addLeave(state.izin, picked.from, picked.to) }, picked.to + DAY);
  // Dönüşü iten tatil varsa adıyla söylenir, şaşırtmasın
  const between = picked && returns ? Array.from({ length: (returns - picked.to) / DAY - 1 }, (_, i) => picked.to + (i + 1) * DAY).find((d) => weekday(d) < 5 && holidayOf(d) && isFree(d)) : undefined;
  return (
    <Screen footer={<Button title="İzni ekle" disabled={!days.length} onPress={save} />}>
      <PageHead title="İzin ekle" icon="close" label="Vazgeç" onBack={close} />
      <Txt style={{ marginBottom: 14 }}>Bir kez eklemen yeter, bütün iş günü zincirlerine işlenir. Ben’den kaldırabilirsin.</Txt>
      <Chips<Which> columns={late ? 2 : 3} value={which} onChange={setWhich} options={[...(late ? [] : [{ value: 'bu' as const, label: 'Bu hafta' }]), { value: 'gelecek', label: 'Gelecek hafta' }, { value: 'sec', label: 'Gün seç' }]} />
      <Collapse open={which === 'sec'}>
        <Txt kind="note" style={{ marginTop: 14 }}>İzninin önce ilk, sonra son gününe dokun.</Txt>
        <Calendar value={span?.from ?? 0} to={span?.to ?? 0} soft={isFree} min={today - 52 * WEEK} max={today + 53 * WEEK} today={today} onChange={tap} />
      </Collapse>
      {picked && returns && (
        <>
          <Txt kind="strong" accessibilityLiveRegion="polite" style={{ marginTop: 16 }}>{picked.from === picked.to ? formatDayLong(picked.from) : spanText(picked)}{days.length ? `, ${days.length} iş günü` : ''}</Txt>
          <Txt kind="note">{days.length ? `${between ? `${formatDay(between)} resmi tatil, ` : ''}${formatDayLong(returns)} günü devam edersin.` : 'Bu günlerde eklenecek iş günü yok.'}</Txt>
        </>
      )}
    </Screen>
  );
}
