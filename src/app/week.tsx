import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Empty } from '@/components/Gone';
import { PageHead } from '@/components/Head';
import { Collapse } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Field, IconButton, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { dateOf, DAY, type Day, formatWeek, mondayOf, toISO, WEEK, weekday } from '@/lib/calendar';
import { type Chain, countIn, daysIn, easierFor, endOf, type Goal, goalOf, isClosed, nextIn, unsettles, weekChains, weekDue } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { useStage } from '@/lib/stage';
import { ASK, LINE_MAX } from '@/lib/words';
import { leaveAsk, showsLeave, worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../ortak/dil';

/** "3 gün", "2 ya da 3 gün", "1 ile 4 gün arası" */
export const didText = (did: number[]) => {
  const [low, high] = [Math.min(...did), Math.max(...did)];
  return low === high ? iki(`${low} gün`, cogul(low, 'day')) : high - low === 1 ? iki(`${low} ya da ${high} gün`, `${low} or ${high} days`) : iki(`${low} ile ${high} gün arası`, `${low} to ${high} days`);
};
/** Haftanın sonucu tek satırda. Önce yapılan söylenir */
const result = (c: Chain, week: Day) => {
  const [n, goal] = [countIn(c, week), goalOf(c, week)];
  return n >= goal ? iki(`${n} gün, kapandı`, `${cogul(n, 'day')}, closed`) : n ? iki(`${goal} günün ${n} tanesi oldu`, `${n} of ${cogul(goal, 'day')} done`) : iki('Boş kaldı', 'Left empty');
};
const Name = ({ chain, week }: { chain: Chain; week: Day }) => (
  <View style={{ flex: 1, minWidth: 130 }}>
    <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 16.5, lineHeight: 21 }}>{chain.name}</Txt>
    <Txt kind="note" numberOfLines={2}>{result(chain, week)}</Txt>
  </View>
);

/** Bir zincirin haftası ve sıradaki haftanın gün sayısı */
function Line({ chain, week, goal, onGoal, offer }: { chain: Chain; week: Day; goal: Goal; onGoal: (g: Goal) => void; /** Üç haftadır yarım kalıyorsa yapılan günler ve önerilen sayı */ offer: { did: number[]; goal: Goal } | null }) {
  const { today } = useStore();
  // Dar ekranda ve büyük yazıda sayı adın altına iner, ad kesilmez
  const slim = useStage().width < 350 || useLook().scale > 1.1;
  const most = worksIn(chain, week + WEEK) ? 5 : 7;
  const goes = endOf(chain) > week + WEEK;
  return (
    <View style={{ borderBottomWidth: 1, borderColor: color.line, paddingVertical: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: slim ? 'wrap' : 'nowrap', alignItems: 'center', gap: 10 }}>
        <View style={{ marginLeft: -6, marginVertical: -4 }}><Ring bare size={56} n={countIn(chain, week)} goal={goalOf(chain, week)} days={daysIn(chain, week)} next={nextIn(chain, week, today)} seed={dateOf(week)} /></View>
        <Name chain={chain} week={week} />
        {goes ? (
          <View accessibilityRole="none" style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginRight: -8 }, slim && { width: '100%', marginTop: -6 }]}>
            <IconButton ring="empty" size={34} icon="minus" label={iki(`${chain.name}: bir gün azalt`, `${chain.name}: one day less`)} disabled={goal <= 1} onPress={() => onGoal((goal - 1) as Goal)} style={{ width: 44 }} />
            <Txt accessibilityLiveRegion="polite" accessibilityLabel={iki(`${goal} gün`, cogul(goal, 'day'))} style={{ fontFamily: font.heavy, fontSize: 17, width: 16, textAlign: 'center' }}>{goal}</Txt>
            <IconButton ring="empty" size={34} icon="plus" label={iki(`${chain.name}: bir gün artır`, `${chain.name}: one day more`)} disabled={goal >= most} onPress={() => onGoal((goal + 1) as Goal)} style={{ width: 44 }} />
          </View>
        ) : <Txt kind="note">{iki('Son haftasıydı', 'It was the last week')}</Txt>}
      </View>
      <Collapse open={!!offer && goal > offer.goal}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 6, paddingBottom: 4 }}>
          <Txt kind="note" style={{ flex: 1 }}>{iki(`Üç haftadır ${offer && didText(offer.did)} yapıyorsun`, `For three weeks you’ve done ${offer && didText(offer.did)}`)}</Txt>
          <Button small look="outline" title={iki(`${offer?.goal} gün olsun`, `Make it ${offer && cogul(offer.goal, 'day')}`)} onPress={() => offer && onGoal(offer.goal)} />
        </View>
      </Collapse>
    </View>
  );
}
/** Oturan zincir: günleri burada, pazar akşamı işaretlenir */
function Settled({ chain, week }: { chain: Chain; week: Day }) {
  const { today, dispatch, markDay } = useStore();
  const [back] = useState(unsettles(chain, week));
  return (
    <View style={{ borderBottomWidth: 1, borderColor: color.line, paddingTop: 10, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <View style={{ marginLeft: -6, marginVertical: -4 }}><Ring bare size={56} n={countIn(chain, week)} goal={goalOf(chain, week)} days={daysIn(chain, week)} next={nextIn(chain, week, today)} seed={dateOf(week)} /></View>
        <View style={{ flex: 1 }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 16.5, lineHeight: 22 }}>{chain.name}</Txt>
          <Txt kind="note">{isClosed(chain, week) ? result(chain, week) : iki('Hangi günler yaptın?', 'Which days did you do it?')}</Txt>
        </View>
      </View>
      <WeekStrip chain={chain} week={week} today={today} size={34} onToggle={(day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))} />
      {back && <Button small look="text" title={iki('Yine her gün sor', 'Ask me every day again')} accessibilityLabel={iki(`${chain.name}: yine her gün sor`, `${chain.name}: ask me every day again`)} onPress={() => dispatch({ type: 'settle', id: chain.id, on: false, today })} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4, marginBottom: -8 }} />}
    </View>
  );
}

