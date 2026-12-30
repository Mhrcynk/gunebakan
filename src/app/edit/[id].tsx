import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Calendar } from '@/components/Calendar';
import { Collapse, Press, Swap } from '@/components/motion';
import { GoalPicker } from '@/components/GoalPicker';
import { Screen } from '@/components/Screen';
import { ReminderNote } from '@/components/ReminderNote';
import { TimeField } from '@/components/TimeField';
import { Button, Card, Chips, Field, IconButton, Txt } from '@/components/ui';
import { Day, formatDayLong, mondayOf, toDay, toISO } from '@/lib/calendar';
import { endOf, Goal, startLimits, yearAt } from '@/lib/chains';
import { withNames } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch, together } = useStore();
  const chain = useChain(id);
  const [start, setStart] = useState<Day>(chain ? toDay(chain.start) : today);
  const [open, setOpen] = useState(false);
  /** Bitirme ve silme önce sorulur */
  const [asking, setAsking] = useState<'finish' | 'remove' | null>(null);
  const year = String(chain ? yearAt({ start: toISO(start), weeks: chain.weeks }, today) : '');
  const [d, setD] = useState({ name: chain?.name ?? '', quit: !!chain?.quit, time: chain?.time ?? '20:00', why: chain?.why ?? '' });
  const [goal, setGoal] = useState<Goal>(chain?.goal ?? 4);
  const [title, setTitle] = useState(chain?.titles[year] ?? '');
  if (!chain) return null;
  const mate = withNames(chain.ortak);
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  // İşaretli bir gün zincirin dışında kalmasın
  const marked = Object.keys(chain.days).sort()[0];
  const limits = startLimits(today, chain.weeks);
  const min = Math.min(limits.min, toDay(chain.start));
  const max = marked ? Math.max(toDay(marked), toDay(chain.start)) : limits.max;
  const save = () => {
    dispatch({ type: 'update', id: chain.id, patch: { ...d, name: d.name.trim() || chain.name, why: d.why.trim(), start: toISO(start), titles: { ...chain.titles, [year]: title.trim() } } });
    if (goal !== chain.goal) dispatch({ type: 'goal', id: chain.id, goal, today });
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
      footer={<Button title="Kaydet" onPress={save} />}
    >
      <IconButton icon="close" label="Vazgeç" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 18 }}>Zinciri düzenle</Txt>
      <Chips<string> value={d.quit ? 'quit' : 'do'} onChange={(v) => set({ quit: v === 'quit' })} options={[{ value: 'do', label: 'Yapıyorum' }, { value: 'quit', label: 'Bırakıyorum' }]} />
      <Field label={d.quit ? 'Neyi bırakıyorsun?' : 'Ne yapıyorsun?'} value={d.name} onChangeText={(name) => set({ name })} maxLength={40} style={{ marginTop: 20 }} />
      <Txt kind="label" style={{ marginTop: 22, marginBottom: 6 }}>{d.quit ? 'Haftada kaç gün uzak duracaksın?' : 'Haftada kaç gün?'}</Txt>
      <GoalPicker value={goal} onChange={setGoal} />
      {goal !== chain.goal && <Txt kind="note" style={{ marginTop: 6 }}>Bu haftadan geçerli olur, eski halkaların değişmez.</Txt>}
      <Press accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ marginTop: 14, minHeight: 52, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Txt kind="label">Başlangıç</Txt>
          <Swap value={formatDayLong(start)}>{(t) => <Txt kind="note">{t}</Txt>}</Swap>
        </View>
        <View style={{ marginLeft: 12, minHeight: 36, borderRadius: 18, borderWidth: 2, borderColor: color.ink, paddingHorizontal: 14, justifyContent: 'center' }}>
          <Txt style={{ fontFamily: font.heavy, fontSize: 13.5 }}>{open ? 'Kapat' : 'Değiştir'}</Txt>
        </View>
      </Press>
      <Collapse open={open}>
        <Calendar value={start} min={min} max={max} today={today} onChange={setStart} />
        {!!marked && <Txt kind="note" style={{ marginTop: 8, color: color.mute }}>İlk işaretli günün {formatDayLong(toDay(marked))}. Zincir en geç o gün başlayabilir.</Txt>}
      </Collapse>
      {!chain.archived && (
        <View style={{ marginTop: 12 }}>
          <TimeField value={d.time} onChange={(time) => set({ time })} />
          <ReminderNote />
        </View>
      )}
      <Field label="Neden?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Kendi cümlenle yaz" style={{ marginTop: 16 }} />
      {!chain.weeks && <Field label={`${year} yılının adı`} value={title} onChangeText={setTitle} maxLength={24} placeholder="Bu yıla bir ad ver" style={{ marginTop: 18 }} />}
      <View style={{ marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderColor: color.line }}>
        <Collapse open={!asking}>
          <Txt kind="strong" style={{ marginBottom: 12 }}>{chain.archived ? 'Bu zincir bitti' : 'Bu zincirle işin bitti mi?'}</Txt>
          {chain.archived ? <Button title="Zinciri sürdür" icon="undo" look="outline" onPress={resume} /> : <Button title="Zinciri bitir" icon="flag" look="outline" onPress={() => setAsking('finish')} />}
          <Button title="Zinciri sil" icon="trash" look="danger" onPress={() => setAsking('remove')} style={{ marginTop: 10 }} />
        </Collapse>
        <Collapse open={asking === 'finish'}>
          <Card>
            <Txt kind="strong">{chain.name} bitsin mi?</Txt>
            <Txt style={{ marginTop: 2 }}>Bugün ekranından kalkar, günlerin silinmez. Ben’de, Biten zincirler’den yeniden sürdürebilirsin.{mate ? ` ${mate} ile birlikte yapmanız biter, o geri gelmez.` : ''}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small title="Evet, bitir" icon="flag" onPress={finish} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(null)} />
            </View>
          </Card>
        </Collapse>
        <Collapse open={asking === 'remove'}>
          <Card style={{ backgroundColor: color.blush }}>
            <Txt kind="strong">{chain.name} silinsin mi?</Txt>
            <Txt style={{ marginTop: 2 }}>Bütün günleri ve notları silinir, geri alınamaz.{mate ? ` ${mate} ile birlikte yapmanız da biter.` : ''}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small title="Evet, sil" icon="trash" look="danger" onPress={remove} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(null)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}

export default withChain(Edit);
