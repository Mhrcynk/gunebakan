import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { Avatar } from '@/components/Avatar';
import { GroupRing } from '@/components/GroupRing';
import { Swap } from '@/components/motion';
import { Sheet } from '@/components/Sheet';
import { Play, SketchRing } from '@/components/SketchRing';
import { Button, Field, Txt } from '@/components/ui';
import { OwnLine } from '@/components/OwnLine';
import { DAY, mondayOf, toISO, yearOf } from '@/lib/calendar';
import { closesOn, countIn, doneToday, daysIn, endOf, goalOf, lineFor, totalOf, totalText, yearAt } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { ASK, LINE_MAX, NEXT_MAX } from '@/lib/words';
import { playDrawing, stopDrawing } from '@/lib/sound';
import { friendLine, groupLine, partsOf, seatsOf, startsLine } from '@/lib/together';
import { useStage } from '@/lib/stage';
import { useChain, useStore } from '@/state/store';
import { font } from '@/theme';

function DaySheet() {
  const { id, play: first, comeback, zincir } = useLocalSearchParams<{ id: string; play?: string; comeback?: string; zincir?: string }>();
  const { state, today, dispatch, markDay, together } = useStore();
  const chain = useChain(id);
  // Geniş ekranda zincir zaten yanda durur
  const { split } = useStage();
  const key = useRef(1);
  const [play, setPlay] = useState<Play | null>(first ? { key: 1, index: Number(first), closes: false } : null);
  const iso = toISO(today);
  const [next, setNext] = useState(chain?.next[iso] ?? '');
  const [line, setLine] = useState(chain?.lines[toISO(mondayOf(today))] ?? '');

  useEffect(() => {
    if (play) playDrawing(play.index, play.closes, state.sound, chain ? arcsOf(goalOf(chain, mondayOf(today))) : 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play?.key]);
  useEffect(() => stopDrawing, []);
  if (!chain) return null;

  const week = mondayOf(today);
  const group = together.withOthers(chain);
  const friend = group?.mates.length === 1 ? group.mates[0] : null;
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  const left = goal - n;
  const marked = chain.days[iso];
  const back = comeback === '1' && !!marked;
  const title = !marked ? (n ? `Bu hafta ${n} gün` : chain.quit ? 'Bugün uzak durabildin mi?' : 'Bugün yaptın mı?') : back ? 'Geri döndün' : n >= goal ? (n > goal && n > arcsOf(goal) ? (n === 7 ? 'Haftanın her günü' : 'Bir ışın daha') : 'Halka kapandı') : `${n}. gün tamam`;
  const body = back
    ? `Zor olan buydu. ${left > 0 ? `Bu halkaya ${left} gün kaldı.` : 'Üstelik halka da kapandı.'}`
    : n >= goal
      ? `${chain.name}. Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}.`
      : `${chain.name}. ${left} gün daha, halka kapanır.`;

  const toggle = (was: boolean) => {
    if (was) {
      setPlay(null);
      return dispatch({ type: 'mark', id: chain.id, day: iso, mark: null });
    }
    const r = markDay(chain.id, 1);
    setPlay({ key: ++key.current, index: r.index, closes: r.closes });
  };
  const save = () => {
    if (next.trim() !== (chain.next[iso] ?? '')) dispatch({ type: 'next', id: chain.id, day: iso, text: next });
    if (line.trim() !== (chain.lines[toISO(week)] ?? '')) dispatch({ type: 'line', id: chain.id, week: toISO(week), text: line });
  };
  const leave = () => (save(), router.back());

  return (
    <Sheet
      onClosed={leave}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <SketchRing width={112} height={116} cx={56} cy={66} r={38} n={n} goal={goal} days={daysIn(chain, week)} hot={!!chain.days[toISO(today)]} play={play} />
          <View style={{ flex: 1 }}>
            <Swap value={title}>{(t) => <Txt kind="title" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31 }}>{t}</Txt>}</Swap>
            <Swap value={body}>{(t) => <Txt style={{ marginTop: 4 }}>{t}</Txt>}</Swap>
          </View>
        </View>
      }
    >
      {(close) => (
        <>
          {friend && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14 }}>
              <Avatar pic={friend.resim} size={28} />
              <Txt numberOfLines={1} style={{ flex: 1 }}><Txt style={{ fontFamily: font.heavy }}>{friend.ad}</Txt> {friendLine(friend.chain, week, today)}</Txt>
            </View>
          )}
          {group && !friend && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 14 }}>
              <GroupRing r={17} slices={seatsOf(chain, together.me, group, week, today)} />
              <Txt numberOfLines={2} style={{ flex: 1 }}><Txt style={{ fontFamily: font.heavy }}>{group.mates.length + 1} kişi birlikte</Txt>, {startsLine(chain, group, week) || groupLine(partsOf(chain, together.me, group, week), today)}</Txt>
            </View>
          )}
          {closesOn(chain, today) ? (
            <Field key="line" label={ASK.line.label} value={line} onChangeText={setLine} maxLength={LINE_MAX} placeholder={ASK.line.hint} style={{ marginTop: 18 }} />
          ) : marked && endOf(chain) > today + DAY ? (
            <Field key="next" label={ASK.next.label} value={next} onChangeText={setNext} maxLength={NEXT_MAX} placeholder={ASK.next.hint(chain)} style={{ marginTop: 18 }} />
          ) : (
            <OwnLine text={lineFor(chain, today)} style={{ marginTop: 18 }} />
          )}
          {marked ? (
            <>
              <Button title="Tamam" onPress={close} style={{ marginTop: 20 }} />
              <View style={{ flexDirection: 'row', justifyContent: zincir ? 'center' : 'space-between', marginTop: 4, marginHorizontal: -10 }}>
                <Button title="Bugünü geri al" icon="undo" look="text" onPress={() => toggle(true)} style={{ paddingHorizontal: 10 }} />
                {!zincir && !split && <Button title="Zincire git ›" accessibilityLabel={`${chain.name} zincirine git`} look="text" onPress={() => { save(); router.replace({ pathname: '/chain/[id]', params: { id: chain.id } }); }} style={{ paddingHorizontal: 10 }} />}
              </View>
            </>
          ) : (
            <Button title={doneToday(chain)} onPress={() => toggle(false)} style={{ marginTop: 20 }} />
          )}
        </>
      )}
    </Sheet>
  );
}

export default withChain(DaySheet);
