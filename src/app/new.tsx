import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Calendar } from '@/components/Calendar';
import { Collapse, Enter, Shake, Swap } from '@/components/motion';
import { MiniShape } from '@/components/MiniShape';
import { Screen } from '@/components/Screen';
import { TimeField } from '@/components/TimeField';
import { Button, Chips, Field, IconButton, Txt } from '@/components/ui';
import { chainYear, DAY, Day, formatDay, formatDayLong, mondayOf, WEEK, weeksOfYear } from '@/lib/calendar';
import { durationName, Goal, MAX_WEEKS, startFor, startLimits } from '@/lib/chains';
import { CUES, timeFor } from '@/lib/cues';
import { askPermission } from '@/lib/notifications';
import { Draft } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { color, font } from '@/theme';

type Begin = 'today' | 'monday' | 'pick';
type Length = 1 | 4 | 0 | -1; // -1: süreyi seç, 0: bütün yıl

export default function NewChain() {
  const { today, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2>(1);
  const [length, setLength] = useState<Length>(4);
  const [custom, setCustom] = useState(6);
  // Dokunulmadıysa süreye göre önerilen gün
  const [begin, setBegin] = useState<Begin | null>(null);
  const [day, setDay] = useState<Day>(today);
  const [missing, setMissing] = useState(0);
  // İkinci adımdan geri dönünce içerik ters yönden gelir
  const [dir, setDir] = useState(0);
  const [d, setD] = useState<Omit<Draft, 'weeks'>>({ name: '', tiny: '', cue: CUES[0].value, time: CUES[0].time, why: '', title: '', goal: 4 });
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 1) return false;
      setStep(1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  const weeks = length === 0 ? null : length === -1 ? custom : length;
  const monday = mondayOf(today) + WEEK;
  const limits = startLimits(today, weeks);
  const chosen: Begin = begin ?? (startFor(today, weeks) === today ? 'today' : 'monday');
  const start = chosen === 'today' ? today : chosen === 'monday' ? monday : Math.min(limits.max, Math.max(limits.min, day));
  const past = start < today;
  const end = weeks ? mondayOf(start) + weeks * WEEK - DAY : null;
  const span = `${formatDayLong(start)} başlar, ${end ? `${formatDayLong(end)} biter` : 'yıl boyunca sürer'}.${past ? ' Geçen günleri zincir ekranından işaretleyebilirsin.' : ''}`;
  const name = d.name.trim();

  const save = () => {
    dispatch({ type: 'add', id: newId(), draft: { ...d, weeks, start }, today });
    router.dismissTo('/');
    // İzin, ne işe yarayacağı belli olduktan sonra istenir
    askPermission().catch(() => {});
  };

  if (step === 1) {
    return (
      <Screen
        top={
          <View style={[styles.top, { paddingTop: insets.top + 4 }]}>
            <View style={{ flex: 1 }}>
              <IconButton icon="close" label="Vazgeç" onPress={() => router.back()} style={{ marginLeft: -14 }} />
              <Txt kind="title" accessibilityRole="header" numberOfLines={3} adjustsFontSizeToFit>{name || 'Yeni zincir'}</Txt>
              <Swap value={`${durationName(weeks)}, ${d.goal === 7 ? 'her gün' : 'haftada 4 gün'}`}>{(t) => <Txt style={{ marginTop: 6 }}>{t}</Txt>}</Swap>
            </View>
            <MiniShape count={weeks ?? weeksOfYear(chainYear(start)).length} />
          </View>
        }
        footer={<Button title="Devam" onPress={() => (name ? (setDir(1), setStep(2)) : setMissing(missing + 1))} />}
      >
        <Enter x={dir ? -20 : 0}>
        <Txt kind="label">Sonucu hazır olsa bile neyi yapmak istersin?</Txt>
        <Shake times={missing}>
        <TextInput
          accessibilityLabel="Neyi yapmak istersin?"
          value={d.name}
          onChangeText={(v) => (setMissing(0), set({ name: v }))}
          placeholder="10 sayfa kitap"
          placeholderTextColor="#7D735F"
          maxLength={40}
          returnKeyType="done"
          style={styles.input}
        />
        <Txt kind="note" style={{ marginTop: 6, color: missing ? '#A3341A' : color.mute }}>{missing ? 'Önce ne yapacağını yaz.' : 'Ölçüsüyle yaz: 10 sayfa, yarım saat, 2 km.'}</Txt>
        </Shake>
        <Txt kind="label" style={styles.gap}>Ne kadar sürsün?</Txt>
        <Chips<Length>
          value={length}
          onChange={setLength}
          options={[{ value: 1, label: '1 hafta' }, { value: 4, label: '1 ay' }, { value: -1, label: 'Süreyi seç' }, { value: 0, label: 'Bütün yıl' }]}
        />
        <Collapse open={length === -1}>
          <View style={styles.stepper}>
            <IconButton icon="minus" label="Bir hafta azalt" onPress={() => setCustom(Math.max(2, custom - 1))} />
            <Txt kind="label" accessibilityLiveRegion="polite">{custom} hafta</Txt>
            <IconButton icon="plus" label="Bir hafta artır" onPress={() => setCustom(Math.min(MAX_WEEKS, custom + 1))} />
          </View>
        </Collapse>
        <Txt kind="label" style={styles.gap}>Ne zaman başlasın?</Txt>
        <Chips<Begin>
          value={chosen}
          onChange={(b) => (b === 'pick' && begin !== 'pick' && setDay(start), setBegin(b))}
          options={[{ value: 'today', label: 'Bugün' }, { value: 'monday', label: `${formatDay(monday)} Pazartesi` }, { value: 'pick', label: 'Başka bir gün seç' }]}
        />
        <Collapse open={chosen === 'pick'}><Calendar value={start} min={limits.min} max={limits.max} today={today} onChange={setDay} /></Collapse>
        <Swap value={span}>{(t) => <Txt kind="note" style={{ marginTop: 10 }}>{t}</Txt>}</Swap>
        <Txt kind="label" style={styles.gap}>Ne sıklıkta?</Txt>
        <Chips<Goal> value={d.goal} onChange={(goal) => set({ goal })} options={[{ value: 4, label: 'Haftada 4 gün' }, { value: 7, label: 'Her gün' }]} />
        <Txt kind="note" style={{ marginTop: 10 }}>Bırakmak istediğin bir şey için her günü seç.</Txt>
        </Enter>
      </Screen>
    );
  }
  return (
    <Screen
      top={
        <View style={[styles.top, { flexDirection: 'column', paddingTop: insets.top + 4, paddingBottom: 18 }]}>
          <IconButton icon="back" label="Önceki adıma dön" onPress={() => (setDir(-1), setStep(1))} style={{ marginLeft: -14 }} />
          <Txt kind="title" accessibilityRole="header">{d.cue} {name}</Txt>
          <Txt style={{ marginTop: 6 }}>{d.tiny.trim() ? `Zor günde ${d.tiny.trim()} da yeter.` : 'Zor günler için küçük bir hali de olsun.'}</Txt>
        </View>
      }
      footer={<Button title="Zinciri başlat" onPress={save} />}
    >
      <Enter x={20}>
      <Txt kind="label" style={{ marginBottom: 10 }}>Neyin ardından?</Txt>
      <Chips value={d.cue} onChange={(cue) => set({ cue, time: timeFor(cue) ?? d.time })} options={CUES} />
      <View style={{ marginTop: 12 }}>
        <TimeField value={d.time} onChange={(time) => set({ time })} />
      </View>
      <Field label="Zor günde en azı ne olsun?" value={d.tiny} onChangeText={(tiny) => set({ tiny })} maxLength={24} placeholder="1 sayfa" style={{ marginTop: 16 }} />
      <Field label="Zorlandığında okuman için bir cümle yaz" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Telefonsuz bir yarım saatim olsun" style={{ marginTop: 18 }} />
      {!weeks && <Field label="Yıl sonunda bu yılı hangi adla anacaksın?" value={d.title} onChangeText={(title) => set({ title })} maxLength={24} placeholder="Okuma yılı" style={{ marginTop: 18 }} />}
      </Enter>
    </Screen>
  );
}
const styles = StyleSheet.create({
  top: { backgroundColor: color.sand, flexDirection: 'row', paddingHorizontal: 24, paddingRight: 12 },
  gap: { marginTop: 22, marginBottom: 10 },
  input: { minHeight: 46, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.regular, fontSize: 19, color: color.ink, paddingVertical: 8 },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 14, paddingHorizontal: 4, minHeight: 52 },
});
