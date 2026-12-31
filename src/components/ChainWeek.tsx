import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { DAY, Day, dateOf, DAYS_SHORT, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, closesOn, countIn, daysIn, endOf, goalOf, isWaiting, lineFor, slips, weekLine } from '@/lib/chains';
import { useLook, useShades } from '@/lib/look';
import { scribbled } from '@/lib/pencil';
import { friendLine, type Group, groupLine, partsOf, startsLine } from '@/lib/together';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Burst } from './Burst';
import { EmptySeat } from './Duo';
import { Enter, Press, Swap } from './motion';
import { Fresh, RingShape } from './Ring';
import { EDGE } from './Head';
import { Txt } from './ui';

const TALL = 54;
const radius = (cell: number, now: boolean) => Math.min(now ? 21 : 16, cell * (now ? 0.41 : 0.32));
/** Haftanın halkasının kutusu; halka kutunun 64'te 21'i yarıçapındadır */
const ringBox = (cell: number) => Math.min(56, cell + 8);
/** Yedi günün ve haftanın halkasının yerleri. Başlık, sütun ve bütün satırlar aynı ölçüyü kullanır: ilk yuvarlak kenar çizgisinde başlar, halka kenar çizgisinde biter, araları eşittir */
const gridOf = (width: number) => {
  let cell = width / 8;
  for (let i = 0; i < 6; i++) cell = (width - EDGE * 2 - 2 - radius(cell, false) - (ringBox(cell) * 21) / 64) / 7;
  return { cell, side: EDGE + 1 + radius(cell, false) - cell / 2 };
};

/** Haftanın gün adları ve tarihleri; bugünün sütunu bütün satırların arkasında boyalıdır, bugün her şey yapıldıysa koyulaşır */
export function WeekGrid({ week, today, width, all, children }: { week: Day; today: Day; width: number; /** Bugün bütün zincirler işaretli */ all?: boolean; children: ReactNode }) {
  const { cell, side } = gridOf(width);
  const at = (today - week) / DAY;
  return (
    <View style={{ width, paddingBottom: 10 }}>
      {at >= 0 && at < 7 && (
        <View style={{ position: 'absolute', left: side + cell * at + 1, width: cell - 2, top: 0, bottom: 0, borderRadius: 20, backgroundColor: color.sand, overflow: 'hidden' }}>
          {/* Yarı koyu: üstüne gelen yazılar okunur kalsın */}
          {all && <Enter y={0} style={{ flex: 1 }}><View style={{ flex: 1, backgroundColor: color.tint, opacity: 0.6 }} /></Enter>}
        </View>
      )}
      <View accessible accessibilityLabel={`${formatDayLong(week)} ile ${formatDayLong(week + 6 * DAY)} arası`} style={{ flexDirection: 'row', paddingLeft: side, paddingTop: 7 }}>
        {DAYS_SHORT.map((name, i) => {
          const day = week + i * DAY;
          return (
            <View key={name} style={{ width: cell, alignItems: 'center' }}>
              <Txt kind="note" maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18, ...(day === today && { fontFamily: font.heavy, color: color.ink }) }}>{name}</Txt>
              <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 15.5, lineHeight: 21, color: day > today ? color.mute : color.ink }}>{dateOf(day)}</Txt>
            </View>
          );
        })}
      </View>
      {children}
    </View>
  );
}

/** Yanında yürüyenlerin resimleri. Bugün işaretleyenin çevresi turuncudur */
function Mates({ chain, group, week, today, onPress }: { chain: Chain; group: Group; week: Day; today: Day; onPress: () => void }) {
  const one = group.mates.length === 1 ? group.mates[0] : null;
  const line = isWaiting(chain, today) ? '' : one ? friendLine(one.chain, week, today) : startsLine(chain, group, week) || groupLine(partsOf(chain, { ad: '', resim: '' }, group, week, today), today);
  return (
    <Press to={0.92} hitSlop={{ top: 8, bottom: 8, left: 4, right: 6 }} accessibilityRole="button" accessibilityLabel={`${one ? one.ad : `${group.mates.length + 1} kişi birlikte`}${line && `: ${line}`}. Birlikte ekranını aç`} onPress={onPress} style={{ flexDirection: 'row', minHeight: 30, alignItems: 'center' }}>
      {group.mates.map((m, i) => (
        <View key={m.uid} style={{ marginLeft: i ? -7 : 0, padding: 2, borderRadius: 16, borderWidth: 2.5, borderColor: m.chain.days[toISO(today)] ? color.sun : color.white, backgroundColor: color.white }}><Avatar pic={m.resim} size={21} /></View>
      ))}
    </Press>
  );
}

