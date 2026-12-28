import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Collapse, Press, Swap } from '@/components/motion';
import { Sheet } from '@/components/Sheet';
import { Play, SketchRing } from '@/components/SketchRing';
import { Button, Field, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { dateOf, mondayOf, toISO, yearOf } from '@/lib/calendar';
import { countIn, goalOf, totalOf, totalText } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { playDrawing, stopDrawing } from '@/lib/sound';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function DaySheet() {
  const { id, play: first, comeback } = useLocalSearchParams<{ id: string; play?: string; comeback?: string }>();
  const { state, today, dispatch, markDay } = useStore();
  const chain = useChain(id);
  const key = useRef(1);
  const [play, setPlay] = useState<Play | null>(first ? { key: 1, index: Number(first), closes: false } : null);
  const iso = toISO(today);
  const [note, setNote] = useState(chain?.notes[iso] ?? '');

  useEffect(() => {
    if (play) playDrawing(play.index, play.closes, state.sound, chain ? arcsOf(goalOf(chain, mondayOf(today))) : 4);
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
  const title = !marked ? (n ? `Bu hafta ${n} gün` : 'Bugün yaptın mı?') : back ? 'Geri döndün' : n >= goal ? (n > goal && n > arcsOf(goal) ? (n === 7 ? 'Haftanın her günü' : 'Bir nokta daha') : 'Halka kapandı') : `${n}. gün tamam`;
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
  const leave = () => {
    if (note.trim() !== (chain.notes[iso] ?? '')) dispatch({ type: 'note', id: chain.id, day: iso, text: note });
    router.back();
  };

  return (
    <Sheet
      onClosed={leave}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <SketchRing width={112} height={116} cx={56} cy={66} r={38} n={n} goal={goal} play={play} />
          <View style={{ flex: 1 }}>
            <Swap value={title}>{(t) => <Txt kind="title" accessibilityRole="header">{t}</Txt>}</Swap>
            <Swap value={body}>{(t) => <Txt style={{ marginTop: 4 }}>{t}</Txt>}</Swap>
          </View>
        </View>
      }
    >
      {(close) => (
        <>
          <WeekStrip chain={chain} week={week} today={today} onToggle={toggle} />
          <Collapse open={!!marked && !!chain.tiny}>
            <Txt kind="label" style={{ paddingTop: 18, marginBottom: 10 }}>Bugün ne kadar yaptın?</Txt>
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
              {([[1, 'Tamamını', ''], [2, 'Küçük halini', chain.tiny]] as const).map(([value, label, hint]) => (
                <Press key={value} accessibilityRole="radio" accessibilityState={{ checked: marked === value }} onPress={() => dispatch({ type: 'mark', id: chain.id, day: iso, mark: value })} style={[styles.choice, marked === value && { borderColor: color.ink, backgroundColor: color.sand }]} hoverStyle={{ borderColor: color.template }}>
                  <Txt style={{ fontFamily: font.bold, textAlign: 'center' }}>{label}</Txt>
                  {!!hint && <Txt kind="note" style={{ textAlign: 'center' }}>{hint}</Txt>}
                </Press>
              ))}
            </View>
          </Collapse>
          <Field label="Bugünden bir satır" value={note} onChangeText={setNote} maxLength={140} placeholder="Yağmurda yürüdüm, iyi geldi" style={{ marginTop: 18 }} />
          {marked ? (
            <>
              <Button title="Tamam" onPress={close} style={{ marginTop: 20 }} />
              <Button title="Bugünü geri al" icon="undo" look="text" onPress={() => toggle(today, true)} style={{ marginTop: 4 }} />
            </>
          ) : (
            <Button title="Bugün yaptım" onPress={() => toggle(today, false)} style={{ marginTop: 20 }} />
          )}
        </>
      )}
    </Sheet>
  );
}
const styles = StyleSheet.create({
  choice: { flex: 1, minHeight: 60, borderWidth: 2, borderColor: color.line, borderRadius: 16, justifyContent: 'center', padding: 8 },
});
