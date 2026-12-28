import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Calendar } from '@/components/Calendar';
import { Collapse, Press, Swap } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { TimeField } from '@/components/TimeField';
import { Button, Chips, Field, IconButton, Txt } from '@/components/ui';
import { chainYear, Day, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { startLimits } from '@/lib/chains';
import { CUES, timeFor } from '@/lib/cues';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch } = useStore();
  const chain = useChain(id);
  const [start, setStart] = useState<Day>(chain ? toDay(chain.start) : today);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const year = String(chainYear(Math.max(today, start)));
  const [d, setD] = useState({ name: chain?.name ?? '', tiny: chain?.tiny ?? '', cue: chain?.cue ?? '', time: chain?.time ?? '08:40', why: chain?.why ?? '' });
  const [title, setTitle] = useState(chain?.titles[year] ?? '');
  if (!chain) return null;
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  // İşaretli bir gün zincirin dışında kalmasın
  const marked = Object.keys(chain.days).sort()[0];
  const limits = startLimits(today, chain.weeks);
  const min = Math.min(limits.min, toDay(chain.start));
  const max = marked ? Math.max(toDay(marked), toDay(chain.start)) : limits.max;
  const save = () => {
    dispatch({ type: 'update', id: chain.id, patch: { ...d, name: d.name.trim() || chain.name, tiny: d.tiny.trim(), why: d.why.trim(), start: toISO(start), titles: { ...chain.titles, [year]: title.trim() } } });
    router.back();
  };
  const remove = () => {
    router.dismissTo('/');
    dispatch({ type: 'remove', id: chain.id });
  };
  return (
    <Screen
      footer={
        <>
          <Button title="Kaydet" onPress={save} />
          {!chain.archived && (
            <Button title="Zinciri bitir" look="text" onPress={() => (dispatch({ type: 'archive', id: chain.id }), router.dismissTo('/'))} />
          )}
        </>
      }
    >
      <IconButton icon="close" label="Vazgeç" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 18 }}>Zinciri düzenle</Txt>
      <Field label="Ne yapıyorsun?" value={d.name} onChangeText={(name) => set({ name })} maxLength={40} />
      <Field label="Zor günde en azı" value={d.tiny} onChangeText={(tiny) => set({ tiny })} maxLength={24} placeholder="1 sayfa" style={{ marginTop: 18 }} />
      <Press accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ marginTop: 14, minHeight: 52, flexDirection: 'row', alignItems: 'center' }}>
        <Txt kind="label" style={{ flex: 1 }}>Başlangıç</Txt>
        <Swap value={formatDayLong(start)}>{(t) => <Txt style={{ fontFamily: font.semibold }}>{t}</Txt>}</Swap>
        <Txt style={{ fontFamily: font.bold, marginLeft: 14 }}>{open ? 'Kapat' : 'Değiştir'}</Txt>
      </Press>
      <Collapse open={open}>
        <Calendar value={start} min={min} max={max} today={today} onChange={setStart} />
        {!!marked && <Txt kind="note" style={{ marginTop: 8, color: color.mute }}>İlk işaretli günün {formatDayLong(toDay(marked))}. Zincir en geç o gün başlayabilir.</Txt>}
      </Collapse>
      <Txt kind="label" style={{ marginTop: 20, marginBottom: 10 }}>Neyin ardından?</Txt>
      <Chips value={d.cue} onChange={(cue) => set({ cue, time: timeFor(cue) ?? d.time })} options={CUES} />
      <View style={{ marginTop: 12 }}>
        <TimeField value={d.time} onChange={(time) => set({ time })} />
      </View>
      <Field label="Zorlandığında okuman için cümlen" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline style={{ marginTop: 16 }} />
      {!chain.weeks && <Field label={`${year} yılının adı`} value={title} onChangeText={setTitle} maxLength={24} placeholder="Okuma yılı" style={{ marginTop: 18 }} />}
      <Collapse open={asking}>
        <View style={{ paddingTop: 22, gap: 8 }}>
          <Txt kind="label">{chain.name} silinsin mi?</Txt>
          <Txt kind="note">Bütün günleri ve notları silinir, geri alınamaz.</Txt>
          <Button title="Evet, sil" look="outline" onPress={remove} />
          <Button title="Vazgeç" look="text" onPress={() => setAsking(false)} />
        </View>
      </Collapse>
      <Collapse open={!asking}>
        <Button title="Zinciri sil" look="text" onPress={() => setAsking(true)} style={{ marginTop: 18, alignSelf: 'flex-start', marginLeft: -18 }} />
      </Collapse>
    </Screen>
  );
}
