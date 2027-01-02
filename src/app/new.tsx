import { router } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Box } from '@/components/Box';
import { Calendar } from '@/components/Calendar';
import { Fold } from '@/components/Fold';
import { GoalPicker } from '@/components/GoalPicker';
import { Keeper } from '@/components/Keeper';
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
import type { SisterId } from '@/lib/sisters';
import { askPermission } from '@/lib/notifications';
import { Draft } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki, kucult } from '../../ortak/dil';

type Begin = 'today' | 'monday' | 'pick';
type Length = 1 | 4 | 0 | -1; // -1: süreyi seç, 0: bütün yıl

/** Tek sayfa: ne, haftada kaç gün, başlat. Süre, başlangıç, saat ve neden hazır gelir; altındaki kutuda yazar, dokununca değişir. */
export default function NewChain() {
  const { state, today, dispatch, cloud } = useStore();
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
  /** Günü işaretleyecek yardımcı uygulama */
  const [keeper, setKeeper] = useState<SisterId | null>(null);
  const top = useRef<ComponentRef<typeof ScrollView>>(null);
  // Zincir eklenince sayfa kapanırken başlık değişmesin
  const [first] = useState(!state.chains.length);
  const quit = !!d.quit;
  const work = !!d.work;
  /** Dokunulmadıysa türe ve düzene göre gelen gün sayısı */
  const usual = (q: boolean, w: boolean): Goal => (w ? 5 : q ? 7 : 4);
  const turn = (to: boolean) => (setKeeper(null), set({ quit: to, ...(own.goal ? null : { goal: usual(to, work) }), ...(own.time ? null : { time: to ? '21:30' : '20:00' }) }));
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
  const span = iki(`${formatDayLong(start)} başlar, ${end ? `${formatDayLong(end)} biter` : `${year} boyunca sürer`}. Toplam ${rings} halka.${start < today ? ' Geçen günleri zincirin içinden işaretleyebilirsin.' : ''}`, `Starts ${formatDayLong(start)}, ${end ? `ends ${formatDayLong(end)}` : `runs through ${year}`}. ${cogul(rings, 'ring')} in total.${start < today ? ' You can mark the past days from inside the chain.' : ''}`);
  // Hafta ortasında başlayınca ilk halka kısa olur, sayı şaşırtmasın
  const left = daysIn({ ...plan, start: toISO(start), weeks }, mondayOf(start));
  const short = left < d.goal ? left ? iki(`İlk haftada ${left} ${work ? 'iş günü' : 'gün'} var, ilk halkan ${left} günde kapanır.`, `The first week has ${cogul(left, work ? 'workday' : 'day')}, so your first ring closes in ${cogul(left, 'day')}.`) : iki(`Seçtiğin hafta iş günü yok, ilk halkan ${formatDay(mondayOf(start) + WEEK)} haftasında.`, `The week you chose has no workdays, your first ring is the week of ${formatDay(mondayOf(start) + WEEK)}.`) : '';
  const summary = iki(`${start === today ? 'Bugün' : formatDay(start)} başlar, ${weeks ? `${durationName(weeks)} sürer` : 'bütün yıl sürer'}`, `Starts ${start === today ? 'today' : formatDay(start)}, ${weeks ? `runs for ${kucult(durationName(weeks))}` : 'runs the whole year'}`);

  const begins = () => {
    if (!d.name.trim()) {
      setMissing(missing + 1);
      return top.current?.scrollTo({ y: 0, animated: true });
    }
    const id = newId();
    dispatch({ type: 'add', id, draft: { ...d, weeks, start }, today });
    if (keeper) cloud.linkSister(keeper, id);
    router.dismissTo('/');
    if (remind) return router.push('/notifications');
    // İzin, ne işe yarayacağı belli olduktan sonra istenir
    askPermission().catch(() => {});
  };

  return (
    <Screen scroll={top} footer={<Button title={iki('Zinciri başlat', 'Start the chain')} onPress={begins} />}>
      <Back icon="close" label={iki('Vazgeç', 'Cancel')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Title style={{ marginBottom: 12 }}>{first ? iki('İlk zincirin', 'Your first chain') : iki('Yeni zincir', 'New chain')}</Title>
      <Chips<string> value={quit ? 'quit' : 'do'} onChange={(v) => (setMissing(0), turn(v === 'quit'))} options={[{ value: 'do', label: iki('Yapacağım', 'I’ll do it') }, { value: 'quit', label: iki('Bırakacağım', 'I’ll quit it') }]} />
      <Shake times={missing}>
        <Txt kind="label" style={styles.gap}>{quit ? iki('Neyi bırakıyorsun?', 'What are you quitting?') : iki('Neyi yapacaksın?', 'What will you do?')}</Txt>
        <TextInput
          accessibilityLabel={quit ? iki('Neyi bırakıyorsun?', 'What are you quitting?') : iki('Neyi yapacaksın?', 'What will you do?')}
          value={d.name}
          onChangeText={(v) => (setMissing(0), set({ name: v }))}
          onSubmitEditing={() => Keyboard.dismiss()}
          placeholder={quit ? iki('Sigara', 'Smoking') : iki('10 sayfa kitap', 'Read 10 pages')}
          placeholderTextColor={color.hint}
          maxLength={40}
          returnKeyType="done"
          style={styles.input}
        />
        {(missing > 0 || !quit) && <Txt kind="note" style={{ marginTop: 6, color: missing ? color.danger : color.mute }}>{missing ? (quit ? iki('Önce neyi bıraktığını yaz.', 'First write what you’re quitting.') : iki('Önce ne yapacağını yaz.', 'First write what you’ll do.')) : iki('“10 sayfa” gibi miktar yazarsan yıl boyunca toplanır.', 'If you write an amount like “10 pages”, it adds up over the year.')}</Txt>}
      </Shake>
      <Txt kind="label" style={[styles.gap, { marginBottom: 6 }]}>{quit ? iki('Haftada kaç gün direneceksin?', 'How many days a week will you resist?') : iki('Haftada kaç gün?', 'How many days a week?')}</Txt>
      <GoalPicker work={work} value={d.goal} onChange={(goal) => (setOwn({ ...own, goal: true }), set({ goal }))} />
      <Keeper quit={quit} value={keeper} onChange={setKeeper} />
      <Box rows style={{ marginTop: 18 }}>
        <Row title={iki('Yalnızca iş günleri', 'Workdays only')} note={iki('Hafta sonu, tatil ve izin sayılmaz', 'Skips weekends and days off')} on={work} onPress={turnWork} />
        <LeaveRow open={work} />
        <Fold title={summary} note={iki(`Hatırlatma saati ${d.time}`, `Reminder time ${d.time}`)}>
          <Txt kind="label" style={{ marginTop: 4, marginBottom: 10 }}>{iki('Ne kadar sürsün?', 'How long should it run?')}</Txt>
          <Chips<Length>
            value={length}
            onChange={setLength}
            options={[{ value: 1, label: iki('1 hafta', '1 week') }, { value: 4, label: iki('1 ay', '1 month') }, { value: -1, label: iki('Süreyi seç', 'Choose how long') }, { value: 0, label: iki('Bütün yıl', 'The whole year') }]}
          />
          <Collapse open={length === -1}>
            <View style={styles.stepper}>
              <IconButton ring icon="minus" label={iki('Bir hafta azalt', 'One week less')} onPress={() => setCustom(Math.max(2, custom - 1))} />
              <Txt kind="strong" accessibilityLiveRegion="polite">{iki(`${custom} hafta`, cogul(custom, 'week'))}</Txt>
              <IconButton ring icon="plus" label={iki('Bir hafta artır', 'One week more')} onPress={() => setCustom(Math.min(MAX_WEEKS, custom + 1))} />
            </View>
          </Collapse>
          <Txt kind="label" style={[styles.gap, { marginBottom: 10 }]}>{iki('Ne zaman başlasın?', 'When should it start?')}</Txt>
          <Chips<Begin>
            value={chosen}
            onChange={(b) => (b === 'pick' && begin !== 'pick' && setDay(start), setBegin(b))}
            options={[{ value: 'today', label: soon === today ? iki('Bugün', 'Today') : formatDayLong(soon) }, ...(soon === monday ? [] : [{ value: 'monday' as const, label: iki(`${formatDay(monday)} Pazartesi`, `Monday, ${formatDay(monday)}`) }]), { value: 'pick', label: iki('Başka bir gün seç', 'Pick another day') }]}
          />
          <Collapse open={chosen === 'pick'}><Calendar value={start} min={limits.min} max={limits.max} today={today} onChange={setDay} /></Collapse>
          <Swap value={span}>{(t) => <Txt kind="note" style={{ marginTop: 8 }}>{t}</Txt>}</Swap>
          <View style={{ marginTop: 18 }}>
            <TimeField value={d.time} onChange={(time) => (setOwn({ ...own, time: true }), set({ time }))} />
            <ReminderNote later={remind} onLater={setRemind} />
          </View>
          <Field label={iki('Neden?', 'Why?')} value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder={iki('Kendi cümlenle yaz', 'Write it in your own words')} style={{ marginTop: 22 }} />
          <Txt kind="note" style={{ marginTop: 6 }}>{iki('Boş bırakabilirsin. Yazarsan, ara verip döndüğünde karşına çıkar.', 'You can leave it empty. If you write it, you’ll see it when you come back after a break.')}</Txt>
        </Fold>
      </Box>
      {!!short && <Txt kind="note" accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>{short}</Txt>}
    </Screen>
  );
}
const styles = StyleSheet.create({
  gap: { marginTop: 26, marginBottom: 2 },
  input: { minHeight: 56, borderBottomWidth: 2, borderColor: color.own, borderRadius: 0, backgroundColor: 'transparent', fontFamily: font.heavy, fontSize: 25, color: color.ink, paddingVertical: 8, paddingHorizontal: 0 },
  stepper: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.kutu, borderRadius: 28, paddingHorizontal: 6, minHeight: 56 },
});
