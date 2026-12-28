import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { formatAmount, Measure, stepOf } from '@/lib/measure';
import { color, font } from '@/theme';
import { IconButton, Txt } from './ui';

const show = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const read = (text: string) => Number(text.replace(',', '.'));

/** O gün gerçekten yapılan miktar: artı eksiyle ya da üstüne yazarak */
export function Amount({ value, full, onChange }: { value: number; full: Measure; onChange: (n: number) => void }) {
  // Yazarken yarım kalan metin (boş, "2,") ekranda durur, kayda geçmez
  const [draft, setDraft] = useState<string | null>(null);
  const step = stepOf(full);
  const more = value - full.amount;
  const set = (n: number) => (setDraft(null), onChange(n));
  return (
    <View>
      <View style={styles.box}>
        <IconButton icon="minus" label={`${show(step)} ${full.unit} azalt`} onPress={() => value > step && set(Math.max(step, (Math.ceil(value / step) - 1) * step))} style={value <= step && { opacity: 0.25 }} />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <TextInput
            accessibilityLabel={`Kaç ${full.unit} yaptın?`}
            value={draft ?? show(value)}
            onChangeText={(t) => {
              const clean = t.replace(/[^\d.,]/g, '');
              setDraft(clean);
              const n = read(clean);
              if (n > 0 && n < 100000) onChange(n);
            }}
            onBlur={() => setDraft(null)}
            inputMode="decimal"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
            maxFontSizeMultiplier={1.15}
            style={[styles.input, { width: Math.max(2, (draft ?? show(value)).length) * 17 + 10 }]}
          />
          <Txt style={{ fontFamily: font.semibold }}>{full.unit}</Txt>
        </View>
        <IconButton icon="plus" label={`${show(step)} ${full.unit} artır`} onPress={() => set((Math.floor(value / step) + 1) * step)} />
      </View>
      <Txt kind="note" accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>{more > 0 ? `${formatAmount({ amount: more, unit: full.unit })} fazladan, toplamına eklendi.` : 'Fazlasını yaptıysan sayıya dokunup yaz.'}</Txt>
    </View>
  );
}
const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 18, paddingHorizontal: 6, minHeight: 64 },
  input: { fontFamily: font.number, fontSize: 40, lineHeight: 48, height: 52, color: color.ink, textAlign: 'center', padding: 0, borderBottomWidth: 2, borderColor: color.template },
});
