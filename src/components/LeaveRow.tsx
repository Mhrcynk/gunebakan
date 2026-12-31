import { router } from 'expo-router';

import { leaveAsk } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { Collapse } from './motion';
import { Row } from './Row';

/** "Yalnızca iş günleri" anahtarının altında: izin yoksa doğrudan ekler, varsa listesini açar. İzin zincirden ayrı kaydedilir, yarım kalan sayfa yerinde durur */
export function LeaveRow({ open }: { open: boolean }) {
  const { state, today } = useStore();
  const ask = leaveAsk(state.izin, today);
  return (
    <Collapse open={open}>
      <Row title={ask.title} note={ask.note} onPress={() => router.push(ask.has ? '/leave' : '/leave-add')} />
    </Collapse>
  );
}
