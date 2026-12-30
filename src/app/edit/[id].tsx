import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Calendar } from '@/components/Calendar';
import { Collapse, Press, Swap } from '@/components/motion';
import { GoalPicker } from '@/components/GoalPicker';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { ReminderNote } from '@/components/ReminderNote';
import { TimeField } from '@/components/TimeField';
import { Button, Card, Chips, Field, IconButton, Txt } from '@/components/ui';
import { aimLine, aimState, doneList } from '@/lib/aim';
import { Day, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Goal, startLimits, yearAt } from '@/lib/chains';
import { withNames } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Doğrudan bağlantıyla açılınca kayıt sonradan gelir: form ancak zincir elindeyken kurulur, yoksa boş hâli kaydedilirdi */
export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return useChain(id) ? <Edit key={id} id={id} /> : null;
}

function Edit({ id }: { id: string }) {
  const { today, dispatch, together, cloud } = useStore();
  const chain = useChain(id);
  const [start, setStart] = useState<Day>(chain ? toDay(chain.start) : today);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const year = String(chain ? yearAt({ start: toISO(start), weeks: chain.weeks }, today) : '');
  const [d, setD] = useState({ name: chain?.name ?? '', quit: !!chain?.quit, time: chain?.time ?? '20:00', why: chain?.why ?? '' });
  const [goal, setGoal] = useState<Goal>(chain?.goal ?? 4);
  const [title, setTitle] = useState(chain?.titles[year] ?? '');
  if (!chain) return null;
  const mate = withNames(chain.ortak);
  const tip = aimState(chain, together.groupOf(chain), today);
  const hasTip = !!tip || doneList(chain).length > 0;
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
      <Txt kind="label" style={{ marginTop: 22, marginBottom: 6 }}>Halka haftada kaç günde kapansın?</Txt>
      <GoalPicker value={goal} onChange={setGoal} />
      {goal !== chain.goal && <Txt kind="note" style={{ marginTop: 6 }}>Bu haftadan geçerli olur, eski halkaların değişmez.</Txt>}
      <Press accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ marginTop: 14, minHeight: 52, flexDirection: 'row', alignItems: 'center' }}>
        <Txt kind="label" style={{ flex: 1 }}>Başlangıç</Txt>
        <Swap value={formatDayLong(start)}>{(t) => <Txt style={{ fontFamily: font.heavy }}>{t}</Txt>}</Swap>
        <View style={{ marginLeft: 12, minHeight: 36, borderRadius: 18, borderWidth: 2, borderColor: color.ink, paddingHorizontal: 14, justifyContent: 'center' }}>
          <Txt style={{ fontFamily: font.heavy, fontSize: 13.5 }}>{open ? 'Kapat' : 'Değiştir'}</Txt>
        </View>
      </Press>
      <Collapse open={open}>
        <Calendar value={start} min={min} max={max} today={today} onChange={setStart} />
        {!!marked && <Txt kind="note" style={{ marginTop: 8, color: color.mute }}>İlk işaretli günün {formatDayLong(toDay(marked))}. Zincir en geç o gün başlayabilir.</Txt>}
      </Collapse>
      <View style={{ marginTop: 12 }}>
        <TimeField value={d.time} onChange={(time) => set({ time })} />
        {!chain.archived && <ReminderNote />}
      </View>
      <Field label="Neden?" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline placeholder="Kendi cümlenle yaz" style={{ marginTop: 16 }} />
      {!chain.weeks && <Field label={`${year} yılının adı`} value={title} onChangeText={setTitle} maxLength={24} placeholder="Bu yıla bir ad ver" style={{ marginTop: 18 }} />}
      {!chain.archived && cloud.status !== 'none' && (
        <View style={{ marginTop: 14 }}>
          <Row title={chain.ortak?.kod ? 'Birlikte' : 'Arkadaşla yap'} note={mate || (chain.ortak?.kod ? 'Arkadaşın bekleniyor' : 'En çok dört kişi, herkes kendi halkasını kapatır')} onPress={() => router.push({ pathname: '/together/[id]', params: { id: chain.id } })} />
        </View>
      )}
      {/* Tek halkalık zincirin ucu kendisidir */}
      {(hasTip || (!chain.archived && chain.weeks !== 1)) && (
        <View style={{ marginTop: chain.archived || cloud.status === 'none' ? 14 : 0 }}>
          <Row title="Zincirin ucunda" note={tip ? `${tip.aim.ad}, ${aimLine(tip)}` : 'Halkalar kapanınca yapacağın bir şey yaz'} onPress={() => router.push({ pathname: hasTip ? '/aim/[id]' : '/aim-write/[id]', params: { id: chain.id } })} />
        </View>
      )}
      <View style={{ marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderColor: color.line }}>
        <Txt kind="strong" style={{ marginBottom: 12 }}>Bu zincirle işin bitti mi?</Txt>
        {!chain.archived && (
          <>
            <Button title="Zinciri bitir" icon="flag" look="outline" onPress={() => (together.end(chain), dispatch({ type: 'archive', id: chain.id }), router.dismissTo('/'))} />
            <Txt kind="note" style={{ marginTop: 6, marginBottom: 16 }}>Günlerin silinmez, Ayarlar'daki Biten zincirler'de durur.{mate ? ` ${mate} ile birlikte yapmanız da biter.` : ''}</Txt>
          </>
        )}
        <Collapse open={!asking}>
          <Button title="Zinciri sil" icon="trash" look="danger" onPress={() => setAsking(true)} />
        </Collapse>
        <Collapse open={asking}>
          <Card style={{ backgroundColor: '#FBEAE5' }}>
            <Txt kind="strong">{chain.name} silinsin mi?</Txt>
            <Txt style={{ marginTop: 2 }}>Bütün günleri ve notları silinir, geri alınamaz.{mate ? ` ${mate} ile birlikte yapmanız da biter.` : ''}</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small title="Evet, sil" icon="trash" look="danger" onPress={remove} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(false)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}
