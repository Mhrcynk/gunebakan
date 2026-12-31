import { View } from 'react-native';

import { DAY, mondayOf } from '@/lib/calendar';
import { type Chain, countIn, endOf, freeDays, type Goal, goalOf, isReturn, type Nudge } from '@/lib/chains';
import { ownWord } from '@/lib/ownWord';
import { worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Enter } from './motion';
import { Button, Card, Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

/** "3 gün", "2 ya da 3 gün", "1 ile 4 gün arası" */
export const didText = (did: number[]) => {
  const [low, high] = [Math.min(...did), Math.max(...did)];
  return low === high ? iki(`${low} gün`, cogul(low, 'day')) : high - low === 1 ? iki(`${low} ya da ${high} gün`, `${low} or ${high} days`) : iki(`${low} ile ${high} gün arası`, `${low} to ${high} days`);
};
/** Üç hafta yarım kalan zincirde: halka yapabildiği kadar günde kapansın mı? */
function Easier({ nudge, chain }: { nudge: Extract<Nudge, { kind: 'easier' }>; chain: Chain }) {
  const { today, dispatch } = useStore();
  const answer = (goal: Goal | null) => dispatch({ type: 'easier', id: chain.id, goal, today });
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{chain.name}</Txt>
          <Txt style={{ marginTop: 2 }}>{iki(`Üç haftadır ${chain.goal}${worksIn(chain, mondayOf(today)) ? ' iş günü' : ' gün'} yerine ${didText(nudge.did)} yapıyorsun. Halkan yarından başlayarak ${nudge.goal} günde kapansın mı?`, `For three weeks you’ve done ${didText(nudge.did)} instead of ${chain.goal}. Should your ring close at ${cogul(nudge.goal, 'day')} from tomorrow?`)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button small title={iki(`${nudge.goal} gün olsun`, `Make it ${cogul(nudge.goal, 'day')}`)} accessibilityLabel={iki(`${chain.name}: halkam haftada ${nudge.goal} günde kapansın`, `${chain.name}: close my ring at ${cogul(nudge.goal, 'day')} a week`)} onPress={() => answer(nudge.goal)} />
          <Button small look="text" title={iki('Böyle kalsın', 'Keep it as is')} accessibilityLabel={iki(`${chain.name}: haftada ${chain.goal} gün kalsın`, `${chain.name}: keep it at ${cogul(chain.goal, 'day')} a week`)} onPress={() => answer(null)} />
        </View>
      </Card>
    </Enter>
  );
}

/** Uzun aradan sonra ya da yarım kalan haftanın pazarında ana ekranda duran kart. Gün işaretlenince ya da "Tamam" deyince gider */
export function MomentCard({ nudge }: { nudge: Nudge | null }) {
  const { state, today, dispatch } = useStore();
  const chain = nudge && state.chains.find((c) => c.id === nudge.id);
  if (!nudge || !chain) return null;
  if (nudge.kind === 'easier') return <Easier nudge={nudge} chain={chain} />;
  const week = mondayOf(today);
  const n = countIn(chain, week);
  const need = goalOf(chain, week) - n;
  const left = freeDays(chain, week, today);
  const away = nudge.kind === 'comeback';
  const body = away
    ? iki(`Şimdiye kadar ${Object.keys(chain.days).length} gün ${chain.quit ? 'direndin' : 'yaptın'}, hepsi duruyor. ${isReturn(chain, week) ? `Bu haftanın halkası kalan günlere göre küçüldü: ${need} gün ${chain.quit ? 'diren' : 'yap'}, kapansın.` : left > need ? `Bu halka hâlâ kapanabilir, ${need} gün yeter.` : left === need ? `Bu halka hâlâ kapanabilir, ${worksIn(chain, week) ? 'bu hafta' : 'pazara kadar'} tam ${left} gün var.` : 'Bu halka yarım kalabilir, olsun. Zincir dönünce sürer.'}`, `You’ve ${chain.quit ? 'resisted' : 'done'} ${cogul(Object.keys(chain.days).length, 'day')} so far, and they all stay. ${isReturn(chain, week) ? `This week’s ring shrank to the days left: ${chain.quit ? 'resist' : 'do'} ${cogul(need, 'day')} to close it.` : left > need ? `This ring can still close, ${cogul(need, 'day')} will do.` : left === need ? `This ring can still close, there are exactly ${cogul(left, 'day')} left ${worksIn(chain, week) ? 'this week' : 'until Sunday'}.` : 'This ring may stay open, and that’s fine. The chain goes on when you’re back.'}`)
    : `${n ? iki(`Bu hafta ${n} gün ${chain.quit ? 'direndin' : 'yaptın'}.`, `${cogul(n, 'day')} ${chain.quit ? 'resisted' : 'done'} this week.`) : iki('Bu hafta boş kaldı, öyle kalsın.', 'This week stayed empty, and that’s fine.')}${endOf(chain) > today + DAY ? iki(' Yarın yeni halka başlıyor.', ' A new ring starts tomorrow.') : ''}`;
  const word = ownWord(chain, today);
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{away ? iki(`${chain.name} seni bekliyor`, `${chain.name} is waiting for you`) : chain.name}</Txt>
          <Txt style={{ marginTop: 2 }}>{body}</Txt>
          {!!word && (
            <>
              <Txt kind="note" style={{ marginTop: 10 }}>{word.from}</Txt>
              <Txt style={{ fontFamily: font.heavy, color: color.own }}>“{word.text}”</Txt>
            </>
          )}
        </View>
        <Button small look="text" title={iki('Tamam', 'OK')} accessibilityLabel={iki(`${chain.name} kartını kapat`, `Close the ${chain.name} card`)} onPress={() => dispatch(away ? { type: 'sawComeback', id: chain.id, today } : { type: 'sawSunday', today })} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4 }} />
      </Card>
    </Enter>
  );
}
