import { router } from 'expo-router';
import { View } from 'react-native';

import { type Day, mondayOf, toISO } from '@/lib/calendar';
import { type Chain, countIn, freeDays, goalOf, isClosed, isReturn, type Nudge, weekChains } from '@/lib/chains';
import { ownWord } from '@/lib/ownWord';
import { worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Enter } from './motion';
import { Button, Card, Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

/** Hafta bitti: özet, gelecek haftanın günleri ve haftanın cümlesi tek sayfadadır (week.tsx) */
function WeekCard({ week }: { week: Day }) {
  const { state, today, dispatch } = useStore();
  const list = weekChains(state.chains, week);
  const closed = list.filter((c) => isClosed(c, week)).length;
  const days = list.reduce((n, c) => n + countIn(c, week), 0);
  const last = week !== mondayOf(today);
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{last ? iki('Geçen haftan bitti', 'Last week is over') : iki('Haftan bitiyor', 'Your week is ending')}</Txt>
          <Txt style={{ marginTop: 2 }}>{closed ? iki(`${closed} halkan kapandı.`, `${cogul(closed, 'ring')} closed.`) : iki(`${days ? `${days} gün yaptın` : 'Boş kaldı, öyle kalsın'}.`, `${days ? `${cogul(days, 'day')} done` : 'It stayed empty, and that’s fine'}.`)} {last ? iki('Bu haftanın günlerini seç, bir cümle bırak.', 'Choose this week’s days and leave a sentence.') : iki('Gelecek haftanın günlerini seç, bir cümle bırak.', 'Choose next week’s days and leave a sentence.')}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button small title={iki('Haftana bak', 'See your week')} onPress={() => router.push('/week')} />
          <Button small look="text" title={iki('Bu kez geç', 'Skip this time')} accessibilityLabel={iki('Haftanın özetini bu kez geç', 'Skip the week summary this time')} onPress={() => dispatch({ type: 'week', week, goals: {}, text: state.cumleler[toISO(week)] ?? '', asked: [] })} />
        </View>
      </Card>
    </Enter>
  );
}
/** Üç aydır halkasını kapatan zincir: artık her gün sorulmasın mı? */
function SettleCard({ chain, closed, of }: { chain: Chain; closed: number; of: number }) {
  const { today, dispatch } = useStore();
  const answer = (on: boolean) => dispatch({ type: 'settle', id: chain.id, on, today });
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{iki(`${chain.name} oturdu`, `${chain.name} has settled`)}</Txt>
          <Txt style={{ marginTop: 2 }}>{iki(`Son ${of} haftanın ${closed} tanesinde halkanı kapattın. Artık her gün sormayayım, pazarları bakalım mı?`, `You closed your ring in ${closed} of the last ${of} weeks. Shall I stop asking every day and check on Sundays instead?`)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button small title={iki('Olur, pazarları sor', 'Yes, ask on Sundays')} accessibilityLabel={iki(`${chain.name}: pazarları sor`, `${chain.name}: ask on Sundays`)} onPress={() => answer(true)} />
          <Button small look="text" title={iki('Böyle kalsın', 'Keep it as is')} accessibilityLabel={iki(`${chain.name}: her gün sorulsun`, `${chain.name}: keep asking every day`)} onPress={() => answer(false)} />
        </View>
      </Card>
    </Enter>
  );
}

/** Ana ekrandaki tek kart: uzun aradan dönüş, biten hafta ya da oturan zincir */
export function MomentCard({ nudge }: { nudge: Nudge | null }) {
  const { state, today, dispatch } = useStore();
  const chain = nudge && nudge.kind !== 'week' ? state.chains.find((c) => c.id === nudge.id) : null;
  if (nudge?.kind === 'week') return <WeekCard week={nudge.week} />;
  if (!nudge || !chain) return null;
  if (nudge.kind === 'settle') return <SettleCard chain={chain} closed={nudge.closed} of={nudge.of} />;
  const week = mondayOf(today);
  const n = countIn(chain, week);
  const need = goalOf(chain, week) - n;
  const left = freeDays(chain, week, today);
  const body = iki(`Şimdiye kadar ${Object.keys(chain.days).length} gün ${chain.quit ? 'direndin' : 'yaptın'}, hepsi duruyor. ${isReturn(chain, week) ? `Bu haftanın halkası kalan günlere göre küçüldü: ${need} gün ${chain.quit ? 'diren' : 'yap'}, kapansın.` : left > need ? `Bu halka hâlâ kapanabilir, ${need} gün yeter.` : left === need ? `Bu halka hâlâ kapanabilir, ${worksIn(chain, week) ? 'bu hafta' : 'pazara kadar'} tam ${left} gün var.` : 'Bu halka yarım kalabilir, olsun. Zincir dönünce sürer.'}`, `You’ve ${chain.quit ? 'resisted' : 'done'} ${cogul(Object.keys(chain.days).length, 'day')} so far, and they all stay. ${isReturn(chain, week) ? `This week’s ring shrank to the days left: ${chain.quit ? 'resist' : 'do'} ${cogul(need, 'day')} to close it.` : left > need ? `This ring can still close, ${cogul(need, 'day')} will do.` : left === need ? `This ring can still close, there are exactly ${cogul(left, 'day')} left ${worksIn(chain, week) ? 'this week' : 'until Sunday'}.` : 'This ring may stay open, and that’s fine. The chain goes on when you’re back.'}`);
  const word = ownWord(chain, today, state.cumleler);
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{iki(`${chain.name} seni bekliyor`, `${chain.name} is waiting for you`)}</Txt>
          <Txt style={{ marginTop: 2 }}>{body}</Txt>
          {!!word && (
            <>
              <Txt kind="note" style={{ marginTop: 12 }}>{word.from}</Txt>
              <Txt style={{ fontFamily: font.heavy, color: color.own }}>“{word.text}”</Txt>
            </>
          )}
        </View>
        <Button small look="text" title={iki('Tamam', 'OK')} accessibilityLabel={iki(`${chain.name} kartını kapat`, `Close the ${chain.name} card`)} onPress={() => dispatch({ type: 'sawComeback', id: chain.id, today })} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4 }} />
      </Card>
    </Enter>
  );
}
