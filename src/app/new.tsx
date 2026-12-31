import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';

import { Calendar } from '@/components/Calendar';
import { GoalPicker } from '@/components/GoalPicker';
import { Collapse, Enter, Shake, Swap } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { ReminderNote } from '@/components/ReminderNote';
import { TimeField } from '@/components/TimeField';
import { Back, Title } from '@/components/Head';
import { Button, Chips, Field, IconButton, Txt } from '@/components/ui';
import { DAY, Day, formatDay, formatDayLong, mondayOf, toISO, WEEK } from '@/lib/calendar';
import { BLANK, daysIn, MAX_WEEKS, startFor, startLimits, weeksIn, yearAt } from '@/lib/chains';
import { askPermission } from '@/lib/notifications';
import { Draft } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { color, font } from '@/theme';

type Begin = 'today' | 'monday' | 'pick';
type Length = 1 | 4 | 0 | -1; // -1: süreyi seç, 0: bütün yıl

/** İki ekran: ne ve neden, sonra kaç gün ve ne zaman. Yapmak ve bırakmak ayrı sorulur. */
export default function NewChain() {
  const { today, dispatch } = useStore();
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(0);
  const [length, setLength] = useState<Length>(0);
  const [custom, setCustom] = useState(6);
  // Dokunulmadıysa süreye göre seçilen gün
  const [begin, setBegin] = useState<Begin | null>(null);
  const [day, setDay] = useState<Day>(today);
  const [missing, setMissing] = useState(0);
  const [d, setD] = useState<Omit<Draft, 'weeks'>>({ name: '', quit: false, time: '20:00', why: '', title: '', goal: 4 });
  // Dokunulmadıysa türe göre gelir: bırakmada her gün ve günün sonu
  const [own, setOwn] = useState({ goal: false, time: false });
  /** Zincir başlayınca bildirimler sayfası açılsın */
  const [remind, setRemind] = useState(false);
  const quit = !!d.quit;
  const turn = (to: boolean) => set({ quit: to, ...(own.goal ? null : { goal: to ? 7 : 4 }), ...(own.time ? null : { time: to ? '21:30' : '20:00' }) });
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
  const year = yearAt({ start: toISO(start), weeks }, start);
  const rings = weeks ?? weeksIn({ ...BLANK, start: toISO(start), weeks }, year).filter((w) => w >= mondayOf(start)).length;
  // Hafta ortasında başlayınca ilk halka kısa olur, sayı şaşırtmasın
  const left = daysIn({ ...BLANK, start: toISO(start), weeks }, mondayOf(start));
  const short = left < d.goal ? ` İlk haftada ${left} gün var, ilk halkan ${left} günde kapanır.` : '';
  const span = `${formatDayLong(start)} başlar, ${end ? `${formatDayLong(end)} biter` : `${year} boyunca sürer`}. Toplam ${rings} halka.${short}${start < today ? ' Geçen günleri zincirin içinden işaretleyebilirsin.' : ''}`;
  const name = d.name.trim();

  const next = () => {
    if (step === 1 && !name) return setMissing(missing + 1);
    if (step === 1) return go(2);
    dispatch({ type: 'add', id: newId(), draft: { ...d, weeks, start }, today });
    router.dismissTo('/');
    if (remind) return router.push('/notifications');
    // İzin, ne işe yarayacağı belli olduktan sonra istenir
    askPermission().catch(() => {});
  };

  return (
    <Screen footer={<Button title={step === 2 ? 'Zinciri başlat' : 'Devam'} onPress={next} />}>
      <Back icon={step === 1 ? 'close' : 'back'} label={step === 1 ? 'Vazgeç' : 'Önceki ekrana dön'} onPress={() => (step === 1 ? router.back() : go(1))} />
      <Enter key={step} x={dir * 20}>
        <Title lines={2} style={{ marginBottom: 12 }}>{step === 1 ? 'Yeni zincir' : name}</Title>
        {step === 1 ? (
          <>
            <Chips<string> value={quit ? 'quit' : 'do'} onChange={(v) => (setMissing(0), turn(v === 'quit'))} options={[{ value: 'do', label: 'Yapacağım' }, { value: 'quit', label: 'Bırakacağım' }]} />
            <Shake times={missing}>
              <Txt kind="label" style={styles.gap}>{quit ? 'Neyi bırakıyorsun?' : 'Neyi yapacaksın?'}</Txt>
              <TextInput
                accessibilityLabel={quit ? 'Neyi bırakıyorsun?' : 'Neyi yapacaksın?'}
                value={d.name}
                onChangeText={(v) => (setMissing(0), set({ name: v }))}
                onSubmitEditing={next}
                placeholder={quit ? 'Sigara' : '10 sayfa kitap'}
                placeholderTextColor={color.hint}
                maxLength={40}
                returnKeyType="done"
                style={styles.input}
              />
              {(missing > 0 || !quit) && <Txt kind="note" style={{ marginTop: 6, color: missing ? color.danger : color.mute }}>{missing ? (quit ? 'Önce neyi bıraktığını yaz.' : 'Önce ne yapacağını yaz.') : '“10 sayfa” gibi miktar yazarsan yıl boyunca toplanır.'}</Txt>}
            </Shake>
            <Field label="Neden?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Kendi cümlenle yaz" style={{ marginTop: 26 }} />
            <Txt kind="note" style={{ marginTop: 6 }}>Boş bırakabilirsin. Yazarsan, ara verip döndüğünde karşına çıkar.</Txt>
          </>
        ) : (
          <>
            <Txt kind="label" style={{ marginBottom: 6 }}>{quit ? 'Haftada kaç gün direneceksin?' : 'Haftada kaç gün?'}</Txt>
            <GoalPicker value={d.goal} onChange={(goal) => (setOwn({ ...own, goal: true }), set({ goal }))} />
            <Txt kind="label" style={styles.gap}>Ne kadar sürsün?</Txt>
            <Chips<Length>
              value={length}
              onChange={setLength}
              options={[{ value: 1, label: '1 hafta' }, { value: 4, label: '1 ay' }, { value: -1, label: 'Süreyi seç' }, { value: 0, label: 'Bütün yıl' }]}
            />
            <Collapse open={length === -1}>
              <View style={styles.stepper}>
                <IconButton ring="empty" icon="minus" label="Bir hafta azalt" onPress={() => setCustom(Math.max(2, custom - 1))} />
                <Txt kind="label" accessibilityLiveRegion="polite">{custom} hafta</Txt>
                <IconButton ring="empty" icon="plus" label="Bir hafta artır" onPress={() => setCustom(Math.min(MAX_WEEKS, custom + 1))} />
              </View>
            </Collapse>
            <Txt kind="label" style={styles.gap}>Ne zaman başlasın?</Txt>
            <Chips<Begin>
              value={chosen}
              onChange={(b) => (b === 'pick' && begin !== 'pick' && setDay(start), setBegin(b))}
              options={[{ value: 'today', label: 'Bugün' }, { value: 'monday', label: `${formatDay(monday)} Pazartesi` }, { value: 'pick', label: 'Başka bir gün seç' }]}
            />
            <Collapse open={chosen === 'pick'}><Calendar value={start} min={limits.min} max={limits.max} today={today} onChange={setDay} /></Collapse>
            <Swap value={span}>{(t) => <Txt kind="note" style={{ marginTop: 8 }}>{t}</Txt>}</Swap>
            <View style={{ marginTop: 18 }}>
              <TimeField value={d.time} onChange={(time) => (setOwn({ ...own, time: true }), set({ time }))} />
              <ReminderNote later={remind} onLater={setRemind} />
            </View>
          </>
        )}
      </Enter>
    </Screen>
  );
}
const styles = StyleSheet.create({
  gap: { marginTop: 24, marginBottom: 10 },
  input: { minHeight: 52, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.heavy, fontSize: 22.5, color: color.ink, paddingVertical: 8 },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 14, paddingHorizontal: 4, minHeight: 52 },
});