/** Tek gün: boş, işaretli, gelecek ya da zincirin dışında */
function Spot({ day, today, cell, marked, inside, locked, seed, label, onPress }: { /** Bitirilen zincirin günü değişmez */ locked: boolean; day: Day; today: Day; cell: number; marked: boolean; /** Zincirin ömrü içinde */ inside: boolean; seed: number; label: string; onPress: () => void }) {
  const still = useReducedMotion();
  const now = day === today;
  const off = locked || !inside || day > today;
  // Ekrandayken işaretlendiyse karalama çizilerek gelir
  const [was, setWas] = useState(marked);
  const [fresh, setFresh] = useState(0);
  if (was !== marked) {
    setWas(marked);
    setFresh(marked && !still ? fresh + 1 : 0);
  }
  const c = cell / 2;
  const y = TALL / 2;
  const r = radius(cell, now);
  const art = scribbled(c, y, r - 2.5, seed);
  return (
    <Press to={0.88} disabled={off} accessibilityRole="checkbox" accessibilityState={{ checked: marked, disabled: off }} accessibilityLabel={label} onPress={onPress} style={{ width: cell, height: TALL }}>
      {now && fresh > 0 && <Burst key={fresh} cx={c} cy={y} r={r} delay={380} />}
      <Svg width={cell} height={TALL}>
        {!inside ? (
          <Circle cx={c} cy={y} r={2.6} fill={color.faint} />
        ) : (
          <>
            <Circle cx={c} cy={y} r={r} fill={marked ? color.tint : color.white} stroke={marked || now ? color.ink : day > today ? color.faint : color.template} strokeWidth={now ? 3 : marked ? 2.4 : 1.8} />
            {marked && (fresh ? <Fresh key={fresh} stroke={{ ...art, width: 2.4, color: now ? 'hatch' : art.color }} duration={420} /> : <Path d={art.d} fill="none" stroke={now ? color.hatch : color.sun} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />)}
            {marked && now && <Path transform={`translate(${c - 12} ${y - 12})`} d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.ink} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />}
          </>
        )}
      </Svg>
    </Press>
  );
}

