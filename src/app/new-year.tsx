import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { YearSun } from '@/components/YearSun';
import { Switch } from '@/components/Switch';
import { Button, Field, Txt } from '@/components/ui';
import { chainYear, formatDay, formatDayLong, toDay, weeksOfYear } from '@/lib/calendar';
import { raysOf } from '@/lib/chains';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function NewYear() {
  const { state, today, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const year = chainYear(today);
  const past = state.seen.year ?? year - 1;
  const chains = state.chains.filter((c) => !c.weeks && !c.archived);
  const [drop, setDrop] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const weeks = weeksOfYear(year);
  const start = () => {
    dispatch({ type: 'newYear', year, keep: chains.filter((c) => !drop.includes(c.id)).map((c) => c.id), title });
    router.dismissTo('/');
  };
  return (
    <Screen
      top={
        <View style={{ backgroundColor: color.sand, paddingTop: insets.top + 14, paddingHorizontal: 24, paddingBottom: 18 }}>
          <Txt>{formatDayLong(today)}</Txt>
          <Txt kind="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 50, lineHeight: 58 }}>{year} zinciri hazır</Txt>
          <Txt style={{ marginTop: 6 }}>{weeks.length} halka kendiliğinden dizildi. İlki {formatDay(weeks[0])}, sonuncusu {formatDay(weeks[weeks.length - 1])} haftası.</Txt>
        </View>
      }
      footer={<Button title={`${year} zincirine başla`} onPress={start} />}
    >
      <Txt kind="label">Hangileri devam etsin?</Txt>
      {chains.filter((c) => chainYear(toDay(c.start)) < year).map((c) => {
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
              <Txt style={{ fontFamily: font.hand, fontSize: 20 }}>{c.name}</Txt>
              <Txt kind="note">{past} güneşi: {sun.n} ışın</Txt>
            </View>
            <Switch on={keep} />
          </Press>
        );
      })}
      <Field label="Bu yılı hangi adla anmak istersin?" value={title} onChangeText={setTitle} maxLength={24} placeholder="Derinleşme yılı" style={{ marginTop: 22 }} />
    </Screen>
  );
}
