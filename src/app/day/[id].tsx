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
import { DAY, formatDayLong, mondayOf, toISO } from '@/lib/calendar';
import { closesOn, countIn, didToday, doneLabel, doneToday, daysIn, endOf, goalOf, nextIn, lineFor, slips, spareLine, totalOf, totalText, yearAt } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { ASK, LINE_MAX, NEXT_MAX } from '@/lib/words';
import { playDrawing, stopDrawing } from '@/lib/sound';
import { friendLine, groupSay, seatsOf, startsLine } from '@/lib/together';
import { useStage } from '@/lib/stage';
import { useChain, useStore } from '@/state/store';
import { font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

function DaySheet() {
  const { id, play: first, comeback, zincir, sor } = useLocalSearchParams<{ id: string; play?: string; comeback?: string; zincir?: string; /** Gece yarısı geçti: önce hangi gün olduğu sorulur */ sor?: string }>();
  const { state, today: live, dispatch, markDay, together } = useStore();
  /** Sayfa açıkken gece yarısı geçerse yazılanlar yine açıldığı güne aittir */
  const [now] = useState(live);
  const chain = useChain(id);
  const [asking, setAsking] = useState(sor === '1');
  const [late, setLate] = useState(false);
  /** Bu sayfanın günü: bugün ya da gece seçilen dün */
  const today = late ? now - DAY : now;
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
  const lost = slips(chain, week, today);
  // Boş gün azaldıysa Bugün kutusundaki söz burada da durur
  const spare = spareLine(chain, week, today);
  const go = left < 1 ? '' : spare ? `${spare}.` : iki(`Bu halkaya ${left} gün kaldı.`, `${cogul(left, 'day')} to go for this ring.`);
  /** Zaten yapılmış güne yeniden bakılıyor: kutlama yok, ne olduğu yazar */
  const seen = !!marked && !play && !asking;
  const title = asking ? iki('Hangi gün için?', 'For which day?') : seen ? didToday(chain) : !marked ? (n ? iki(`Bu hafta ${n} gün`, `${cogul(n, 'day')} this week`) : chain.quit ? iki('Bugün direnebildin mi?', 'Did you resist today?') : iki('Bugün yaptın mı?', 'Did you do it today?')) : back ? iki('Geri döndün', 'You’re back') : n >= goal ? (n > goal && n > arcsOf(goal) ? (n === 7 ? iki('Haftanın her günü', 'Every day of the week') : iki('Bir ışın daha', 'One more ray')) : iki('Halka kapandı', 'Ring closed')) : iki(`${n}. gün tamam`, `Day ${n} done`);
  const body = asking
    ? iki('Gece yarısı geçti, yaptığın gün hangisi?', 'It’s past midnight. Which day did you do it?')
    : back
    ? iki(`Zor olan buydu. ${lost ? 'Zincir kaldığı yerden sürüyor.' : go || 'Üstelik halka da kapandı.'}`, `That was the hard part. ${lost ? 'The chain goes on from where it was.' : go || 'And the ring closed too.'}`)
    : n >= goal
      ? iki(`${seen ? 'Halka kapandı. ' : ''}Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}.`, `${seen ? 'Ring closed. ' : ''}${totalText(totalOf(chain, yearAt(chain, week)))} so far.`)
      : lost
        ? iki(`Bu halka yarım kalacak ama ${chain.quit ? 'direndiğin' : 'yaptığın'} günler sayılır.`, `This ring won’t close, but the days you ${chain.quit ? 'resisted' : 'did it'} still count.`)
        : go;

  const toggle = (was: boolean) => {
    if (was) {
      setPlay(null);
      return dispatch({ type: 'mark', id: chain.id, day: iso, mark: null });
    }
    const r = markDay(chain.id, 1, today);
    setPlay({ key: ++key.current, index: r.index, closes: r.closes });
  };
  /** Gece sorusunun cevabı. Halka kapandıysa kutlaması kendi ekranındadır */
  const pick = (yesterday: boolean) => {
    const day = yesterday ? now - DAY : now;
    const r = markDay(chain.id, 1, day);
    if (r.closes) return router.replace({ pathname: '/closing/[id]', params: { id: chain.id, play: String(r.index), comeback: r.comeback ? '1' : '', gun: toISO(day) } });
    setLate(yesterday);
    setAsking(false);
    setPlay({ key: ++key.current, index: r.index, closes: false });
  };
  const newNext = next.trim() !== (chain.next[iso] ?? '');
  const newLine = line.trim() !== (chain.lines[toISO(week)] ?? '');
  const save = () => {
    if (asking) return;
    if (newNext) dispatch({ type: 'next', id: chain.id, day: iso, text: next });
    if (newLine) dispatch({ type: 'line', id: chain.id, week: toISO(week), text: line });
  };
  const leave = () => (save(), router.back());

  return (
    <Sheet
      onClosed={leave}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <SketchRing bare width={112} height={116} cx={56} cy={66} r={38} n={n} goal={goal} days={daysIn(chain, week)} next={nextIn(chain, week, today)} play={play} />
          <View style={{ flex: 1 }}>
            <Swap value={title}>{(t) => <Txt kind="title" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31 }}>{t}</Txt>}</Swap>
            <Txt numberOfLines={1} style={{ fontFamily: font.heavy, marginTop: 4 }}>{chain.name}</Txt>
            <Swap value={body}>{(t) => <Txt>{t}</Txt>}</Swap>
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
              <Txt numberOfLines={2} style={{ flex: 1 }}><Txt style={{ fontFamily: font.heavy }}>{iki(`${group.mates.length + 1} kişi birlikte`, `${group.mates.length + 1} people together`)}</Txt>, {startsLine(chain, group, week) || groupSay(chain, together.me, group, week, today)}</Txt>
            </View>
          )}
          {asking ? (
            <View style={{ gap: 10, marginTop: 20 }}>
              <Button title={iki(`Dün, ${formatDayLong(now - DAY)}`, `Yesterday, ${formatDayLong(now - DAY)}`)} onPress={() => pick(true)} />
              <Button title={iki(`Bugün, ${formatDayLong(now)}`, `Today, ${formatDayLong(now)}`)} look="outline" onPress={() => pick(false)} />
            </View>
          ) : closesOn(chain, today) ? (
            <Field key="line" label={ASK.line().label} value={line} onChangeText={setLine} maxLength={LINE_MAX} placeholder={ASK.line().hint} style={{ marginTop: 18 }} />
          ) : marked && !late && endOf(chain) > today + DAY ? (
            <Field key="next" label={ASK.next(chain).label} value={next} onChangeText={setNext} maxLength={NEXT_MAX} placeholder={ASK.next(chain).hint} style={{ marginTop: 18 }} />
          ) : (
            <OwnLine text={lineFor(chain, today)} style={{ marginTop: 18 }} />
          )}
          {asking ? null : marked ? (
            <>
              <Button title={!seen ? iki('Tamam', 'OK') : newNext || newLine ? iki('Kaydet', 'Save') : iki('Kapat', 'Close')} look={seen && !newNext && !newLine ? 'outline' : 'solid'} onPress={close} style={{ marginTop: 20 }} />
              <View style={{ flexDirection: 'row', justifyContent: zincir ? 'center' : 'space-between', marginTop: 4, marginHorizontal: -10 }}>
                <Button title={late ? iki('Geri al', 'Undo') : iki('Bugünü geri al', 'Undo today')} icon="undo" look="text" onPress={() => toggle(true)} style={{ paddingHorizontal: 10 }} />
                {!zincir && !split && <Button title={iki('Zincire git ›', 'Go to the chain ›')} accessibilityLabel={iki(`${chain.name} zincirine git`, `Go to the chain ${chain.name}`)} look="text" onPress={() => { save(); router.replace({ pathname: '/chain/[id]', params: { id: chain.id } }); }} style={{ paddingHorizontal: 10 }} />}
              </View>
            </>
          ) : (
            <Button title={late ? doneLabel(chain) : doneToday(chain)} onPress={() => toggle(false)} style={{ marginTop: 20 }} />
          )}
        </>
      )}
    </Sheet>
  );
}

export default withChain(DaySheet);
