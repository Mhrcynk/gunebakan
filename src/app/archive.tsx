import { router } from 'expo-router';

import { Box } from '@/components/Box';
import { Row } from '@/components/Row';
import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { IconButton, Txt } from '@/components/ui';
import { durationName } from '@/lib/chains';
import { useStore } from '@/state/store';

export default function Archive() {
  const { state } = useStore();
  const old = state.chains.filter((c) => c.archived);
  return (
    <Screen>
      <PageHead title="Biten zincirler" onBack={() => router.back()} />
      {old.length === 0 && <Empty title="Henüz biten zincir yok" body="Süresi dolan ya da senin bitirdiğin zincir burada durur, günleri silinmez." />}
      <Box rows>{old.map((c) => (
        <Row key={c.id} oneLine icon="bayrak" title={c.name} note={`${c.weeks ? durationName(c.weeks) : 'Yıllık'}, ${Object.keys(c.days).length} gün${c.uc ? `. Ucunda: ${c.uc.ad}` : ''}`} onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} />
      ))}</Box>
    </Screen>
  );
}
