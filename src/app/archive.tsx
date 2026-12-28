import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Screen } from '@/components/Screen';
import { IconButton, Txt } from '@/components/ui';
import { durationName } from '@/lib/chains';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

export default function Archive() {
  const { state } = useStore();
  const old = state.chains.filter((c) => c.archived);
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 12 }}>Biten zincirler</Txt>
      {old.length === 0 && <Txt>Burada henüz zincir yok.</Txt>}
      {old.map((c) => (
        <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} style={{ minHeight: 70, justifyContent: 'center', borderBottomWidth: 1, borderColor: color.line }}>
          <Txt style={{ fontFamily: font.bold, fontSize: 18 }}>{c.name}</Txt>
          <Txt kind="note">{c.weeks ? durationName(c.weeks) : 'Yıllık'}, {Object.keys(c.days).length} gün</Txt>
        </Pressable>
      ))}
    </Screen>
  );
}
