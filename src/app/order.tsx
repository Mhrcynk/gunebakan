import { router } from 'expo-router';
import { Box } from '@/components/Box';

import { Empty } from '@/components/Gone';
import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Sorter } from '@/components/Sorter';
import { PageHead } from '@/components/Head';
import { Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { countIn, daysIn, goalOf, nextIn, isLive } from '@/lib/chains';
import { useStore } from '@/state/store';
import { font } from '@/theme';
import { iki } from '../../ortak/dil';

/** Sıralama: zincirlerin ana ekrandaki yeri. Her bırakışta kaydedilir, hesabın öteki cihazlarında da aynı olur */
export default function Order() {
  const { state, today, dispatch } = useStore();
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  return (
    <Screen>
      <PageHead title={iki('Sıralama', 'Order')} onBack={() => router.back()} />
      {live.length === 0 ? (
        <Empty title={iki('Henüz zincir yok', 'No chains yet')} body={iki('İki zincirin olunca sıralarını burada değiştirirsin.', 'Once you have two chains, you change their order here.')} />
      ) : (
        <>
          <Txt style={{ marginTop: 6, marginBottom: 14 }}>{iki('Zincirlerin Bugün ekranında bu sırayla durur. Sağdaki çizgilerden tutup sürükle.', 'Your chains appear in this order on the Today screen. Hold the lines on the right and drag.')}</Txt>
          <Box style={{ paddingHorizontal: 14, overflow: 'visible' }}>
          <Sorter
            items={live.map((c) => ({ id: c.id, name: c.name }))}
            onOrder={(ids) => dispatch({ type: 'order', ids })}
            render={(id) => {
              const c = live.find((x) => x.id === id);
              return c ? (
                <>
                  <Ring bare size={46} n={countIn(c, week)} goal={goalOf(c, week)} days={daysIn(c, week)} next={nextIn(c, week, today)} />
                  <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.heavy }}>{c.name}</Txt>
                </>
              ) : null;
            }}
          />
          </Box>
        </>
      )}
    </Screen>
  );
}
