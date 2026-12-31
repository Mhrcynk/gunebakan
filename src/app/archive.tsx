import { router } from 'expo-router';

import { Box } from '@/components/Box';
import { Row } from '@/components/Row';
import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { IconButton, Txt } from '@/components/ui';
import { durationName } from '@/lib/chains';
import { useStore } from '@/state/store';
import { cogul, iki } from '../../ortak/dil';

export default function Archive() {
  const { state } = useStore();
  const old = state.chains.filter((c) => c.archived);
  return (
    <Screen>
      <PageHead title={iki('Biten zincirler', 'Ended chains')} onBack={() => router.back()} />
      {old.length === 0 && <Empty title={iki('Henüz biten zincir yok', 'No ended chain yet')} body={iki('Süresi dolan ya da senin bitirdiğin zincir burada durur, günleri silinmez.', 'Chains that run out or that you end stay here, and their days aren’t deleted.')} />}
      <Box rows>{old.map((c) => (
        <Row key={c.id} oneLine icon="bayrak" title={c.name} note={iki(`${c.weeks ? durationName(c.weeks) : 'Yıllık'}, ${Object.keys(c.days).length} gün${c.uc ? `. Ucunda: ${c.uc.ad}` : ''}`, `${c.weeks ? durationName(c.weeks) : 'Yearly'}, ${cogul(Object.keys(c.days).length, 'day')}${c.uc ? `. At the end: ${c.uc.ad}` : ''}`)} onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} />
      ))}</Box>
    </Screen>
  );
}
