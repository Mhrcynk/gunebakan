import { router } from 'expo-router';

import { Empty } from '@/components/Gone';
import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Sorter } from '@/components/Sorter';
import { IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { countIn, daysIn, goalOf, isLive } from '@/lib/chains';
import { useStore } from '@/state/store';
import { font } from '@/theme';

/** Sıralama: zincirlerin ana ekrandaki yeri. Her bırakışta kaydedilir, hesabın öteki cihazlarında da aynı olur */
export default function Order() {
  const { state, today, dispatch } = useStore();
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Sıralama</Txt>
      {live.length === 0 ? (
        <Empty title="Henüz zincir yok" body="İki zincirin olunca sıralarını burada değiştirirsin." />
      ) : (
        <>
          <Txt style={{ marginTop: 6, marginBottom: 14 }}>Zincirlerin Bugün ekranında bu sırayla durur. Sağdaki çizgilerden tutup sürükle.</Txt>
          <Sorter
            items={live.map((c) => ({ id: c.id, name: c.name }))}
            onOrder={(ids) => dispatch({ type: 'order', ids })}
            render={(id) => {
              const c = live.find((x) => x.id === id);
              return c ? (
                <>
                  <Ring size={46} n={countIn(c, week)} goal={goalOf(c, week)} days={daysIn(c, week)} />
                  <Txt numberOfLines={2} style={{ flex: 1, fontFamily: font.heavy }}>{c.name}</Txt>
                </>
              ) : null;
            }}
          />
        </>
      )}
    </Screen>
  );
}
