import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { TimeField } from '@/components/TimeField';
import { Button, Chips, Field, IconButton, Txt } from '@/components/ui';
import { chainYear } from '@/lib/calendar';
import { CUES, timeFor } from '@/lib/cues';
import { useChain, useStore } from '@/state/store';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch } = useStore();
  const year = String(chainYear(today));
  const chain = useChain(id);
  const [d, setD] = useState({ name: chain?.name ?? '', tiny: chain?.tiny ?? '', cue: chain?.cue ?? '', time: chain?.time ?? '08:40', why: chain?.why ?? '' });
  const [title, setTitle] = useState(chain?.titles[year] ?? '');
  if (!chain) return null;
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  const save = () => {
    dispatch({ type: 'update', id: chain.id, patch: { ...d, name: d.name.trim() || chain.name, tiny: d.tiny.trim(), why: d.why.trim(), titles: { ...chain.titles, [year]: title.trim() } } });
    router.back();
  };
  const remove = () => {
    const go = () => {
      router.dismissTo('/');
      dispatch({ type: 'remove', id: chain.id });
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(`${chain.name} silinsin mi?`, 'Bütün günleri ve notları silinir. Geri alınamaz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: go },
    ]);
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
      <Txt kind="label" style={{ marginTop: 20, marginBottom: 10 }}>Neyin ardından?</Txt>
      <Chips value={d.cue} onChange={(cue) => set({ cue, time: timeFor(cue) ?? d.time })} options={CUES} />
      <View style={{ marginTop: 12 }}>
        <TimeField value={d.time} onChange={(time) => set({ time })} />
      </View>
      <Field label="Zorlandığında okuman için cümlen" value={d.why} onChangeText={(why) => set({ why })} maxLength={140} multiline style={{ marginTop: 16 }} />
      {!chain.weeks && <Field label={`${year} yılının adı`} value={title} onChangeText={setTitle} maxLength={24} placeholder="Okuma yılı" style={{ marginTop: 18 }} />}
      <Button title="Zinciri sil" look="text" onPress={remove} style={{ marginTop: 18, alignSelf: 'flex-start', paddingHorizontal: 0 }} />
    </Screen>
  );
}
