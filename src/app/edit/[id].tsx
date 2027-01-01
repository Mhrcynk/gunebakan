import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Calendar } from '@/components/Calendar';
import { HalkaBack } from '@/components/Halka';
import { Collapse, Press, Swap } from '@/components/motion';
import { GoalPicker } from '@/components/GoalPicker';
import { Keeper } from '@/components/Keeper';
import { LeaveRow } from '@/components/LeaveRow';
import { Screen } from '@/components/Screen';
import { ReminderNote } from '@/components/ReminderNote';
import { TimeField } from '@/components/TimeField';
import { PageHead } from '@/components/Head';
import { Box } from '@/components/Box';
import { Row } from '@/components/Row';
import { Button, Card, Chips, Field, Txt } from '@/components/ui';
import { Day, formatDayLong, mondayOf, toDay, toISO } from '@/lib/calendar';
import { endOf, Goal, startLimits } from '@/lib/chains';
import { type SisterId, sisterOf } from '@/lib/sisters';
import { withNames } from '@/lib/together';
import { isWork } from '@/lib/workdays';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';
import { iki } from '../../../ortak/dil';

function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch, together, cloud } = useStore();
  const chain = useChain(id);
  const [start, setStart] = useState<Day>(chain ? toDay(chain.start) : today);
  const [open, setOpen] = useState(false);
  /** Bitirme ve silme önce sorulur */
  const [asking, setAsking] = useState<'finish' | 'remove' | null>(null);
  const [d, setD] = useState({ name: chain?.name ?? '', quit: !!chain?.quit, time: chain?.time ?? '20:00', why: chain?.why ?? '' });
  const [goal, setGoal] = useState<Goal>(chain?.goal ?? 4);
  const was = !!chain && isWork(chain, today);
  const [work, setWork] = useState(was);
  /** Günü işaretleyen yardımcı uygulama */
  const linked = chain && !chain.archived ? sisterOf(cloud.sisters, chain.id)?.sister.id ?? null : null;
  const [chosen, setKeeper] = useState<SisterId | null>();
  // Bağ ekrandan sonra gelebilir: dokunulmadıysa şimdiki bağ görünür
  const keeper = chosen === undefined ? linked : chosen;
  // Oturan zincir buradan yeniden her gün sorulur
  const [settled] = useState(!!chain?.oturdu);
  const [calm, setCalm] = useState(settled);
  if (!chain) return null;
  const mate = withNames(chain.ortak);
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  // İşaretli bir gün zincirin dışında kalmasın
  const marked = Object.keys(chain.days).sort()[0];
  const limits = startLimits(today, chain.weeks);
  const min = Math.min(limits.min, toDay(chain.start));
  const max = marked ? Math.max(toDay(marked), toDay(chain.start)) : limits.max;
  const save = () => {
    dispatch({ type: 'update', id: chain.id, patch: { ...d, name: d.name.trim() || chain.name, why: d.why.trim(), start: toISO(start) } });
    if (goal !== chain.goal) dispatch({ type: 'goal', id: chain.id, goal, today });
    if (work !== was) dispatch({ type: 'work', id: chain.id, on: work, today });
    if (calm !== settled) dispatch({ type: 'settle', id: chain.id, on: calm, today });
    if (keeper !== linked) {
      if (linked) cloud.linkSister(linked, '');
      if (keeper) cloud.linkSister(keeper, chain.id);
    }
    router.back();
  };
  const finish = () => {
    together.end(chain);
    dispatch({ type: 'archive', id: chain.id });
    router.dismissTo('/');
  };
  // Süresi dolmuş zincirde ne kadar uzayacağı da sorulur
  const resume = () => {
    if (endOf(chain) <= mondayOf(today)) return router.replace({ pathname: '/finish/[id]', params: { id: chain.id } });
    dispatch({ type: 'extend', id: chain.id, weeks: chain.weeks });
    router.dismissTo('/');
  };
  const remove = () => {
    together.end(chain);
    router.dismissTo('/');
    dispatch({ type: 'remove', id: chain.id });
  };
  return (
    <Screen
      footer={<Button title={iki('Kaydet', 'Save')} onPress={save} />}
    >
      <PageHead title={iki('Zinciri düzenle', 'Edit the chain')} icon="close" label={iki('Vazgeç', 'Cancel')} onBack={() => router.back()} />
      <Chips<string> value={d.quit ? 'quit' : 'do'} onChange={(v) => { set({ quit: v === 'quit' }); if ((v === 'quit') !== d.quit) setKeeper((v === 'quit') === !!chain.quit ? linked : null); }} options={[{ value: 'do', label: iki('Yapıyorum', 'I’m doing it') }, { value: 'quit', label: iki('Bırakıyorum', 'I’m quitting it') }]} />
      <Field label={d.quit ? iki('Neyi bırakıyorsun?', 'What are you quitting?') : iki('Ne yapıyorsun?', 'What are you doing?')} value={d.name} onChangeText={(name) => set({ name })} maxLength={40} style={{ marginTop: 20 }} />
      <Txt kind="label" style={{ marginTop: 22, marginBottom: 6 }}>{d.quit ? iki('Haftada kaç gün direneceksin?', 'How many days a week will you resist?') : iki('Haftada kaç gün?', 'How many days a week?')}</Txt>
      <GoalPicker work={work} value={goal} onChange={setGoal} />
      {!chain.archived && <Keeper name={d.name} quit={d.quit} value={keeper} onChange={setKeeper} own={chain.id} />}
      {!chain.archived && (
        <Box rows style={{ marginTop: 14 }}>
          {settled && <Row title={iki('Pazarları sorulsun', 'Ask on Sundays')} note={iki('Oturan zincir, her gün sorulmaz', 'A settled chain isn’t asked daily')} on={calm} onPress={() => setCalm(!calm)} />}
          <Row title={iki('Yalnızca iş günleri', 'Workdays only')} note={iki('Hafta sonu, tatil ve izin sayılmaz', 'Skips weekends and days off')} on={work} onPress={() => (setWork(!work), setGoal(work ? chain.goal : (Math.min(5, goal) as Goal)))} />
          <LeaveRow open={work} />
        </Box>
      )}
      {(goal !== chain.goal || work !== was) && <Txt kind="note" style={{ marginTop: 6 }}>{iki('Bu haftadan geçerli olur, eski halkaların değişmez.', 'It applies from this week, your old rings don’t change.')}</Txt>}
      <Press accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ marginTop: 14, minHeight: 52, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Txt kind="label">{iki('Başlangıç', 'Start')}</Txt>
          <Swap value={formatDayLong(start)}>{(t) => <Txt kind="note">{t}</Txt>}</Swap>
        </View>
        <View style={{ marginLeft: 12, minHeight: 38, paddingHorizontal: 15, justifyContent: 'center' }}>
          <HalkaBack stroke={2.2} />
          <Txt style={{ fontFamily: font.heavy, fontSize: 13.5 }}>{open ? iki('Kapat', 'Close') : iki('Değiştir', 'Change')}</Txt>
        </View>
      </Press>
      <Collapse open={open}>
        <Calendar value={start} min={min} max={max} today={today} onChange={setStart} />
        {!!marked && <Txt kind="note" style={{ marginTop: 8, color: color.mute }}>{iki(`İlk işaretli günün ${formatDayLong(toDay(marked))}. Zincir en geç o gün başlayabilir.`, `Your first marked day is ${formatDayLong(toDay(marked))}. The chain can’t start later than that.`)}</Txt>}
      </Collapse>
      {!chain.archived && (
        <View style={{ marginTop: 12 }}>
          <TimeField value={d.time} onChange={(time) => set({ time })} />
          <ReminderNote />
        </View>
      )}
      <Field label={iki('Neden?', 'Why?')} value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder={iki('Kendi cümlenle yaz', 'Write it in your own words')} style={{ marginTop: 16 }} />
      <View style={{ marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderColor: color.line }}>
        <Collapse open={!asking}>
          <Txt kind="strong" style={{ marginBottom: 12 }}>{chain.archived ? iki('Bu zincir bitti', 'This chain has ended') : iki('Bu zincirle işin bitti mi?', 'Are you done with this chain?')}</Txt>
          {chain.archived ? <Button title={iki('Zinciri sürdür', 'Continue the chain')} icon="undo" look="outline" onPress={resume} /> : <Button title={iki('Zinciri bitir', 'End the chain')} icon="bayrak" look="outline" onPress={() => setAsking('finish')} />}
          <Button title={iki('Zinciri sil', 'Delete the chain')} icon="cop" look="danger" onPress={() => setAsking('remove')} style={{ marginTop: 10 }} />
        </Collapse>
        <Collapse open={asking === 'finish'}>
          <Card>
            <Txt kind="strong">{iki(`${chain.name} bitsin mi?`, `End ${chain.name}?`)}</Txt>
            <Txt style={{ marginTop: 2 }}>{iki(`Bugün ekranından kalkar, günlerin silinmez. Yıl’da, Biten zincirler’den yeniden sürdürebilirsin.${mate ? ` ${mate} ile birlikte yapmanız biter, o geri gelmez.` : ''}`, `It leaves the Today screen, your days aren’t deleted. You can continue it from Year, under Ended chains.${mate ? ` Doing it together with ${mate} ends, and that doesn’t come back.` : ''}`)}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small title={iki('Evet, bitir', 'Yes, end it')} icon="bayrak" onPress={finish} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setAsking(null)} />
            </View>
          </Card>
        </Collapse>
        <Collapse open={asking === 'remove'}>
          <Card style={{ backgroundColor: color.blush }}>
            <Txt kind="strong">{iki(`${chain.name} silinsin mi?`, `Delete ${chain.name}?`)}</Txt>
            <Txt style={{ marginTop: 2 }}>{iki(`Bütün günleri ve notları silinir, geri alınamaz.${mate ? ` ${mate} ile birlikte yapmanız da biter.` : ''}`, `All its days and notes are deleted, and it can’t be undone.${mate ? ` Doing it together with ${mate} ends too.` : ''}`)}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small title={iki('Evet, sil', 'Yes, delete')} icon="cop" look="danger" onPress={remove} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setAsking(null)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}

export default withChain(Edit);
