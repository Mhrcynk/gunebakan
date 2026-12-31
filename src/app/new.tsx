import { router } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Box } from '@/components/Box';
import { Calendar } from '@/components/Calendar';
import { Fold } from '@/components/Fold';
import { GoalPicker } from '@/components/GoalPicker';
import { LeaveRow } from '@/components/LeaveRow';
import { Collapse, Shake, Swap } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { ReminderNote } from '@/components/ReminderNote';
import { TimeField } from '@/components/TimeField';
import { Back, Title } from '@/components/Head';
import { Row } from '@/components/Row';
import { Button, Chips, Field, IconButton, Txt } from '@/components/ui';
import { DAY, Day, formatDay, formatDayLong, mondayOf, toISO, WEEK } from '@/lib/calendar';
import { ALWAYS, backOn } from '@/lib/workdays';
import { BLANK, daysIn, type Goal, durationName, MAX_WEEKS, startFor, startLimits, weeksIn, yearAt } from '@/lib/chains';
import { askPermission } from '@/lib/notifications';
import { Draft } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { color, font } from '@/theme';

type Begin = 'today' | 'monday' | 'pick';
type Length = 1 | 4 | 0 | -1; // -1: süreyi seç, 0: bütün yıl

/** Tek sayfa: ne, haftada kaç gün, başlat. Süre, başlangıç, saat ve neden hazır gelir; altındaki kutuda yazar, dokununca değişir. */
export default function NewChain() {
  const { state, today, dispatch } = useStore();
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
  const top = useRef<ComponentRef<typeof ScrollView>>(null);
  // Zincir eklenince sayfa kapanırken başlık değişmesin
  const [first] = useState(!state.chains.length);
  const quit = !!d.quit;
  const work = !!d.work;
  /** Dokunulmadıysa türe ve düzene göre gelen gün sayısı */
  const usual = (q: boolean, w: boolean): Goal => (w ? 5 : q ? 7 : 4);
  const turn = (to: boolean) => set({ quit: to, ...(own.goal ? null : { goal: usual(to, work) }), ...(own.time ? null : { time: to ? '21:30' : '20:00' }) });
  const turnWork = () => set({ work: !work, goal: !own.goal ? usual(quit, !work) : work ? d.goal : (Math.min(5, d.goal) as Goal) });
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));

  const weeks = length === 0 ? null : length === -1 ? custom : length;
  const monday = mondayOf(today) + WEEK;
  const limits = startLimits(today, weeks);
  /** İş günü zinciri tatilde ya da hafta sonunda kurulursa ilk iş günü başlar */
  const plan = { ...BLANK, ...(work ? { is: { [ALWAYS]: 1 as const }, izin: state.izin } : null) };
  const soon = backOn(plan, today);
  const asked: Begin = begin ?? (startFor(today, weeks) === today ? 'today' : 'monday');
  const chosen: Begin = asked === 'monday' && soon === monday ? 'today' : asked;
  const start = chosen === 'today' ? soon : chosen === 'monday' ? monday : Math.min(limits.max, Math.max(limits.min, day));
  const end = weeks ? mondayOf(start) + weeks * WEEK - DAY : null;
  const year = yearAt({ start: toISO(start), weeks }, start);
  const rings = weeks ?? weeksIn({ ...BLANK, start: toISO(start), weeks }, year).filter((w) => w >= mondayOf(start)).length;
  const span = `${formatDayLong(start)} başlar, ${end ? `${formatDayLong(end)} biter` : `${year} boyunca sürer`}. Toplam ${rings} halka.${start < today ? ' Geçen günleri zincirin içinden işaretleyebilirsin.' : ''}`;
  // Hafta ortasında başlayınca ilk halka kısa olur, sayı şaşırtmasın
  const left = daysIn({ ...plan, start: toISO(start), weeks }, mondayOf(start));
  const short = left < d.goal ? left ? `İlk haftada ${left} ${work ? 'iş günü' : 'gün'} var, ilk halkan ${left} günde kapanır.` : `Seçtiğin hafta iş günü yok, ilk halkan ${formatDay(mondayOf(start) + WEEK)} haftasında.` : '';
  const summary = `${start === today ? 'Bugün' : formatDay(start)} başlar, ${weeks ? `${durationName(weeks)} sürer` : 'bütün yıl sürer'}`;

  const begins = () => {
    if (!d.name.trim()) {
      setMissing(missing + 1);
      return top.current?.scrollTo({ y: 0, animated: true });
    }
    dispatch({ type: 'add', id: newId(), draft: { ...d, weeks, start }, today });
    router.dismissTo('/');
    if (remind) return router.push('/notifications');
    // İzin, ne işe yarayacağı belli olduktan sonra istenir
    askPermission().catch(() => {});
  };

  return (
    <Screen scroll={top} footer={<Button title="Zinciri başlat" onPress={begins} />}>
      <Back icon="close" label="Vazgeç" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Title style={{ marginBottom: 12 }}>{first ? 'İlk zincirin' : 'Yeni zincir'}</Title>
      <Chips<string> value={quit ? 'quit' : 'do'} onChange={(v) => (setMissing(0), turn(v === 'quit'))} options={[{ value: 'do', label: 'Yapacağım' }, { value: 'quit', label: 'Bırakacağım' }]} />
      <Shake times={missing}>
        <Txt kind="label" style={styles.gap}>{quit ? 'Neyi bırakıyorsun?' : 'Neyi yapacaksın?'}</Txt>
        <TextInput
          accessibilityLabel={quit ? 'Neyi bırakıyorsun?' : 'Neyi yapacaksın?'}
          value={d.name}
          onChangeText={(v) => (setMissing(0), set({ name: v }))}
          onSubmitEditing={() => Keyboard.dismiss()}
          placeholder={quit ? 'Sigara' : '10 sayfa kitap'}
          placeholderTextColor={color.hint}
          maxLength={40}
          returnKeyType="done"
          style={styles.input}
        />
        {(missing > 0 || !quit) && <Txt kind="note" style={{ marginTop: 6, color: missing ? color.danger : color.mute }}>{missing ? (quit ? 'Önce neyi bıraktığını yaz.' : 'Önce ne yapacağını yaz.') : '“10 sayfa” gibi miktar yazarsan yıl boyunca toplanır.'}</Txt>}
      </Shake>
      <Txt kind="label" style={[styles.gap, { marginBottom: 6 }]}>{quit ? 'Haftada kaç gün direneceksin?' : 'Haftada kaç gün?'}</Txt>
      <GoalPicker work={work} value={d.goal} onChange={(goal) => (setOwn({ ...own, goal: true }), set({ goal }))} />
      <Box rows style={{ marginTop: 18 }}>
        <Row title="Yalnızca iş günleri" note="Hafta sonu, resmi tatil ve izin günlerin sayılmaz" on={work} onPress={turnWork} />
        <LeaveRow open={work} />
        <Fold title={summary} note={`Hatırlatma saati ${d.time}`}>
          <Txt kind="label" style={{ marginTop: 4, marginBottom: 10 }}>Ne kadar sürsün?</Txt>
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
            options={[{ value: 'today', label: soon === today ? 'Bugün' : formatDayLong(soon) }, ...(soon === monday ? [] : [{ value: 'monday' as const, label: `${formatDay(monday)} Pazartesi` }]), { value: 'pick', label: 'Başka bir gün seç' }]}
          />
          <Collapse open={chosen === 'pick'}><Calendar value={start} min={limits.min} max={limits.max} today={today} onChange={setDay} /></Collapse>
          <Swap value={span}>{(t) => <Txt kind="note" style={{ marginTop: 8 }}>{t}</Txt>}</Swap>
          <View style={{ marginTop: 18 }}>
            <TimeField value={d.time} onChange={(time) => (setOwn({ ...own, time: true }), set({ time }))} />
            <ReminderNote later={remind} onLater={setRemind} />
          </View>
          <Field label="Neden?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Kendi cümlenle yaz" style={{ marginTop: 22 }} />
          <Txt kind="note" style={{ marginTop: 6 }}>Boş bırakabilirsin. Yazarsan, ara verip döndüğünde karşına çıkar.</Txt>
        </Fold>
      </Box>
      {!!short && <Txt kind="note" accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>{short}</Txt>}
    </Screen>
  );
}
const styles = StyleSheet.create({
  gap: { marginTop: 24, marginBottom: 10 },
  input: { minHeight: 52, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.heavy, fontSize: 22.5, color: color.ink, paddingVertical: 8 },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.sand, borderRadius: 14, paddingHorizontal: 4, minHeight: 52 },
});
