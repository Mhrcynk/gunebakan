import { router } from 'expo-router';

import { Row } from '@/components/Row';
import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { IconButton, Txt } from '@/components/ui';
import { durationName } from '@/lib/chains';
import { useStore } from '@/state/store';

export default function Archive() {
  const { state } = useStore();
  const old = state.chains.filter((c) => c.archived);
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 12 }}>Biten zincirler</Txt>
      {old.length === 0 && <Empty title="Henüz biten zincir yok" body="Süresi dolan ya da senin bitirdiğin zincir burada durur, günleri silinmez." />}
      {old.map((c) => (
        <Row key={c.id} icon="bayrak" title={c.name} note={`${c.weeks ? durationName(c.weeks) : 'Yıllık'}, ${Object.keys(c.days).length} gün${c.uc ? `. Ucunda: ${c.uc.ad}` : ''}`} onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} />
      ))}
    </Screen>
  );
}
