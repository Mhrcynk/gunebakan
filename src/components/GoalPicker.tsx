import { StyleSheet, View } from 'react-native';

import { type Goal, GOALS, goalText, WORK_GOALS } from '@/lib/chains';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

const WORD = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı'];
const explain = (g: Goal) => (g === 7 ? iki('Yedi günün hepsi dolunca halka kapanır.', 'The ring closes when all seven days are filled.') : iki(`${g === 1 ? 'Hangi gün' : 'Hangi günler'} olduğu sana kalmış. ${WORD[g]} gün dolunca halka kapanır.`, `Which ${g === 1 ? 'day is' : 'days are'} up to you. The ring closes after ${cogul(g, 'day')}.`));
const explainWork = (g: Goal) => iki(`${WORD[g]} iş günü dolunca halka kapanır. Tatil ve izin olan hafta kısalır.`, `The ring closes after ${cogul(g, 'workday')}. Weeks with a holiday or a day off are shorter.`);

/** Halka haftada kaç günde kapansın? Seçilen sayının halkası yanında görünür */
export function GoalPicker({ value, onChange, work = false }: { /** Yalnızca iş günleri: en çok beş */ work?: boolean; value: Goal; onChange: (g: Goal) => void }) {
  return (
    <View>
      <View style={styles.show}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Ring size={104} n={value} goal={value} />
          <Txt maxFontSizeMultiplier={1} style={{ position: 'absolute', fontFamily: font.heavy, fontSize: 40, lineHeight: 48 }}>{value}</Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt kind="strong" style={{ fontSize: 21, lineHeight: 27 }}>{goalText(value, work)}</Txt>
          <Txt kind="note" style={{ marginTop: 3 }}>{work ? explainWork(value) : explain(value)}</Txt>
        </View>
      </View>
      <View style={[styles.row, work && { justifyContent: 'flex-start', gap: 12 }]} accessibilityRole="radiogroup" accessibilityLabel={iki('Haftada kaç gün?', 'How many days a week?')}>
        {(work ? WORK_GOALS : GOALS).map((g) => (
          <Press key={g} to={0.88} hitSlop={{ left: 3, right: 3 }} accessibilityRole="radio" accessibilityState={{ checked: g === value }} accessibilityLabel={goalText(g, work)} onPress={() => onChange(g)} style={styles.cell}>
            <View style={[styles.dot, g === value && { backgroundColor: color.bas }]}>
              <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: g === value ? font.bold : font.heavy, fontSize: 19, lineHeight: 26, ...(g === value && { color: color.onBas }) }}>{g}</Txt>
            </View>
          </Press>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  cell: { flexShrink: 1, width: 46, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  dot: { width: '100%', aspectRatio: 1, borderRadius: 23, backgroundColor: color.template, alignItems: 'center', justifyContent: 'center' },
  show: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 8, marginBottom: 14 },
});
