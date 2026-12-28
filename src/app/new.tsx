import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Calendar } from '@/components/Calendar';
import { MiniShape } from '@/components/MiniShape';
import { Collapse, Enter, Press, Shake, Swap } from '@/components/motion';
import { Ring } from '@/components/Ring';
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
const IDEAS: { name: string; tiny: string; goal: Goal }[] = [
  { name: '10 sayfa kitap', tiny: '1 sayfa', goal: 4 },
  { name: 'Yarım saat yürüyüş', tiny: '5 dakika', goal: 4 },
  { name: '20 dakika İngilizce', tiny: '1 kelime', goal: 4 },
  { name: 'Sosyal medyasız gün', tiny: '', goal: 7 },
];
const TITLES = ['', 'Neyi yapmak istiyorsun?', 'Ne kadar sürsün?', 'Ne zaman yapacaksın?', 'Zor günler için hazırlan'];

/** Her adımda tek soru. Sağ üstteki halka her adımda bir yay kazanır, dördüncüde kapanır. */
export default function NewChain() {
  const { today, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(0);
  const [length, setLength] = useState<Length>(4);
  const [custom, setCustom] = useState(6);
  // Dokunulmadıysa süreye göre önerilen gün
  const [begin, setBegin] = useState<Begin | null>(null);
  const [day, setDay] = useState<Day>(today);
  const [missing, setMissing] = useState(0);
  const [d, setD] = useState<Omit<Draft, 'weeks'>>({ name: '', tiny: '', cue: CUES[0].value, time: CUES[0].time, why: '', title: '', goal: 4 });
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 1) return false;
      go(step - 1);
      return true;
    });
    return () => sub.remove();
  });

  const weeks = length === 0 ? null : length === -1 ? custom : length;
  const monday = mondayOf(today) + WEEK;
  const limits = startLimits(today, weeks);
  const chosen: Begin = begin ?? (startFor(today, weeks) === today ? 'today' : 'monday');
  const start = chosen === 'today' ? today : chosen === 'monday' ? monday : Math.min(limits.max, Math.max(limits.min, day));
  const end = weeks ? mondayOf(start) + weeks * WEEK - DAY : null;
  const rings = weeks ?? weeksOfYear(chainYear(start)).length;
  const span = `${formatDayLong(start)} başlar, ${end ? `${formatDayLong(end)} biter` : 'yıl boyunca sürer'}.${start < today ? ' Geçen günleri zincirin içinden işaretleyebilirsin.' : ''}`;
  const name = d.name.trim();

  const next = () => {
    if (step === 1 && !name) return setMissing(missing + 1);
    if (step < 4) return go(step + 1);
    dispatch({ type: 'add', id: newId(), draft: { ...d, weeks, start }, today });
    router.dismissTo('/');
    // İzin, ne işe yarayacağı belli olduktan sonra istenir
    askPermission().catch(() => {});
  };

  return (
    <Screen
      top={
        <View style={[styles.top, { paddingTop: insets.top + 4 }]}>
          <View style={{ flex: 1 }}>
            <IconButton icon={step === 1 ? 'close' : 'back'} label={step === 1 ? 'Vazgeç' : 'Önceki adıma dön'} onPress={() => (step === 1 ? router.back() : go(step - 1))} style={{ marginLeft: -14 }} />
            <Swap value={TITLES[step]}>{(t) => <Txt kind="title" accessibilityRole="header">{t}</Txt>}</Swap>
          </View>
          <View accessible accessibilityLabel={`4 adımdan ${step}.`} style={{ alignSelf: 'flex-end' }}>
            <Ring size={112} n={step - 1} goal={4} num={step} seed={9} />
          </View>
        </View>
      }
      footer={<Button title={step === 4 ? 'Zinciri başlat' : 'Devam'} onPress={next} />}
    >
      <Enter key={step} x={dir * 20}>
        {step === 1 && (
          <>
            <Shake times={missing}>
              <TextInput
                accessibilityLabel="Neyi yapmak istiyorsun?"
                value={d.name}
                onChangeText={(v) => (setMissing(0), set({ name: v }))}
                onSubmitEditing={next}
                placeholder="10 sayfa kitap"
                placeholderTextColor="#7D735F"
                maxLength={40}
                returnKeyType="done"
                style={styles.input}
              />
              <Txt kind="note" style={{ marginTop: 6, color: missing ? color.danger : color.mute }}>{missing ? 'Önce ne yapacağını yaz.' : 'Ölçüsüyle yaz: 10 sayfa, yarım saat, 2 km.'}</Txt>
            </Shake>
            <Txt kind="label" style={styles.gap}>Ya da buradan seç</Txt>
            <View style={{ gap: 8 }}>
              {IDEAS.map((i) => (
                <Press key={i.name} accessibilityRole="button" onPress={() => (setMissing(0), set(i))} style={[styles.idea, d.name === i.name && { borderColor: color.ink, backgroundColor: color.sand }]} hoverStyle={{ borderColor: color.template }}>
                  <Txt style={{ fontFamily: font.semibold }}>{i.name}</Txt>
                  <Txt kind="note">{i.goal === 7 ? 'Her gün' : 'Haftada 4 gün'}</Txt>
                </Press>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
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
            <Txt kind="label" style={styles.gap}>Hangi gün başlasın?</Txt>
            <Chips<Begin>
              value={chosen}
              onChange={(b) => (b === 'pick' && begin !== 'pick' && setDay(start), setBegin(b))}
              options={[{ value: 'today', label: 'Bugün' }, { value: 'monday', label: `${formatDay(monday)} Pazartesi` }, { value: 'pick', label: 'Başka bir gün seç' }]}
            />
            <Collapse open={chosen === 'pick'}><Calendar value={start} min={limits.min} max={limits.max} today={today} onChange={setDay} /></Collapse>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14 }}>
              <MiniShape count={rings} />
              <View style={{ flex: 1 }}>
                <Swap value={`${rings} halka`}>{(t) => <Txt kind="title">{t}</Txt>}</Swap>
                <Swap value={span}>{(t) => <Txt style={{ marginTop: 4 }}>{t}</Txt>}</Swap>
              </View>
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <Chips<Goal> value={d.goal} onChange={(goal) => set({ goal })} options={[{ value: 4, label: 'Haftada 4 gün' }, { value: 7, label: 'Her gün' }]} />
            <Txt kind="note" style={{ marginTop: 8 }}>{d.goal === 7 ? 'Halka yedi günün tamamında kapanır. Bırakmak istediğin şeyler için uygun.' : 'Hangi dört gün olduğu fark etmez.'}</Txt>
            <Txt kind="label" style={styles.gap}>Neyin ardından?</Txt>
            <Chips value={d.cue} onChange={(cue) => set({ cue, time: timeFor(cue) ?? d.time })} options={CUES} />
            <Txt kind="note" style={{ marginTop: 8 }}>Zaten yaptığın bir şeye bağlarsan unutmazsın.</Txt>
            <View style={{ marginTop: 14 }}>
              <TimeField value={d.time} onChange={(time) => set({ time })} />
            </View>
          </>
        )}
        {step === 4 && (
          <>
            <Txt style={{ marginBottom: 18 }}>İstersen boş bırak, sonra da yazabilirsin.</Txt>
            <Field label="En azı ne olsun?" value={d.tiny} onChangeText={(tiny) => set({ tiny })} maxLength={24} placeholder="1 sayfa" />
            <Txt kind="note" style={{ marginTop: 6 }}>Zor günde bu kadarı da günden sayılır.</Txt>
            <Field label="Bunu neden yapıyorsun?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Telefonsuz bir yarım saatim olsun" style={{ marginTop: 20 }} />
            <Txt kind="note" style={{ marginTop: 6 }}>Ara verirsen bu cümleyi sana gösteririm.</Txt>
            {!weeks && <Field label="Yılının adı ne olsun?" value={d.title} onChangeText={(title) => set({ title })} maxLength={24} placeholder="Okuma yılı" style={{ marginTop: 20 }} />}
          </>
        )}
      </Enter>
    </Screen>
  );
}
const styles = StyleSheet.create({
  top: { backgroundColor: color.sand, flexDirection: 'row', paddingHorizontal: 24, paddingRight: 14, paddingBottom: 14 },
  gap: { marginTop: 24, marginBottom: 10 },
  input: { minHeight: 52, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.semibold, fontSize: 24, color: color.ink, paddingVertical: 8 },
  idea: { minHeight: 54, borderWidth: 2, borderColor: color.line, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 14, paddingHorizontal: 4, minHeight: 52 },
});
