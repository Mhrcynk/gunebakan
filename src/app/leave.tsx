import { router } from 'expo-router';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Fold } from '@/components/Fold';
import { PageHead } from '@/components/Head';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { DAY, daysShort, formatDayLong, toDay, weekday, yearOf } from '@/lib/calendar';
import { holidayOf, holidaysOf, LAST_YEAR, leavesOf, type Span, spanText } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { font } from '@/theme';
import { cogul, iki } from '../../ortak/dil';

/** İzin günlerin: bir kez girilir, bütün iş günü zincirlerine işlenir. Resmi tatiller kendiliğinden gelir */
export default function LeaveScreen() {
  const { state, today, dispatch } = useStore();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));
  const all = leavesOf(state.izin);
  // Tatilde çalışacağını söylediği günler de buradan geri alınır
  const working = Object.keys(state.izin).filter((k) => state.izin[k] === 0).map(toDay).filter((d) => d >= today).sort((a, b) => a - b);
  // Yılın son iki haftasında gelecek yılınkiler
  const year = yearOf(today + 14 * DAY);
  const drop = (l: Span) => dispatch({ type: 'leave', from: l.from <= today && l.to >= today ? today : l.from, to: l.to, on: false });
  return (
    <Screen>
      <PageHead title={iki('İzin günlerin', 'Your days off')} onBack={back} />
      <Txt>{iki('Bu günlerde iş günü zincirlerin senden bir şey beklemez, hatırlatma da gelmez.', 'On these days your workday chains expect nothing from you, and no reminders come.')}</Txt>
      <Button title={iki('İzin ekle', 'Add days off')} icon="plus" onPress={() => router.push('/leave-add')} style={{ marginTop: 16 }} />
      {all.length + working.length > 0 && (
        <Box rows style={{ marginTop: 18 }}>
          {working.map((d) => <Row key={`w${d}`} title={formatDayLong(d)} note={iki(`${holidayOf(d) ?? 'Tatil'}, çalışıyorsun`, `${holidayOf(d) ?? 'Holiday'}, you’re working`)} right={<Button small look="outline" title={iki('Kaldır', 'Remove')} accessibilityLabel={iki(`${formatDayLong(d)}: yeniden tatil olsun`, `${formatDayLong(d)}: make it a holiday again`)} onPress={() => dispatch({ type: 'working', day: d, on: false })} />} />)}
          {all.map((l) => {
            const now = l.from <= today && l.to >= today;
            return <Row key={`${l.from}`} title={l.from === l.to ? formatDayLong(l.from) : spanText(l)} note={iki(`${l.n} iş günü${now ? ', sürüyor' : l.to < today ? ', geçti' : ''}`, `${cogul(l.n, 'workday')}${now ? ', now' : l.to < today ? ', past' : ''}`)} right={<Button small look={l.to < today ? 'text' : 'outline'} title={now ? iki('Erken döndüm', 'I’m back early') : iki('Kaldır', 'Remove')} accessibilityLabel={`${iki(`${spanText(l)} izni`, `Leave, ${spanText(l)}`)}: ${now ? iki('erken döndüm', 'I’m back early') : iki('kaldır', 'remove')}`} onPress={() => drop(l)} />} />;
          })}
        </Box>
      )}
      <Box rows style={{ marginTop: 14 }}>
        <Fold title={iki(`${year} resmi tatilleri`, `${year} holidays in Türkiye`)} note={iki('Kendiliğinden işlenir', 'Applied automatically')}>
          {holidaysOf(year).map((h) => (
            <View key={h.from} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 5 }}>
              <Txt style={{ flex: 1, fontFamily: font.heavy, fontSize: 15 }}>{h.name}</Txt>
              <Txt kind="note">{`${spanText(h)}, ${daysShort()[weekday(h.from)]}${h.from === h.to ? '' : ` – ${daysShort()[weekday(h.to)]}`}`}</Txt>
            </View>
          ))}
          {year > LAST_YEAR && <Txt kind="note" style={{ marginTop: 8 }}>{iki('Ramazan ve Kurban bayramının günleri bu yıl için daha eklenmedi.', 'The dates of the Ramadan and Sacrifice Feasts haven’t been added for this year yet.')}</Txt>}
          <Txt kind="note" style={{ marginTop: 8 }}>{iki('Arifeler ve 28 Ekim yarım gündür, iş günü sayılır. O gün de izinliysen buradan ekle.', 'The eves of the feasts and October 28 are half days and count as workdays. If you’re off then too, add it here.')}</Txt>
        </Fold>
      </Box>
    </Screen>
  );
}
