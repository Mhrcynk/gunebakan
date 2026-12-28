import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { color, font } from '@/theme';
import { Txt } from './ui';

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toText = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.row}>
      <Txt kind="label" style={{ flex: 1 }}>Hatırlatma saati</Txt>
      {Platform.OS === 'web' ? (
        <TextInput accessibilityLabel="Hatırlatma saati" value={value} onChangeText={(v) => /^\d{2}:\d{2}$/.test(v) && onChange(v)} style={[styles.box, styles.text]} />
      ) : Platform.OS === 'ios' ? (
        <DateTimePicker mode="time" display="compact" locale="tr-TR" value={toDate(value)} onChange={(_, d) => d && onChange(toText(d))} accentColor={color.ink} themeVariant="light" />
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.box}>
          <Txt style={styles.text}>{value}</Txt>
        </Pressable>
      )}
      {open && (
        <DateTimePicker
          mode="time"
          is24Hour
          value={toDate(value)}
          onChange={(_, d) => {
            setOpen(false);
            if (d) onChange(toText(d));
          }}
        />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  box: { minHeight: 48, width: 96, borderWidth: 2, borderColor: color.line, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  text: { fontFamily: font.bold, fontSize: 18, color: color.ink, textAlign: 'center' },
});
