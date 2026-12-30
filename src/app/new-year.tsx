import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { YearSun } from '@/components/YearSun';
import { Switch } from '@/components/Switch';
import { Button, Field, fit, Txt } from '@/components/ui';
import { chainYear, formatDay, formatDayLong, toDay, weeksOfYear } from '@/lib/calendar';
import { pagesOf, raysOf, yearAt } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { withNames } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function NewYear() {
  const { state, today, dispatch, together } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useStage();
  const year = chainYear(today);
  const chains = state.chains.filter((c) => !c.weeks && !c.archived);
  const old = chains.filter((c) => yearAt(c, toDay(c.start)) < year);
  const past = Math.max(state.seen.year ?? 0, old.length ? Math.min(...old.map((c) => yearAt(c, toDay(c.start)))) : year - 1);
  const [drop, setDrop] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const weeks = weeksOfYear(year);
  const start = () => {
    chains.filter((c) => drop.includes(c.id)).forEach(together.end);
    dispatch({ type: 'newYear', year, keep: chains.filter((c) => !drop.includes(c.id)).map((c) => c.id), title });
    router.dismissTo('/');
  };
  return (
    <Screen
      top={
        <View style={{ backgroundColor: color.sand, paddingTop: insets.top + 14, paddingHorizontal: 24, paddingBottom: 18 }}>
          <Txt>{formatDayLong(today)}</Txt>
          <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(`${year} zinciri hazır`, width - 48, 38)}>{year} zinciri hazır</Txt>
          <Txt style={{ marginTop: 6 }}>{weeks.length} halka kendiliğinden dizildi. İlki {formatDay(weeks[0])}, sonuncusu {formatDay(weeks[weeks.length - 1])} haftası.</Txt>
        </View>
      }
      footer={<Button title={`${year} zincirine başla`} onPress={start} />}
    >
      {old.length > 0 && <Txt kind="label">Hangileri devam etsin?</Txt>}
      {old.map((c) => {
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
              <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{c.name}</Txt>
              <Txt kind="note">{past} güneşi: {sun.n} ışın</Txt>
              {!!withNames(c.ortak) && <Txt kind="note">{keep ? `${withNames(c.ortak)} ile` : `${withNames(c.ortak)} ile birlikte yapmanız da biter`}</Txt>}
            </View>
            <Switch on={keep} />
          </Press>
        );
      })}
      {old.length > 0 && <Button title={`${past} sayfasını aç`} look="outline" onPress={() => router.push({ pathname: '/year', params: { year: String(past) } })} style={{ marginTop: 18 }} />}
      {state.chains.some((c) => !c.weeks && pagesOf(c, past).length > 0) && <Button title={`${past} defterini oku`} look="outline" onPress={() => router.push({ pathname: '/book', params: { year: String(past) } })} style={{ marginTop: 10 }} />}
      <Field label="Bu yılı hangi adla anmak istersin?" value={title} onChangeText={setTitle} maxLength={24} placeholder="Derinleşme yılı" style={{ marginTop: 22 }} />
    </Screen>
  );
}
