import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withChain } from '@/components/Gone';
import { CROP, Figure, FIGURE } from '@/components/Figure';
import { Screen } from '@/components/Screen';
import { Title } from '@/components/Head';
import { Button, fit, Txt } from '@/components/ui';
import { aimLine, aimState, aimWeek, carry } from '@/lib/aim';
import { mondayOf, WEEK, yearOf } from '@/lib/calendar';
import { closedCount, durationName, firstWeek, MAX_WEEKS, pagesOf, ringsOf, totalOf, totalText } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { marksOf } from '@/lib/marks';
import { Person } from '@/components/Person';
import { andList, sharedWeeks, shortNames, tieNames } from '@/lib/together';
import { isWork } from '@/lib/workdays';
import { newId, useChain, useStore } from '@/state/store';
import { useStage } from '@/lib/stage';
import { font } from '@/theme';
import { cogul, iki, kucult } from '../../../ortak/dil';

function Finish() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch, together, cloud } = useStore();
  const chain = useChain(id);
  const { width, height } = useStage();
  const insets = useSafeAreaInsets();
  const year = yearOf(today);
  const weeks = useMemo(() => (chain ? ringsOf(chain, year) : []), [chain, year]);
  if (!chain) return null;
  const n = weeks.length;
  const closed = closedCount(chain, year);
  const total = totalOf(chain, year);
  const kind = layoutFor(n).kind;
  const crop = kind !== 'eight';
  const room = height - insets.top - insets.bottom - (tieNames(chain.ortak).length ? 480 : 390);
  const scale = Math.min(width / FIGURE.width, Math.max(0.55, room / (crop ? CROP.height : FIGURE.height)));
  // Bitişten günler sonra uzatılırsa aradaki haftalar da zincirde yerini alır, ek süre bugünden sayılır
  const group = together.withOthers(chain);
  const g = together.groupOf(chain);
  const tip = aimState(chain, g, today);
  const both = group ? sharedWeeks(chain, group, today) : [];
  // Biten zincir artık paylaşılmaz
  const close = () => {
    together.end(chain);
    dispatch({ type: 'archive', id: chain.id });
  };
  const passed = Math.max(n, Math.round((mondayOf(today) - firstWeek(chain)) / WEEK));
  const more = n === 1 ? 4 : n;
  const goOn = () => {
    if (passed + more <= MAX_WEEKS) return dispatch({ type: 'extend', id: chain.id, weeks: passed + more });
    // Bir şekle sığmayacak kadar uzadıysa eskisi saklanır, aynısı yeniden başlar
    const { name, quit, time, why, goal } = chain;
    const work = isWork(chain, today);
    close();
    const id = newId();
    dispatch({ type: 'add', id, draft: { name, quit, time, why, goal, work, title: '', weeks: more }, today });
    if (tip?.kind === 'going') dispatch({ type: 'aim', id, aim: carry(tip.aim, chain, g, today) });
  };
  const leave = (act: () => void) => () => {
    act();
    router.dismissTo('/');
  };
  return (
    <Screen
      footer={
        <>
          <Button title={n === 1 ? iki('Bir ay sürdür', 'Continue for a month') : iki(`${durationName(more)} daha devam et`, `Continue for ${kucult(durationName(more))} more`)} onPress={leave(goOn)} />
          <Button title={iki('Bütün yıla uzat', 'Extend to the whole year')} look="outline" onPress={leave(() => dispatch({ type: 'extend', id: chain.id, weeks: null }))} />
          <Button title={iki('Burada bitsin', 'End it here')} look="text" onPress={leave(close)} />
        </>
      }
    >
      <Title>{iki('Sonuna geldin', 'You’ve reached the end')}</Title>
      <Txt style={{ marginTop: 8 }}>
        <Txt style={{ fontFamily: font.heavy }}>{chain.name}</Txt> {iki(`zincirin tamamlandı. ${n === 1 ? (closed ? 'Halkan kapandı.' : 'Halkan yarım kaldı ama başladın.') : closed ? `${n} halkadan ${closed} tanesi kapandı.` : total.days ? `${totalText(total)} ${chain.quit ? 'direndin' : 'yaptın'}.` : 'Burada bitirebilir ya da yeniden başlayabilirsin.'}`, `is complete. ${n === 1 ? (closed ? 'Your ring closed.' : 'Your ring didn’t close, but you started.') : closed ? `${closed} of ${n} rings closed.` : total.days ? `${totalText(total)} ${chain.quit ? 'resisted' : 'done'}.` : 'You can end it here or start again.'}`)}
      </Txt>
      {group && <View style={{ marginTop: 16 }}><Person pic={group.mates[0].resim} name={andList(shortNames(group.mates.map((m) => m.ad)))} size={44} lines={2} note={both.length ? iki(`${both.length} haftayı birlikte kapattınız`, `You closed ${cogul(both.length, 'week')} together`) : iki('Yan yana yürüdünüz', 'You walked side by side')} /></View>}
      {group && <Txt kind="note" style={{ marginTop: 8 }}>{iki('Burada bitirirsen birlikte yapmanız da biter.', 'If you end it here, doing it together ends too.')}</Txt>}
      {tip && <Txt style={{ marginTop: 12 }}><Txt style={{ fontFamily: font.heavy }}>{tip.aim.ad}</Txt>, {aimLine(tip)}. {tip.kind === 'going' ? iki('Devam edersen sayım kaldığı yerden sürer.', 'If you continue, the count goes on from where it is.') : iki('Burada bitirsen de durur, Biten zincirler’den açarsın.', 'If you end it here it still stays, you can open it from Ended chains.')}</Txt>}
      {pagesOf(chain, yearOf(today)).length > 0 && <Button small title={iki('Defterini oku', 'Read your notebook')} look="outline" onPress={() => router.push({ pathname: '/book', params: { id: chain.id } })} style={{ alignSelf: 'flex-start', marginTop: 12 }} />}
      <View style={{ alignItems: 'center', marginHorizontal: -24, marginTop: 8 }}>
        <View>
          <Figure chain={chain} weeks={weeks} today={today} scale={scale} crop={crop} marks={marksOf(cloud.sisters, chain)} shared={both} tip={tip?.kind === 'going' ? null : tip && aimWeek(tip.aim, chain, g, today)} />
          {kind === 'circle' && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 133 * scale, width: 124 * scale, top: (296 - CROP.top) * scale }}>
              <Txt kind="title" numberOfLines={1} style={[{ textAlign: 'center' }, fit(iki(`${total.days} gün`, cogul(total.days, 'day')), 124 * scale, 29)]}>{iki(`${total.days} gün`, cogul(total.days, 'day'))}</Txt>
              {total.amount && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', fontSize: Math.min(14, 16 * scale), lineHeight: Math.min(20, 23 * scale) }}>{totalText(total)}</Txt>}
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

export default withChain(Finish);
