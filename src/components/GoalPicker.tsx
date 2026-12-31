import { StyleSheet, View } from 'react-native';

import { Goal, GOALS, goalText } from '@/lib/chains';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Txt } from './ui';

const WORD = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı'];
const explain = (g: Goal) => (g === 7 ? 'Yedi günün hepsi dolunca halka kapanır.' : `${g === 1 ? 'Hangi gün' : 'Hangi günler'} olduğu sana kalmış. ${WORD[g]} gün dolunca halka kapanır.`);

/** Halka haftada kaç günde kapansın? Seçilen sayının halkası yanında görünür. */
export function GoalPicker({ value, onChange }: { value: Goal; onChange: (g: Goal) => void }) {
  return (
    <View>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Haftada kaç gün?">
        {GOALS.map((g) => (
          <Press key={g} to={0.88} hitSlop={{ left: 3, right: 3 }} accessibilityRole="radio" accessibilityState={{ checked: g === value }} accessibilityLabel={goalText(g)} onPress={() => onChange(g)} style={styles.cell}>
            <View style={[styles.dot, g === value && { backgroundColor: color.tint, borderColor: color.ink, borderWidth: 3 }]}>
              <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 16, lineHeight: 24, ...(g === value && { color: color.on }) }}>{g}</Txt>
            </View>
          </Press>
        ))}
      </View>
      <View style={styles.show}>
        <Ring bare size={92} n={value - 1} goal={value} hot seed={value + 3} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong">{goalText(value)}</Txt>
          <Txt kind="note" style={{ marginTop: 2 }}>{explain(value)}</Txt>
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  cell: { flexShrink: 1, width: 42, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: '100%', aspectRatio: 1, borderRadius: 21, borderWidth: 2, borderColor: color.faint, alignItems: 'center', justifyContent: 'center' },
  show: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
});