/** Haftan: pazar akşamı tek sayfa. Ne oldu, gelecek hafta kaç gün, haftanın cümlesi ve izin */
export default function Week() {
  const { state, today, dispatch } = useStore();
  // Açıkken gece yarısı geçerse ya da izin eklenirse hafta değişmez
  const [week] = useState(() => weekDue(state.chains, state.seen, new Date(), today) ?? (weekday(today) === 6 ? mondayOf(today) : mondayOf(today) - WEEK));
  const [text, setText] = useState(state.cumleler[toISO(week)] ?? '');
  const list = weekChains(state.chains, week);
  const [goals, setGoals] = useState<Record<string, Goal>>({});
  const [offers] = useState(() => Object.fromEntries(list.map((c) => [c.id, easierFor(c, state.seen, week)])));
  const last = week !== mondayOf(today);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const head = (note?: string) => <PageHead icon="close" title={last ? iki('Haftan bitti', 'Your week is over') : iki('Haftan bitiyor', 'Your week is ending')} note={note} onBack={back} />;
  if (!list.length)
    return (
      <Screen ground={color.sand} footer={<Button title={iki('Kapat', 'Close')} look="outline" onPress={back} />}>
        {head()}
        <Empty title={iki('Bu hafta boş', 'This week is empty')} body={iki('Zincirin yürüdüğü haftanın özeti pazar akşamı burada durur.', 'On Sunday evening, the summary of a week your chain ran stays here.')} />
      </Screen>
    );
  const daily = list.filter((c) => !c.oturdu);
  const settled = list.filter((c) => c.oturdu);
  const closed = list.filter((c) => isClosed(c, week)).length;
  const days = list.reduce((n, c) => n + countIn(c, week), 0);
  const sum = closed ? (closed === list.length ? iki(closed === 1 ? 'halkan kapandı' : 'bütün halkaların kapandı', closed === 1 ? 'your ring closed' : 'all your rings closed') : iki(`${closed} halka kapandı`, `${cogul(closed, 'ring')} closed`)) : days ? iki(`${days} gün oldu`, `${cogul(days, 'day')} done`) : iki('boş kaldı', 'left empty');
  const off = leaveAsk(state.izin, today);
  const save = () => {
    const changed = Object.fromEntries(daily.filter((c) => goals[c.id] && goals[c.id] !== c.goal).map((c) => [c.id, goals[c.id]]));
    dispatch({ type: 'week', week, goals: changed, text, asked: daily.filter((c) => offers[c.id]).map((c) => c.id) });
    back();
  };
  return (
    <Screen ground={color.sand} footer={<Button title={last ? iki('Tamam', 'OK') : iki('Yeni haftaya geç', 'On to the new week')} onPress={save} />}>
      {head(`${formatWeek(week)}, ${sum}`)}
      {daily.length > 0 && (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2, marginHorizontal: 4 }}>
            <Txt style={{ fontFamily: font.heavy, fontSize: 14.5 }}>{last ? iki('Geçen hafta', 'Last week') : iki('Bu hafta', 'This week')}</Txt>
            <Txt style={{ fontFamily: font.heavy, fontSize: 14.5 }}>{last ? iki('Bu hafta', 'This week') : iki('Gelecek hafta', 'Next week')}</Txt>
          </View>
          <Box rows>{daily.map((c) => <Line key={c.id} chain={c} week={week} goal={goals[c.id] ?? c.goal} onGoal={(g) => setGoals({ ...goals, [c.id]: g })} offer={offers[c.id] ?? null} />)}</Box>
        </>
      )}
      {settled.length > 0 && (
        <>
          <Txt style={{ fontFamily: font.heavy, fontSize: 14.5, marginTop: daily.length ? 18 : 2, marginHorizontal: 4 }}>{iki('Oturan zincirlerin', 'Your settled chains')}</Txt>
          <Box rows>{settled.map((c) => <Settled key={c.id} chain={c} week={week} />)}</Box>
        </>
      )}
      <Field label={ASK.line().label} value={text} onChangeText={setText} maxLength={LINE_MAX} placeholder={ASK.line().hint} style={{ marginTop: 20 }} />
      {showsLeave(state.chains, state.izin, today) && <View style={{ marginTop: 12 }}><Box rows><Row icon="takvim" title={off.title} note={off.note} onPress={() => router.push(off.has ? '/leave' : '/leave-add')} /></Box></View>}
    </Screen>
  );
}
