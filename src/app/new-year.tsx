import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press } from '@/components/motion';
import { Box } from '@/components/Box';
import { Screen } from '@/components/Screen';
import { WholeSun, YearSun } from '@/components/YearSun';
import { Switch } from '@/components/Switch';
import { Title, topRoom } from '@/components/Head';
import { Button, Field, Txt } from '@/components/ui';
import { chainYear, formatDay, formatDayLong, toDay, weeksOfYear } from '@/lib/calendar';
import { pagesOf, raysOf, wholeSun, yearAt, yearNameOf } from '@/lib/chains';
import { chainsIn } from '@/lib/yearPage';
import { withNames } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../ortak/dil';

export default function NewYear() {
  const { state, today, dispatch, together } = useStore();
  const insets = useSafeAreaInsets();
  const year = chainYear(today);
  const chains = state.chains.filter((c) => !c.weeks && !c.archived);
  const old = chains.filter((c) => yearAt(c, toDay(c.start)) < year);
  const past = Math.max(state.seen.year ?? 0, old.length ? Math.min(...old.map((c) => yearAt(c, toDay(c.start)))) : year - 1);
  const [drop, setDrop] = useState<string[]>([]);
  const [title, setTitle] = useState(yearNameOf(state.chains, year));
  const weeks = weeksOfYear(year);
  // Tek zincirde kendi güneşi aşağıda zaten durur
  const kept = chainsIn(state.chains, past, today);
  const whole = kept.length > 1 ? wholeSun(kept, past) : [];
  const start = () => {
    chains.filter((c) => drop.includes(c.id)).forEach(together.end);
    dispatch({ type: 'newYear', year, keep: chains.filter((c) => !drop.includes(c.id)).map((c) => c.id), title });
    router.dismissTo('/');
  };
  return (
    <Screen
      top={
        <View style={{ backgroundColor: color.sand, paddingTop: topRoom(insets.top), paddingHorizontal: 24, paddingBottom: 18 }}>
          <Txt>{formatDayLong(today)}</Txt>
          <Title>{iki(`${year} zinciri hazır`, `Your ${year} chain is ready`)}</Title>
          <Txt style={{ marginTop: 6 }}>{iki(`${weeks.length} halka kendiliğinden dizildi. İlki ${formatDay(weeks[0])}, sonuncusu ${formatDay(weeks[weeks.length - 1])} haftası.`, `${cogul(weeks.length, 'ring')} lined up on their own. The first is the week of ${formatDay(weeks[0])}, the last the week of ${formatDay(weeks[weeks.length - 1])}.`)}</Txt>
        </View>
      }
      footer={<Button title={iki(`${year} zincirine başla`, `Start the ${year} chain`)} onPress={start} />}
    >
      {whole.some((w) => w.n) && (
        <View accessible accessibilityLabel={iki(`${past} güneşin: ${whole.filter((w) => w.n).length} haftada halka kapattın`, `Your ${past} sun: you closed a ring in ${cogul(whole.filter((w) => w.n).length, 'week')}`)} style={{ alignItems: 'center', marginBottom: 18 }}>
          <WholeSun size={184} weeks={whole} />
          <Txt kind="strong" style={{ marginTop: 2 }}>{iki(`${past} güneşin`, `Your ${past} sun`)}</Txt>
          <Txt kind="note" style={{ textAlign: 'center' }}>{iki('Bütün zincirlerinin bir yılı', 'A year of all your chains')}</Txt>
        </View>
      )}
      {old.length > 0 && <Txt kind="label">{iki('Hangileri devam etsin?', 'Which ones should continue?')}</Txt>}
      <Box rows>{old.map((c) => {
        const keep = !drop.includes(c.id);
        const sun = raysOf(c, past);
        return (
          <Press
            key={c.id}
            accessibilityRole="switch"
            accessibilityState={{ checked: keep }}
            onPress={() => setDrop(keep ? [...drop, c.id] : drop.filter((x) => x !== c.id))}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 84, gap: 12, borderBottomWidth: 1, borderColor: color.line }}
          >
            <YearSun size={68} n={sun.n} total={sun.total} />
            <View style={{ flex: 1 }}>
              <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 16 }}>{c.name}</Txt>
              <Txt kind="note">{iki(`${past} güneşi: ${sun.n} ışın`, `The ${past} sun: ${cogul(sun.n, 'ray')}`)}</Txt>
              {!!withNames(c.ortak) && <Txt kind="note">{keep ? iki(`${withNames(c.ortak)} ile`, `With ${withNames(c.ortak)}`) : iki(`${withNames(c.ortak)} ile birlikte yapmanız da biter`, `Doing it together with ${withNames(c.ortak)} ends too`)}</Txt>}
            </View>
            <Switch on={keep} />
          </Press>
        );
      })}</Box>
      {old.length > 0 && <Button title={iki(`${past} sayfasını aç`, `Open the ${past} page`)} look="outline" onPress={() => router.push({ pathname: '/year', params: { year: String(past) } })} style={{ marginTop: 18 }} />}
      {state.chains.some((c) => !c.weeks && pagesOf(c, past).length > 0) && <Button title={iki(`${past} defterini oku`, `Read your ${past} notebook`)} look="outline" onPress={() => router.push({ pathname: '/book', params: { year: String(past) } })} style={{ marginTop: 10 }} />}
      <Field label={iki('Bu yılı hangi adla anmak istersin?', 'What name would you give this year?')} value={title} onChangeText={setTitle} maxLength={24} placeholder={iki('Derinleşme yılı', 'The year of going deeper')} style={{ marginTop: 22 }} />
    </Screen>
  );
}
