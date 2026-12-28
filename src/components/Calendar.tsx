import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DAY, Day, DAYS_SHORT, formatDayLong, monthOf, MONTHS, weekday, yearOf } from '@/lib/calendar';
import { color, font } from '@/theme';
import { IconButton, Txt } from './ui';

type Props = { value: Day; min: Day; max: Day; today: Day; onChange: (d: Day) => void };

/** Ay takvimi. Hafta pazartesi başlar, seçilemeyen günler soluktur. */
export function Calendar({ value, min, max, today, onChange }: Props) {
  const [first, setFirst] = useState(() => Date.UTC(yearOf(value), monthOf(value), 1));
  const month = (by: number) => Date.UTC(yearOf(first), monthOf(first) + by, 1);
  const count = Math.round((month(1) - first) / DAY);
  const cells = Array.from({ length: Math.ceil((weekday(first) + count) / 7) * 7 }, (_, i) => i - weekday(first));
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <IconButton icon="back" label="Önceki ay" onPress={() => first > min && setFirst(month(-1))} style={first <= min && { opacity: 0.25 }} />
        <Txt kind="label" accessibilityLiveRegion="polite">{MONTHS[monthOf(first)]} {yearOf(first)}</Txt>
        <IconButton icon="next" label="Sonraki ay" onPress={() => month(1) <= max && setFirst(month(1))} style={month(1) > max && { opacity: 0.25 }} />
      </View>
      <View style={styles.grid}>
        {DAYS_SHORT.map((d) => (
          <Txt key={d} kind="note" maxFontSizeMultiplier={1.1} style={[styles.cell, { height: 24, textAlign: 'center', fontSize: 13 }]}>{d}</Txt>
        ))}
        {cells.map((i) => {
          if (i < 0 || i >= count) return <View key={i} style={styles.cell} />;
          const day = first + i * DAY;
          const on = day === value;
          const off = day < min || day > max;
          return (
            <Pressable key={i} disabled={off} accessibilityRole="button" accessibilityLabel={formatDayLong(day)} accessibilityState={{ selected: on, disabled: off }} onPress={() => onChange(day)} style={styles.cell}>
              <View style={[styles.day, day === today && { borderColor: color.ink }, on && { backgroundColor: color.ink, borderColor: color.ink }]}>
                <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: on || day === today ? font.bold : font.medium, color: on ? color.white : color.ink, opacity: off ? 0.3 : 1 }}>{i + 1}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  box: { marginTop: 10, backgroundColor: color.sand, borderRadius: 20, padding: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
});
