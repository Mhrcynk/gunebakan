import { router } from 'expo-router';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Fold } from '@/components/Fold';
import { PageHead } from '@/components/Head';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { DAY, DAYS_SHORT, formatDayLong, toDay, weekday, yearOf } from '@/lib/calendar';
import { holidayOf, holidaysOf, LAST_YEAR, leavesOf, type Span, spanText } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { font } from '@/theme';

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
      <PageHead title="İzin günlerin" onBack={back} />
      <Txt>Bu günlerde iş günü zincirlerin senden bir şey beklemez, hatırlatma da gelmez.</Txt>
      <Button title="İzin ekle" icon="plus" onPress={() => router.push('/leave-add')} style={{ marginTop: 16 }} />
      {all.length + working.length > 0 && (
        <Box rows style={{ marginTop: 18 }}>
          {working.map((d) => <Row key={`w${d}`} title={formatDayLong(d)} note={`${holidayOf(d) ?? 'Tatil'}, çalışıyorsun`} right={<Button small look="outline" title="Kaldır" accessibilityLabel={`${formatDayLong(d)}: yeniden tatil olsun`} onPress={() => dispatch({ type: 'working', day: d, on: false })} />} />)}
          {all.map((l) => {
            const now = l.from <= today && l.to >= today;
            return <Row key={`${l.from}`} title={l.from === l.to ? formatDayLong(l.from) : spanText(l)} note={`${l.n} iş günü${now ? ', sürüyor' : l.to < today ? ', geçti' : ''}`} right={<Button small look={l.to < today ? 'text' : 'outline'} title={now ? 'Erken döndüm' : 'Kaldır'} accessibilityLabel={`${spanText(l)} izni: ${now ? 'erken döndüm' : 'kaldır'}`} onPress={() => drop(l)} />} />;
          })}
        </Box>
      )}
      <Box rows style={{ marginTop: 14 }}>
        <Fold title={`${year} resmi tatilleri`} note="Kendiliğinden işlenir, bir şey yapman gerekmez">
          {holidaysOf(year).map((h) => (
            <View key={h.from} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 5 }}>
              <Txt style={{ flex: 1, fontFamily: font.heavy, fontSize: 15 }}>{h.name}</Txt>
              <Txt kind="note">{`${spanText(h)}, ${DAYS_SHORT[weekday(h.from)]}${h.from === h.to ? '' : ` – ${DAYS_SHORT[weekday(h.to)]}`}`}</Txt>
            </View>
          ))}
          {year > LAST_YEAR && <Txt kind="note" style={{ marginTop: 8 }}>Ramazan ve Kurban bayramının günleri bu yıl için daha eklenmedi.</Txt>}
          <Txt kind="note" style={{ marginTop: 8 }}>Arifeler ve 28 Ekim yarım gündür, iş günü sayılır. O gün de izinliysen buradan ekle.</Txt>
        </Fold>
      </Box>
    </Screen>
  );
}
