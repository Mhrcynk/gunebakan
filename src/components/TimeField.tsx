import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { color, font } from '@/theme';
import { Collapse, Press } from './motion';
import { Txt } from './ui';
import { iki } from '../../ortak/dil';

const two = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => two(i));
const MINUTES = Array.from({ length: 12 }, (_, i) => two(i * 5));

const Cells = ({ title, items, value, onPick }: { title: string; items: string[]; value: string; onPick: (v: string) => void }) => (
  <View>
    <Txt kind="note" style={styles.title}>{title}</Txt>
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={title}>
      {items.map((v) => (
        <Press key={v} to={0.88} accessibilityRole="radio" accessibilityState={{ checked: v === value }} accessibilityLabel={`${title} ${v}`} onPress={() => onPick(v)} style={styles.cell}>
          <View style={[styles.dot, v === value && styles.on]}>
            <Txt maxFontSizeMultiplier={1.1} style={v === value ? { fontFamily: font.heavy, color: color.on } : { fontFamily: font.regular }}>{v}</Txt>
          </View>
        </Press>
      ))}
    </View>
  </View>
);

/** Saat seçici. Telefonun kendi penceresi açılmaz, iPhone'da ve Android'de aynı görünür */
export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [h, m] = value.split(':');
  return (
    <View>
      <View style={styles.row}>
        <Txt kind="label" style={{ flex: 1 }}>{iki('Hatırlatma saati', 'Reminder time')}</Txt>
        <Press accessibilityRole="button" accessibilityLabel={iki(`Hatırlatma saati ${value}, değiştir`, `Reminder time ${value}, change`)} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={[styles.box, open && { borderColor: color.ink }]}>
          <Txt style={styles.text}>{value}</Txt>
        </Press>
      </View>
      <Collapse open={open}>
        <View style={styles.sheet}>
          <Cells title={iki('Saat', 'Hour')} items={HOURS} value={h} onPick={(v) => onChange(`${v}:${m}`)} />
          <Cells title={iki('Dakika', 'Minute')} items={MINUTES} value={m} onPick={(v) => onChange(`${h}:${v}`)} />
        </View>
      </Collapse>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  box: { minHeight: 48, width: 96, borderWidth: 2, borderColor: color.line, borderRadius: 14, backgroundColor: color.white, justifyContent: 'center', alignItems: 'center' },
  text: { fontFamily: font.heavy, fontSize: 16, color: color.ink, textAlign: 'center' },
  sheet: { marginTop: 10, backgroundColor: color.sand, borderRadius: 20, padding: 8, paddingBottom: 10 },
  title: { marginTop: 4, marginLeft: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 6}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  on: { borderWidth: 3, borderColor: color.ink, backgroundColor: color.dolgu },
});