type Props = { chain: Chain; /** Son dokunulan zincir */ last: boolean; /** Bugün bütün zincirler işaretli */ all: boolean; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Uygulamada daha hiçbir gün işaretlenmedi */ first: boolean; group: Group | null; /** Çağrı gitti, katılan yok */ invited: boolean; onSeen: () => void; onDay: (day: Day) => void; onFriend: () => void; onNote: () => void; onOpen: () => void };
/** Bugün ekranında bir zincir: adı, kalanı, haftanın yedi günü ve ucunda haftanın halkası. Bugünün ya da geçen günün yuvarlağına basınca işaretlenir, adına ya da halkaya basınca zincir açılır */
export function ChainWeek({ chain, last, all, week, today, width, on, fresh, first, group, invited, onSeen, onDay, onFriend, onNote, onOpen }: Props) {
  const shades = useShades();
  const { cell, side } = gridOf(width);
  const past = today >= week + 7 * DAY;
  const done = !!chain.days[toISO(today)];
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  // İşaretlenince alttaki yazı kısa süre sevinir. Halka kapanıyorsa kutlama kendi ekranındadır
  const [was, setWas] = useState(done);
  const [cheer, setCheer] = useState({ key: 0, on: false });
  if (done !== was) {
    setWas(done);
    setCheer((c) => (done && n !== goal ? { key: c.key + 1, on: true } : { ...c, on: false }));
  }
  useEffect(() => {
    if (!cheer.on) return;
    const t = setTimeout(() => setCheer((c) => ({ ...c, on: false })), 2600);
    return () => clearTimeout(t);
  }, [cheer.key, cheer.on]);
  const status = cheer.on ? `Oldu! ${n >= goal ? 'Bir gün daha' : slips(chain, week, today) ? `Bu hafta ${n} gün` : `${goal - n} gün kaldı`}` : weekLine(chain, week, today, first);
  // Kendine bıraktığın satır bugün yapılana kadar durur
  const own = done || past ? '' : lineFor(chain, today);
  const left = done && !past ? chain.next[toISO(today)] : '';
  // Az önce işaretlendiyse yarına satır bırakılabilir. Yalnızca son işaretlenende ve o an sorulur
  const ask = last && !past && done && cheer.key > 0 && !cheer.on && !chain.next[toISO(today)] && !closesOn(chain, today) && endOf(chain) > today + DAY;
  // Sonradan eklenen zincir bir kez parlar
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(glow.value, [0, 1], [`${shades.sand}00`, shades.sand]) }), [shades]);
  const from = toDay(chain.start);
  // Ad ile durum yan yana sığmıyorsa durum alt satıra, soldan başlayarak iner
  const { scale } = useLook();
  const stacked = (chain.name.length + 2) * 9.6 * scale + (group ? group.mates.length * 24 + 16 : invited ? 40 : 0) + status.length * 7.4 * scale > width - EDGE * 2;
  const y = TALL / 2;
  const box = ringBox(cell);
  return (
    <View style={{ paddingTop: 16 }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 22, marginHorizontal: 6, marginTop: 8 }, back]} />
      {on && <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 16, bottom: 4, width: 5, borderTopRightRadius: 5, borderBottomRightRadius: 5, backgroundColor: color.ink }} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, paddingHorizontal: EDGE }}>
        <Press to={0.98} hitSlop={{ top: 8, bottom: 6 }} accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={{ minHeight: 30, justifyContent: 'center', flexShrink: 1 }}>
          <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 16.5, lineHeight: 23 }}>{chain.name}{'\u00A0›'}</Txt>
        </Press>
        {group ? <Mates chain={chain} group={group} week={week} today={today} onPress={onFriend} /> : invited && <Press hitSlop={8} accessibilityRole="button" accessibilityLabel="Arkadaşın bekleniyor. Çağrıyı aç" onPress={onFriend}><EmptySeat size={30} /></Press>}
        <View accessibilityLiveRegion="polite" style={stacked ? { width: '100%' } : { marginLeft: 'auto' }}>
          <Swap value={status}>{(t) => <Txt kind="note" style={(t.startsWith('Oldu') || t === 'Halka kapandı') && { fontFamily: font.heavy, color: color.ink }}>{t}</Txt>}</Swap>
        </View>
      </View>
      <View style={{ height: TALL, marginTop: 1 }}>
        <Svg width={width} height={TALL} style={StyleSheet.absoluteFill}><Path d={`M${side + cell / 2} ${y}H${side + cell * 7.5 - (box * 21) / 64}`} stroke={color.faint} strokeWidth={2} /></Svg>
        <View style={{ flexDirection: 'row', paddingLeft: side }}>
          {Array.from({ length: 7 }, (_, i) => {
            const day = week + i * DAY;
            const marked = !!chain.days[toISO(day)];
            const inside = day >= from && day < endOf(chain);
            return <Spot key={day} day={day} today={today} cell={cell} marked={marked} inside={inside || marked} locked={chain.archived} seed={i + chain.id.charCodeAt(chain.id.length - 1)} label={`${chain.name}, ${formatDayLong(day)}${day === today ? ', bugün' : !inside ? ', zincirde değil' : day > today ? ', henüz gelmedi' : ''}`} onPress={() => onDay(day)} />;
          })}
          <Press to={0.92} accessibilityRole="button" accessibilityLabel={`${chain.name}, haftanın halkası: ${n >= goal ? 'kapandı' : `${goal} günün ${n} tanesi oldu`}. Zincire gir`} onPress={onOpen} style={{ width: cell, height: TALL, alignItems: 'center' }}>
            <Svg width={box} height={box} viewBox="0 0 64 64" style={{ marginTop: y - (box * 36) / 64 }}>
              <RingShape cx={32} cy={36} r={21} n={n} goal={goal} days={daysIn(chain, week)} hot={done && !past} seed={goal + 3} />
            </Svg>
          </Press>
        </View>
      </View>
      {!!own && <Txt numberOfLines={3} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: color.own, paddingHorizontal: EDGE, marginTop: 2 }}>{own}</Txt>}
      {!!left && (
        <Press accessibilityRole="button" accessibilityLabel={`${chain.name}, yarına bıraktığın satır: ${left}. Değiştir`} onPress={onNote} hitSlop={{ top: 4, bottom: 10 }} style={{ alignSelf: 'flex-start', paddingHorizontal: EDGE, marginTop: 2 }}>
          <Enter y={6}><Txt kind="note" numberOfLines={2}>Yarına: {left}</Txt></Enter>
        </Press>
      )}
      {ask && (
        <Press accessibilityRole="button" accessibilityLabel={`${chain.name}: yarına bir satır bırak`} onPress={onNote} hitSlop={{ top: 4, bottom: 10 }} style={{ alignSelf: 'flex-start', paddingHorizontal: EDGE, marginTop: 2 }}>
          <Enter y={6}><Txt style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: all ? color.ink : color.own }}>Yarına bir satır bırak ›</Txt></Enter>
        </Press>
      )}
    </View>
  );
}
