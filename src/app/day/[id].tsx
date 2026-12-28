import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Play, SketchRing } from '@/components/SketchRing';
import { Button, Field, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { dateOf, mondayOf, toISO, yearOf } from '@/lib/calendar';
import { countIn, goalOf, totalOf, totalText } from '@/lib/chains';
import { playDrawing, stopDrawing } from '@/lib/sound';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function DaySheet() {
  const { id, play: first, comeback } = useLocalSearchParams<{ id: string; play?: string; comeback?: string }>();
  const { state, today, dispatch, markDay } = useStore();
  const chain = useChain(id);
  const insets = useSafeAreaInsets();
  const key = useRef(1);
  const [play, setPlay] = useState<Play | null>(first ? { key: 1, index: Number(first), closes: false } : null);
  const iso = toISO(today);
  const [note, setNote] = useState(chain?.notes[iso] ?? '');

  useEffect(() => {
    if (play) playDrawing(play.index, play.closes, state.sound);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play?.key]);
  useEffect(() => stopDrawing, []);
  if (!chain) return null;

  const week = mondayOf(today);
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  const left = goal - n;
  const marked = chain.days[iso];
  const back = comeback === '1' && !!marked;
  const title = back ? 'Geri döndün' : n >= goal ? (n > 4 && goal === 4 ? 'Bir ışın daha' : 'Halka kapandı') : n ? `${n}. gün tamam` : 'Henüz gün yok';
  const body = back
    ? `Zor olan buydu. ${left > 0 ? `Bu halkaya ${left} gün kaldı.` : 'Üstelik halka da kapandı.'}`
    : n >= goal
      ? `${chain.name}. Şimdiye kadar ${totalText(totalOf(chain, yearOf(week)))}.`
      : `${chain.name}. Kapanmasına ${left} gün var.`;

  const toggle = (day: number, was: boolean) => {
    if (was) {
      setPlay(null);
      return dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null });
    }
    const r = markDay(chain.id, 1, day);
    setPlay({ key: ++key.current, index: r.index, closes: r.closes });
  };
  const close = () => {
    if (note.trim() !== (chain.notes[iso] ?? '')) dispatch({ type: 'note', id: chain.id, day: iso, text: note });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.shade} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityLabel="Kapat" onPress={close} style={{ flex: 1, minHeight: 60 }} />
      <View style={styles.sheet}>
        <ScrollView bounces={false} keyboardShouldPersistTaps="handled" style={{ overflow: 'visible' }} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: Math.max(18, insets.bottom) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <SketchRing width={112} height={116} cx={56} cy={66} r={38} n={n} goal={goal} num={dateOf(week)} play={play} />
            <View style={{ flex: 1 }}>
              <Txt kind="title" accessibilityRole="header">{title}</Txt>
              <Txt style={{ marginTop: 4 }}>{body}</Txt>
            </View>
          </View>
          <View style={{ marginTop: 14 }}>
            <WeekStrip chain={chain} week={week} today={today} onToggle={toggle} />
          </View>
          {!!marked && !!chain.tiny && (
            <>
              <Txt kind="label" style={{ marginTop: 18, marginBottom: 10 }}>Bugün ne kadar yaptın?</Txt>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {([[1, 'Tamamını', ''], [2, 'Küçük halini', chain.tiny]] as const).map(([value, label, hint]) => (
                  <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: marked === value }} onPress={() => dispatch({ type: 'mark', id: chain.id, day: iso, mark: value })} style={[styles.choice, marked === value && { borderColor: color.ink }]}>
                    <Txt style={{ fontFamily: font.bold, textAlign: 'center' }}>{label}</Txt>
                    {!!hint && <Txt kind="note" style={{ textAlign: 'center' }}>{hint}</Txt>}
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <Field label="Bugünden bir satır" value={note} onChangeText={setNote} maxLength={140} placeholder="Yağmurda yürüdüm, iyi geldi" style={{ marginTop: 18 }} />
          <Button title="Tamam" onPress={close} style={{ marginTop: 20 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(42,36,24,0.45)' },
  sheet: { backgroundColor: color.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '92%', flexShrink: 1 },
  choice: { flex: 1, minHeight: 60, borderWidth: 2, borderColor: color.line, borderRadius: 16, justifyContent: 'center', padding: 8 },
});
