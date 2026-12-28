import { StyleSheet, View } from 'react-native';

import { goalText } from '@/lib/advice';
import { Goal, GOALS } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Txt } from './ui';

const WORD = ['', 'tek', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi'];
const explain = (g: Goal) => (g === 7 ? 'Halka yedi günün tamamında kapanır.' : g === 1 ? 'Tek günde kapanır, fazlası ışın olur.' : g <= 4 ? `${WORD[g].charAt(0).toLocaleUpperCase('tr') + WORD[g].slice(1)} yayda kapanır, fazlası ışın olur.` : `Dört yay, ${WORD[g - arcsOf(g)]} ışınla kapanır.`);

/** Halka haftada kaç günde kapansın? Seçilen sayının halkası yanında görünür. */
export function GoalPicker({ value, onChange }: { value: Goal; onChange: (g: Goal) => void }) {
  return (
    <View>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Haftada kaç gün?">
        {GOALS.map((g) => (
          <Press key={g} to={0.88} accessibilityRole="radio" accessibilityState={{ checked: g === value }} accessibilityLabel={goalText(g)} onPress={() => onChange(g)} style={styles.cell}>
            <View style={[styles.dot, g === value && { backgroundColor: color.ink, borderColor: color.ink }]}>
              <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 22, color: g === value ? color.white : color.ink }}>{g}</Txt>
            </View>
          </Press>
        ))}
      </View>
      <View style={styles.show}>
        <Ring size={92} n={value} goal={value} num={value} seed={value + 3} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong">{goalText(value)}</Txt>
          <Txt kind="note" style={{ marginTop: 2 }}>{explain(value)}</Txt>
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -2 },
  cell: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: color.faint, alignItems: 'center', justifyContent: 'center' },
  show: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
});
