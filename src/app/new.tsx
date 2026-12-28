import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Calendar } from '@/components/Calendar';
import { GoalPicker } from '@/components/GoalPicker';
import { MiniShape } from '@/components/MiniShape';
import { Collapse, Enter, Press, Shake, Swap } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Picks } from '@/components/Picks';
import { Screen } from '@/components/Screen';
import { TimeField } from '@/components/TimeField';
import { TipLine } from '@/components/TipLine';
import { Button, Card, Chips, Field, IconButton, Txt } from '@/components/ui';
import { FEATURED, goalText, ideasFor, tiniesFor, topicOf, TOPICS } from '@/lib/advice';
import { chainYear, DAY, Day, formatDay, formatDayLong, mondayOf, WEEK, weeksOfYear } from '@/lib/calendar';
import { MAX_WEEKS, startFor, startLimits } from '@/lib/chains';
import { CUES, timeFor } from '@/lib/cues';
import { askPermission } from '@/lib/notifications';
import { Draft } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { color, font } from '@/theme';

type Begin = 'today' | 'monday' | 'pick';
type Length = 1 | 4 | 0 | -1; // -1: süreyi seç, 0: bütün yıl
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
  // Kullanıcının kendi seçtiği alanlara konu önerisi yazılmaz
  const [own, setOwn] = useState({ goal: false, cue: false, tiny: false });
  const [field, setChosen] = useState<string | null>(null);
  const topic = topicOf(d.name) ?? TOPICS.find((t) => t.id === field) ?? null;
  const [all, setAll] = useState(false);
  const choose = (label: string) => setChosen(TOPICS.find((t) => t.label === label)!.id);
  const ideas = ideasFor(d.name, topic);
  const tinies = tiniesFor(d.name, topic);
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
    if (step === 1) {
      const idea = ideas.find((i) => i.name === name);
      const cue = topic?.cue ?? CUES[0].value;
      set({
        ...(own.goal ? null : { goal: idea?.goal ?? topic?.goal ?? 4 }),
        ...(own.cue ? null : { cue, time: timeFor(cue) ?? d.time }),
        ...(own.tiny ? null : { tiny: idea?.tiny ?? '' }),
      });
    }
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
                onChangeText={(v) => (setMissing(0), setChosen(null), set({ name: v }))}
                onSubmitEditing={next}
                placeholder="Fitness, kitap, İngilizce…"
                placeholderTextColor="#7D735F"
                maxLength={40}
                returnKeyType="done"
                style={styles.input}
              />
              <Txt kind="note" style={{ marginTop: 6, color: missing ? color.danger : color.mute }}>{missing ? 'Önce ne yapacağını yaz.' : 'Ne kadar yapacağını da yazarsan emeğin toplanır.'}</Txt>
            </Shake>
            {!name && (
              <>
                <Txt kind="label" style={styles.gap}>Şu sıralar öne çıkanlar</Txt>
                <Picks label="Öne çıkan konular" options={FEATURED.map((t) => t.label)} value={topic?.label ?? ''} onPick={choose} />
                <Collapse open={all}>
                  <Txt kind="label" style={{ paddingTop: 20, paddingBottom: 10 }}>Diğer konular</Txt>
                  <Picks label="Diğer konular" options={TOPICS.filter((t) => !FEATURED.includes(t)).map((t) => t.label)} value={topic?.label ?? ''} onPick={choose} />
                </Collapse>
                {!all && <Button small icon="next" iconAfter title="Diğer konular" look="text" onPress={() => setAll(true)} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 6 }} />}
              </>
            )}
            {ideas.length > 0 && (
              <Enter key={topic?.id ?? 'own'} y={8}>
                <Txt kind="label" style={styles.gap}>{topic ? `${topic.label} için örnekler` : 'Böyle yazarsan takibi kolay olur'}</Txt>
                <View style={{ gap: 8 }}>
                  {ideas.map((i) => (
                    <Press key={i.name} accessibilityRole="button" onPress={() => (setMissing(0), setChosen(topic?.id ?? null), set({ name: i.name }))} style={[styles.idea, d.name === i.name && { borderColor: color.ink, backgroundColor: color.sand }]} hoverStyle={{ borderColor: color.template }}>
                      <Txt style={{ fontFamily: font.semibold, flexShrink: 1 }}>{i.name}</Txt>
                      <Txt kind="note">{goalText(i.goal)}</Txt>
                    </Press>
                  ))}
                </View>
                {!!topic?.tips[0] && <Card style={{ marginTop: 16 }}><TipLine tip={topic.tips[0]} /></Card>}
              </Enter>
            )}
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
            <Txt kind="note" style={{ marginTop: 8 }}>Bir alışkanlık çoğunlukla iki ayda oturuyor. Kısa başlarsan sonunda uzatabilirsin.</Txt>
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
            <Txt kind="label" style={{ marginBottom: 6 }}>Halka haftada kaç günde kapansın?</Txt>
            <GoalPicker value={d.goal} onChange={(goal) => (setOwn({ ...own, goal: true }), set({ goal }))} />
            {!!topic && <Txt kind="note" style={{ marginTop: 6 }}>{topic.label} için öneri: {goalText(topic.goal).toLocaleLowerCase('tr')}. İstediğin zaman değiştirebilirsin.</Txt>}
            <Txt kind="label" style={styles.gap}>Neyin ardından?</Txt>
            <Chips value={d.cue} onChange={(cue) => (setOwn({ ...own, cue: true }), set({ cue, time: timeFor(cue) ?? d.time }))} options={CUES} />
            <Txt kind="note" style={{ marginTop: 8 }}>Zaten yaptığın bir şeye bağlarsan unutmazsın.</Txt>
            <View style={{ marginTop: 14 }}>
              <TimeField value={d.time} onChange={(time) => (setOwn({ ...own, cue: true }), set({ time }))} />
            </View>
          </>
        )}
        {step === 4 && (
          <>
            <Txt style={{ marginBottom: 18 }}>İstersen boş bırak, sonra da yazabilirsin.</Txt>
            {!topic?.quit && (
              <>
                <Field label="En azı ne olsun?" value={d.tiny} onChangeText={(tiny) => (setOwn({ ...own, tiny: true }), set({ tiny }))} maxLength={24} placeholder={tinies[0]} />
                <Txt kind="note" style={{ marginTop: 6, marginBottom: 10 }}>Zor günde bu kadarı da günden sayılır.</Txt>
                <Picks label="Küçük hali için örnekler" options={tinies} value={d.tiny} onPick={(tiny) => (setOwn({ ...own, tiny: true }), set({ tiny }))} />
              </>
            )}
            <Field label="Bunu neden yapıyorsun?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder={topic?.why ?? 'Kendi cümlenle yaz'} style={{ marginTop: topic?.quit ? 0 : 22 }} />
            <Txt kind="note" style={{ marginTop: 6 }}>Ara verirsen bu cümleyi sana gösteririm.</Txt>
            {!weeks && <Field label="Yılının adı ne olsun?" value={d.title} onChangeText={(title) => set({ title })} maxLength={24} placeholder={topic?.title ?? 'Bu yıla bir ad ver'} style={{ marginTop: 20 }} />}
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
  idea: { minHeight: 54, gap: 12, paddingVertical: 8, borderWidth: 2, borderColor: color.line, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 14, paddingHorizontal: 4, minHeight: 52 },
});
