import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { DAY, Day, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, didToday, endOf, goalOf, nextIn, isWaiting, lineFor, mustParts, needsAll, slips, weekLine } from '@/lib/chains';
import { offOf } from '@/lib/workdays';
import { shades, useLook } from '@/lib/look';
import { ownWord } from '@/lib/ownWord';
import type { Sister } from '@/lib/sisters';
import { friendLine, type Group, groupSay, rayLine, startsLine } from '@/lib/together';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { DoneButton, useDoneWidth, workOf } from './DoneButton';
import { EmptySeat } from './Duo';
import { Enter, Press, Swap, Tuck } from './motion';
import { OffWord } from './OffBand';
import { Rays } from './Rays';
import { Ring } from './Ring';
import { Button, fit, IconButton, sized, Txt } from './ui';
import { STRIP, WeekStrip } from './WeekStrip';
import { bugunSart } from '../../ortak/bosgun';
import { cogul, iki } from '../../ortak/dil';

/** Yanında yürüyenlerin resimleri. Bugün işaretleyenin çevresi yanar */
function Mates({ chain, group, week, today, onPress }: { chain: Chain; group: Group; week: Day; today: Day; onPress: () => void }) {
  const one = group.mates.length === 1 ? group.mates[0] : null;
  const line = isWaiting(chain, today) ? '' : one ? friendLine(one.chain, week, today) : startsLine(chain, group, week) || groupSay(chain, { ad: '', resim: '' }, group, week, today);
  return (
    <Press to={0.92} hitSlop={{ top: 8, bottom: 8, left: 4, right: 6 }} accessibilityRole="button" accessibilityLabel={iki(`${one ? one.ad : `${group.mates.length + 1} kişi birlikte`}${line && `: ${line}`}. Birlikte ekranını aç`, `${one ? one.ad : `${group.mates.length + 1} people together`}${line && `: ${line}`}. Open the Together screen`)} onPress={onPress} style={{ flexDirection: 'row', minHeight: 32, alignItems: 'center' }}>
      {group.mates.map((m, i) => (
        <View key={m.uid} style={{ marginLeft: i ? -7 : 0, padding: 2, borderRadius: 17, borderWidth: 2.5, borderColor: m.chain.days[toISO(today)] ? color.dolgu : color.white, backgroundColor: color.white }}><Avatar pic={m.resim} size={23} /></View>
      ))}
    </Press>
  );
}

/** big: öne çıkan zincir, büyük halkasıyla. row: ötekiler, birer satır, günleri dokununca açılır. card: geçen haftalarda her zincirin günleri açık durur */
export type CardLook = 'big' | 'row' | 'card';
type Props = { chain: Chain; look: CardLook; /** Ekrana gelindiğinde bugün zaten yapılmıştı: altındaki sözler durmaz. Ekrandayken yapılanınkiler yerinde kalır ki alttaki satırlar kaymasın */ tidy?: boolean; /** Bilgisayarda satırda da ok durur: zincir yanda açılır */ arrow?: boolean; /** Zincire bağlı yan uygulama: düğme oradaki işi açar */ sister?: Sister; /** Haftan'da yazılan cümleler */ weekLines: Record<string, string>; /** Son dokunulan zincir */ last: boolean; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Uygulamada daha hiçbir gün işaretlenmedi ve en üstteki kutu bu: altında nasıl işaretleneceği yazar */ first: boolean; group: Group | null; /** Çağrı gitti, katılan yok */ invited: boolean; onSeen: () => void; onDay: (day: Day) => void; /** Tatil ya da izin gününe dokunuldu */ onOff: (day: Day) => void; onFriend: () => void; onNote: () => void; /** Bırakma zincirinde: canı çekti */ onUrge: () => void; onOpen: () => void };
/** Bugün ekranında bir zincir. Sırası gelen büyük halkası, yedi günü ve tam boy düğmesiyle durur, ötekiler satırdır: halkası, adı, kalanı ve düğmesi.
 * Satıra dokununca günleri açılır. Zincirin içine ada değil oka dokununca girilir */
export function ChainCard({ chain, look, tidy, arrow, sister, weekLines, last, week, today, width, on, fresh, first, group, invited, onSeen, onDay, onOff, onFriend, onNote, onUrge, onOpen }: Props) {
  const past = today >= week + 7 * DAY;
  const doneWidth = useDoneWidth();
  const { scale } = useLook();
  const big = look === 'big';
  const row = look === 'row';
  const hero = width < 300 ? 104 : width < 330 ? 120 : 136;
  const gap = width < 300 ? 14 : 20;
  // Satırda ada yer kalmıyorsa (320'lik telefon, büyük yazı) düğme alt satıra iner
  const tight = row && width - 68 - doneWidth - 10 < 112 * scale;
  const done = !!chain.days[toISO(today)];
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  // Bugün iş günü değil ve işaretlenmemiş: düğmenin yerinde nedeni yazar
  const off = done || past ? null : offOf(chain, today);
  // İşaretlenince addan sonraki yazı kısa süre sevinir. Halka kapanıyorsa kutlama kendi ekranındadır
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
  // Arkadaşından ışın geldiyse kalan günün yerinde yazar, kapanan halkasını sarar
  const ray = rayLine(chain, group, week, today);
  const lit = !!ray && goal > 0 && n >= goal;
  // Adın altındaki satıra kalan yer: halka, ok ve varsa arkadaşların resimleri dışında. Uzun söz sığmazsa kısası yazar, ikinci satıra inmez
  const lineRoom = width - (big ? hero + gap : 68) - (row ? (tight ? 0 : doneWidth + 10) : big ? 0 : 40) - (big ? 0 : group ? 40 + (group.mates.length - 1) * 25 : invited ? 40 : 0);
  const status = cheer.on ? iki(`Oldu! ${n >= goal ? 'Bir gün daha' : slips(chain, week, today) ? `Bu hafta ${n} gün` : `${goal - n} gün kaldı`}`, `Nice! ${n >= goal ? 'One more day' : slips(chain, week, today) ? `${cogul(n, 'day')} this week` : `${cogul(goal - n, 'day')} to go`}`) : ray || sized((short) => weekLine(chain, week, today, first, short), lineRoom);
  // Kendine bıraktığın satır bugün yapılana kadar durur
  const { [toISO(today)]: _today, ...before } = chain.days;
  const own = past || (done && tidy) ? '' : lineFor({ ...chain, days: before }, today);
  // Halka bu hafta artık kapanamıyorsa kendi sözü geri gelir
  const word = !own && !(done && tidy) && !past && !chain.archived && !isWaiting(chain, today) && !offOf(chain, today) && slips(chain, week, today) ? ownWord(chain, today, weekLines) : null;
  const left = done && !past ? chain.next[toISO(today)] : '';
  // Az önce işaretlendiyse yarına satır bırakılabilir. Yalnızca son işaretlenende ve o an sorulur
  const ask = last && !past && done && cheer.key > 0 && !cheer.on && !chain.next[toISO(today)] && endOf(chain) > today + DAY;
  // Sonradan eklenen zincir bir kez parlar
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const settled = !past && !!chain.oturdu && !chain.archived && !isWaiting(chain, today);
  // Satırın günleri kapalı gelir
  const [open, setOpen] = useState(false);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(glow.value, [0, 1], [`${shades.tint}00`, shades.tint]) }));
  // Başlamamış ya da bitmiş zincir bugünden bir şey istemez
  const asks = !past && !chain.archived && !isWaiting(chain, today) && endOf(chain) > today;
  // Oturan zincirde düğme yoktur, pazarları sorulur. Günü noktasından yine işaretlenir
  const daily = asks && (!settled || done);
  // Tatil ve izin başlamamış zincirde de düğmenin yerinde yazar
  const says = asks || (!past && !chain.archived && isWaiting(chain, today));
  const work = workOf(sister);
  const must = bugunSart();
  // Öne çıkan kutunun başlığı neden orada durduğunu söyler, altındaki satır aynı sözü yinelemez
  const closes = goal > 0 && n + 1 === goal;
  const why = done ? didToday(chain) : status.startsWith(must) ? must : asks && !off && closes ? (chain.quit ? iki('Bugün direnirsen halka kapanır', 'Resist today and the ring closes') : iki('Bugün yaparsan halka kapanır', 'Do it today and the ring closes')) : asks && !off && !settled ? iki('Sıradaki', 'Up next') : '';
  const line = big && status.startsWith(must) ? (n ? iki(`${n} gün oldu, ${goal - n} kaldı`, `${cogul(n, 'day')} done, ${goal - n} to go`) : iki(`${goal - n} gün kaldı`, `${cogul(goal - n, 'day')} to go`)) : status;
  // Satırda arkadaşların resimleri varken uzun söz sığmaz: kalan tek sayıyla yazar
  const brief = !row || !group || ray ? line : sized((short) => (!short ? line : cheer.on ? iki('Oldu!', 'Nice!') : line.startsWith(must) ? must : !asks || off ? line : n >= goal ? iki('Kapandı', 'Closed') : iki(`${goal - n} kaldı`, `${goal - n} to go`)), lineRoom);
  const loud = (t: string) => t.startsWith(iki('Oldu', 'Nice')) || t === iki('Halka kapandı', 'Ring closed') || t === iki('Kapandı', 'Closed') || t === ray;
  // Yarına satır, kalan günün yerinde sorulur: kutu uzamaz, alttaki düğmeler parmağın altından kaymaz
  const says1 = ask ? (
    <Enter><Press accessibilityRole="button" accessibilityLabel={iki(`${chain.name}: yarına bir satır bırak`, `${chain.name}: leave a line for tomorrow`)} hitSlop={{ top: 6, bottom: 12, left: 8, right: 8 }} onPress={onNote} style={{ alignSelf: 'flex-start' }}>
      <Txt kind="note" numberOfLines={1} style={{ fontFamily: font.heavy, color: color.ink, textDecorationLine: 'underline' }}>{sized((short) => (short && row && group ? iki('Yarına satır', 'For tomorrow') : iki('Yarına bir satır bırak', 'A line for tomorrow')), lineRoom)}</Txt>
    </Press></Enter>
  ) : (
    <View accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}><Swap value={brief}>{(t) => (t.startsWith(must) ? <Txt kind="note" numberOfLines={big ? 2 : 1}><Txt kind="note" style={{ fontFamily: font.heavy, color: color.own }}>{must}</Txt>{t.slice(must.length)}</Txt> : <Txt kind="note" numberOfLines={big ? 2 : 1} style={loud(t) && { fontFamily: font.heavy, color: color.ink }}>{t}</Txt>)}</Swap></View>
  );
  const size = big ? hero : 54;
  const ring = (
    <View accessible accessibilityRole="image" accessibilityLabel={iki(`Haftanın halkası: ${!goal ? 'bu hafta dinleniyor' : n >= goal ? 'kapandı' : `${goal} günün ${n} tanesi oldu`}`, `The week’s ring: ${!goal ? 'resting this week' : n >= goal ? 'closed' : `${n} of ${cogul(goal, 'day')} done`}`)} style={{ width: size, height: size }}>
      {lit && <Svg width={size * 1.5} height={size * 1.5} style={{ position: 'absolute', left: -size * 0.25, top: -size * 0.25 }}><Rays cx={size * 0.75} cy={size * 0.75} r={size * 0.46} /></Svg>}
      <Ring size={size} n={n} goal={goal} next={nextIn(chain, week, today)} past={past && n < goal} />
    </View>
  );
  const mates = group ? <Mates chain={chain} group={group} week={week} today={today} onPress={onFriend} /> : invited && <Press hitSlop={8} accessibilityRole="button" accessibilityLabel={iki('Arkadaşın bekleniyor. Çağrıyı aç', 'Waiting for your friend. Open the invitation')} onPress={onFriend}><EmptySeat size={32} /></Press>;
  const go = <IconButton icon="next" tint={color.mute} label={iki(`${chain.name} zincirine git`, `Go to the ${chain.name} chain`)} onPress={onOpen} style={{ width: 44, height: 44, marginRight: -13 }} />;
  const week7 = <WeekStrip chain={chain} week={week} today={today} onToggle={chain.archived ? undefined : onDay} onOff={chain.archived ? undefined : onOff} />;
  const button = says && off ? <OffWord kind={off} width={doneWidth} /> : daily && !off && <DoneButton chain={chain} done={done} work={work} onPress={() => onDay(today)} />;
  const more = (
    <>
      {first && asks && !off && !done && (
        <Txt style={{ marginTop: 14, color: color.soft }}>{work ? iki(`${work.title}, ${work.app} uygulamasını açar. Orada bitirince gün kendiliğinden işaretlenir, halkaya bir parça eklenir.`, `${work.title} opens ${work.app}. When you finish there, the day is marked and the ring gets a piece.`) : chain.quit ? iki('Direndiğin günün sonunda Direndim’e dokun: günün noktası yanar, halkaya bir parça eklenir.', 'At the end of a day you resisted, tap I resisted: the day’s dot lights up and the ring gets a piece.') : iki('Yaptığın gün Yaptım’a dokun: günün noktası yanar, halkaya bir parça eklenir.', 'On a day you do it, tap I did it: the day’s dot lights up and the ring gets a piece.')}</Txt>
      )}
      {!!own && <Txt numberOfLines={3} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 24, color: color.own, marginTop: big ? 14 : 6 }}>{own}</Txt>}
      {!!word && (
        <View accessible style={{ marginTop: big ? 14 : 7 }}>
          <Txt numberOfLines={3} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 24, color: color.own }}>“{word.text}”</Txt>
          <Txt kind="note">{word.from}</Txt>
        </View>
      )}
      {!!left && (
        <Press accessibilityRole="button" accessibilityLabel={iki(`${chain.name}, yarına bıraktığın satır: ${left}. Değiştir`, `${chain.name}, your line for tomorrow: ${left}. Change it`)} onPress={onNote} hitSlop={{ top: 4, bottom: 6 }} style={{ alignSelf: 'flex-start', marginTop: big ? 12 : 6 }}>
          <Enter y={6}><Txt kind="note" numberOfLines={2}>{iki(`Yarına: ${left}`, `For tomorrow: ${left}`)}</Txt></Enter>
        </Press>
      )}
      {chain.quit && asks && !off && (!tidy || !done || open) && <Button small look="text" title={iki('Canım çekti', 'I have a craving')} accessibilityLabel={iki(`${chain.name}: canım çekti`, `${chain.name}: I have a craving`)} onPress={onUrge} style={{ alignSelf: big ? 'center' : 'flex-start', marginLeft: big ? 0 : 60, marginTop: big ? 8 : 0, marginBottom: big ? -10 : -8 }} />}
    </>
  );
  const shine = <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { marginHorizontal: -12, borderRadius: 24 }, back]} />;

  if (big) {
    const room = width - hero - gap;
    return (
      <View style={{ paddingBottom: 26 }}>
        {shine}
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
          <View style={{ flex: 1 }}>{!!why && <Swap value={why}>{(t) => <Txt numberOfLines={1} style={{ fontSize: 18, lineHeight: 24, color: color.own }}>{t}</Txt>}</Swap>}</View>
          {go}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap, marginTop: 4 }}>
          {ring}
          <View style={{ flex: 1, gap: 4 }}>
            <Txt accessibilityRole="header" numberOfLines={3} style={[{ fontFamily: font.heavy, letterSpacing: -0.5 }, fit(chain.name, room, 32, chain.name.length > 14 ? (chain.name.length > 24 ? 3 : 2) : 1)]}>{chain.name}</Txt>
            {says1}
            {mates && <View style={{ flexDirection: 'row', marginTop: 4, marginLeft: -4 }}>{mates}</View>}
          </View>
        </View>
        <View style={{ marginTop: 18, marginBottom: 14, marginHorizontal: -10 }}>{week7}</View>
        {says && off ? <OffWord big kind={off} /> : daily && !off && <DoneButton big chain={chain} done={done} work={work} onPress={() => onDay(today)} />}
        {more}
      </View>
    );
  }
  if (row)
    return (
      <View style={{ paddingVertical: 17, borderTopWidth: 1, borderColor: color.line }}>
        {(fresh || on) && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { marginHorizontal: -12, borderRadius: 24 }, on && { backgroundColor: color.kutu }]} />}
        {shine}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {ring}
          <View style={{ flex: 1, minHeight: 54, justifyContent: 'center' }}>
            <Press to={0.99} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${chain.name}, ${status}. ${open ? iki('Günlerini kapat', 'Hide its days') : iki('Günlerini göster', 'Show its days')}`} onPress={() => setOpen(!open)} style={{ minHeight: mates || ask ? 25 : 54, justifyContent: 'center' }}>
              <Txt numberOfLines={open ? 3 : 1} style={{ fontFamily: font.heavy, fontSize: 20, lineHeight: 25 }}>{chain.name}</Txt>
              {!mates && !ask && says1}
            </Press>
            {!mates && ask && says1}
            {mates && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: -4 }}>{mates}{!ray && says1}</View>}
            {mates && !!ray && says1}
          </View>
          {!tight && button}
          {arrow && go}
        </View>
        {tight && !!button && <View style={{ marginTop: says && off ? 0 : 10, alignItems: says && off ? 'flex-start' : undefined, marginLeft: says && off ? 68 : 0 }}>{says && off ? <OffWord kind={off} /> : <DoneButton wide chain={chain} done={done} work={work} onPress={() => onDay(today)} />}</View>}
        <Tuck open={open} tall={STRIP + 12 + (arrow ? 0 : 44)}>
          <View style={{ marginTop: 12, marginHorizontal: -10 }}>{week7}</View>
          {!arrow && <Button small look="text" icon="next" iconAfter title={iki('Zincire git', 'Go to the chain')} accessibilityLabel={iki(`${chain.name} zincirine git`, `Go to the ${chain.name} chain`)} onPress={onOpen} style={{ alignSelf: 'flex-end', marginRight: -8 }} />}
        </Tuck>
        {more}
      </View>
    );
  return (
    <View style={{ paddingVertical: 16, borderTopWidth: 1, borderColor: color.line }}>
      {on && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { marginHorizontal: -12, borderRadius: 24, backgroundColor: color.kutu }]} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {ring}
        <View style={{ flex: 1, minHeight: 54, justifyContent: 'center' }}>
          <Txt accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 20, lineHeight: 25 }}>{chain.name}</Txt>
          {says1}
        </View>
        {go}
      </View>
      <View style={{ marginTop: 10, marginHorizontal: -10 }}>{week7}</View>
    </View>
  );
}
