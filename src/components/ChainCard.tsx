import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { bandsOf } from '@/lib/bands';
import { DAY, Day, dateOf, daysShort, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, didToday, endOf, goalOf, nextIn, isWaiting, lineFor, mustParts, needsAll, slips, weekLine } from '@/lib/chains';
import { offOf, worksIn } from '@/lib/workdays';
import { hueOf } from '@/lib/hue';
import { useLook, useShades } from '@/lib/look';
import { ownWord } from '@/lib/ownWord';
import { scribbled } from '@/lib/pencil';
import type { Sister } from '@/lib/sisters';
import { friendLine, type Group, groupSay, rayLine, startsLine } from '@/lib/together';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Box } from './Box';
import { Burst } from './Burst';
import { DONE_WIDTH, DoneButton, useDoneWidth, workOf } from './DoneButton';
import { EmptySeat } from './Duo';
import { Enter, Press, Swap, Tuck } from './motion';
import { OffBand, OffWord } from './OffBand';
import { Rays } from './Rays';
import { Fresh, RingShape } from './Ring';
import { Button, Icon, IconButton, sized, Txt } from './ui';
import { bugunSart } from '../../ortak/bosgun';
import { cogul, iki } from '../../ortak/dil';

/** Kutunun iç boşluğu */
const PAD = 12;
const GAP = 8;
const NAME = 17;
const TALL = 34;
/** Günler bundan dar kalacaksa düğme alt satıra iner (320'lik telefon ya da büyük yazıyla 360), bundan geniş açılmaz */
const NARROW = 25;
const NARROW_BIG = 29;
const WIDE = 46;
const radius = (cell: number, now: boolean) => Math.min(13.8, cell * 0.39) + (now ? 1.2 : 0);

/** Yanında yürüyenlerin resimleri. Bugün işaretleyenin çevresinde koyu çizgi vardır: turuncu yalnızca sıradaki parçadır */
function Mates({ chain, group, week, today, onPress }: { chain: Chain; group: Group; week: Day; today: Day; onPress: () => void }) {
  const one = group.mates.length === 1 ? group.mates[0] : null;
  const line = isWaiting(chain, today) ? '' : one ? friendLine(one.chain, week, today) : startsLine(chain, group, week) || groupSay(chain, { ad: '', resim: '' }, group, week, today);
  return (
    <Press to={0.92} hitSlop={{ top: 8, bottom: 8, left: 4, right: 6 }} accessibilityRole="button" accessibilityLabel={iki(`${one ? one.ad : `${group.mates.length + 1} kişi birlikte`}${line && `: ${line}`}. Birlikte ekranını aç`, `${one ? one.ad : `${group.mates.length + 1} people together`}${line && `: ${line}`}. Open the Together screen`)} onPress={onPress} style={{ flexDirection: 'row', minHeight: 30, alignItems: 'center' }}>
      {group.mates.map((m, i) => (
        <View key={m.uid} style={{ marginLeft: i ? -7 : 0, padding: 2, borderRadius: 16, borderWidth: 2.5, borderColor: m.chain.days[toISO(today)] ? color.ink : color.kutu, backgroundColor: color.kutu }}><Avatar pic={m.resim} size={21} /></View>
      ))}
    </Press>
  );
}

/** Tek gün: adı üstte, tarihi içinde. Boş, işaretli, gelecek ya da zincirin dışında */
function Spot({ name, day, today, cell, marked, inside, need, locked, seed, label, onPress }: { name: string; /** Halka için bu gün de gerek */ need: boolean; /** Bitirilen zincirin günü değişmez */ locked: boolean; day: Day; today: Day; cell: number; marked: boolean; /** Zincirin ömrü içinde */ inside: boolean; seed: number; label: string; onPress: () => void }) {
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
    <Press to={0.88} disabled={off} accessibilityRole="checkbox" accessibilityState={{ checked: marked, disabled: off }} accessibilityLabel={label} onPress={onPress} style={{ width: cell, height: NAME + TALL }}>
      <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ textAlign: 'center', fontFamily: now ? font.heavy : font.regular, fontSize: cell < 32 ? 11.5 : 12, lineHeight: NAME, color: now ? color.ink : color.mute }}>{name}</Txt>
      <View style={{ width: cell, height: TALL }}>
        {now && fresh > 0 && <Burst key={fresh} cx={c} cy={y} r={r} delay={380} />}
        <Svg width={cell} height={TALL}>
          {!inside ? (
            <Circle cx={c} cy={y} r={2.6} fill={color.faint} />
          ) : (
            <>
              <Circle cx={c} cy={y} r={r} fill={marked ? color.dolgu : color.kutu} stroke={marked || now || need ? color.ink : color.faint} strokeWidth={now ? 2.6 : marked || need ? 2 : 1.6} />
              {marked && (fresh ? <Fresh key={fresh} stroke={{ ...art, width: 2, color: 'hatch' }} duration={420} /> : <Path d={art.d} fill="none" stroke={color.hatch} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />)}
              {marked && now && <Path transform={`translate(${c - 9.6} ${y - 9.6}) scale(0.8)`} d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.on} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />}
            </>
          )}
        </Svg>
        {inside && !(marked && now) && <Text allowFontScaling={false} style={{ position: 'absolute', left: 0, right: 0, top: 0, lineHeight: TALL, textAlign: 'center', fontFamily: font.heavy, fontSize: Math.min(13.5, r * 0.92), color: marked ? color.on : day > today && !need ? color.mute : color.ink }}>{dateOf(day)}</Text>}
      </View>
    </Press>
  );
}

/** big: öne çıkan zincir, büyük kutuda. row: ötekiler, tek kutunun içinde birer satır, günleri dokununca açılır. card: geçen haftalarda her zincir kendi kutusunda */
export type CardLook = 'big' | 'row' | 'card';
type Props = { chain: Chain; look: CardLook; /** Satırda: ilk satırın üstünde çizgi yoktur */ top?: boolean; /** Ekrana gelindiğinde bugün zaten yapılmıştı: altındaki sözler durmaz. Ekrandayken yapılanınkiler yerinde kalır ki alttaki satırlar kaymasın */ tidy?: boolean; /** Bilgisayarda satırda da ok durur: zincir yanda açılır */ arrow?: boolean; /** Zincire bağlı yan uygulama: kutu onun renginde durur, düğme oradaki işi açar */ sister?: Sister; /** Haftan'da yazılan cümleler */ weekLines: Record<string, string>; /** Son dokunulan zincir */ last: boolean; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Uygulamada daha hiçbir gün işaretlenmedi ve en üstteki kutu bu: altında nasıl işaretleneceği yazar */ first: boolean; group: Group | null; /** Çağrı gitti, katılan yok */ invited: boolean; onSeen: () => void; onDay: (day: Day) => void; /** Tatil ya da izin gününe dokunuldu */ onOff: (day: Day) => void; onFriend: () => void; onNote: () => void; /** Bırakma zincirinde: canı çekti */ onUrge: () => void; onOpen: () => void };
/** Bugün ekranında bir zincir. Sırası gelen büyük kutuda yedi günü ve tam boy düğmesiyle durur, ötekiler satırdır: halkası, adı, kalanı ve düğmesi.
 * Satıra dokununca günleri açılır. Zincirin içine ada değil oka dokununca girilir */
export function ChainCard({ chain, look, top, tidy, arrow, sister, weekLines, last, week, today, width, on, fresh, first, group, invited, onSeen, onDay, onOff, onFriend, onNote, onUrge, onOpen }: Props) {
  const shades = useShades();
  const past = today >= week + 7 * DAY;
  // Düğmenin yeri, düğmesi olmayan zincirde de boş durur ki günler bütün kutularda alt alta gelsin. Geçen haftada düğme yoktur
  const doneWidth = useDoneWidth();
  const big = look === 'big';
  const row = look === 'row';
  const inner = width - (big ? 16 : row ? 14 : PAD) * 2 - 4;
  const beside = (inner - doneWidth - GAP) / 7;
  const under = beside < (doneWidth > DONE_WIDTH ? NARROW_BIG : NARROW);
  const cell = big || row ? inner / 7 : Math.min(WIDE, past || under ? inner / 7 : beside);
  // Satırda ada yer kalmıyorsa (320'lik telefon, büyük yazı) düğme alt satıra iner
  const tight = row && inner - 54 - doneWidth - 8 < 118 * useLook().scale;
  const done = !!chain.days[toISO(today)];
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  const workdays = worksIn(chain, week);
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
  const lineRoom = inner - (big ? 58 : 46) - (row ? (tight ? 0 : doneWidth + 8) : 28) - 8 - (group ? 38 + (group.mates.length - 1) * 23 : invited ? 40 : 0) - 8;
  const all = !past && needsAll(chain, week, today);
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
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(glow.value, [0, 1], [`${shades.sand}00`, shades.sand]) }), [shades]);
  const from = toDay(chain.start);
  // Başlamamış ya da bitmiş zincir bugünden bir şey istemez
  const asks = !past && !chain.archived && !isWaiting(chain, today) && endOf(chain) > today;
  // Oturan zincirde düğme yoktur, pazarları sorulur. Günü yuvarlağından yine işaretlenir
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
  const ringSize = big ? 56 : 46;
  const ring = (
    <View accessible accessibilityRole="image" accessibilityLabel={iki(`Haftanın halkası: ${!goal ? 'bu hafta dinleniyor' : n >= goal ? 'kapandı' : `${goal} günün ${n} tanesi oldu`}`, `The week’s ring: ${!goal ? 'resting this week' : n >= goal ? 'closed' : `${n} of ${cogul(goal, 'day')} done`}`)} style={{ marginLeft: -2, marginTop: big ? 0 : -3 }}>
      <Svg width={ringSize} height={ringSize} viewBox={lit ? '1 5 62 62' : '4 3 56 56'}>{lit && <Rays cx={32} cy={36} r={20} />}<RingShape bare cx={32} cy={36} r={20} n={n} goal={goal} days={daysIn(chain, week)} next={nextIn(chain, week, today)} seed={goal + 3} /></Svg>
    </View>
  );
  const mates = group ? <Mates chain={chain} group={group} week={week} today={today} onPress={onFriend} /> : invited && <Press hitSlop={8} accessibilityRole="button" accessibilityLabel={iki('Arkadaşın bekleniyor. Çağrıyı aç', 'Waiting for your friend. Open the invitation')} onPress={onFriend}><EmptySeat size={32} /></Press>;
  const go = <IconButton icon="next" label={iki(`${chain.name} zincirine git`, `Go to the ${chain.name} chain`)} onPress={onOpen} style={{ width: 40, height: 44, marginLeft: -6, marginRight: -6 }} />;
  const week7 = (
        <View accessibilityRole="none" style={{ flexDirection: 'row' }}>
          {workdays && bandsOf(chain, week).map((b) => <OffBand key={`s${b.i}`} band={b} left={b.i * cell + 1.5} width={b.n * cell - 3} top={NAME + TALL / 2 - 13.5} height={27} />)}
          {daysShort().map((short, i) => {
            const day = week + i * DAY;
            const marked = !!chain.days[toISO(day)];
            const inside = day >= from && day < endOf(chain);
            // Zincir daha başlamadıysa da tatil ve izin kendi adıyla yazar
            const no = workdays && day < endOf(chain) && !marked ? offOf(chain, day) : null;
            // Hafta sonunun yeri boş durur ki günler öteki kutularla alt alta gelsin
            if (no === 'hafta' || (workdays && !inside && !marked && i > 4)) return <View key={day} style={{ width: cell, height: NAME + TALL }} />;
            if (no) return (
              <Press key={day} to={0.94} disabled={chain.archived} accessibilityRole="button" accessibilityLabel={`${chain.name}, ${formatDayLong(day)}, ${no === 'izin' ? iki('izinlisin', 'day off') : iki('resmi tatil', 'public holiday')}`} onPress={() => onOff(day)} style={{ width: cell, height: NAME + TALL }}>
                <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ textAlign: 'center', fontFamily: day === today ? font.heavy : font.regular, fontSize: cell < 32 ? 11.5 : 12, lineHeight: NAME, color: day === today ? color.ink : color.mute }}>{day === today && cell >= 42 ? iki('Bugün', 'Today') : short}</Txt>
              </Press>
            );
            return <Spot key={day} name={day === today && cell >= 42 ? iki('Bugün', 'Today') : short} day={day} today={today} cell={cell} marked={marked} inside={inside || marked} need={all && day > today && !marked} locked={chain.archived} seed={i + chain.id.charCodeAt(chain.id.length - 1)} label={`${chain.name}, ${formatDayLong(day)}${day === today ? iki(', bugün', ', today') : !inside ? iki(', zincirde değil', ', not in the chain') : day > today ? iki(', henüz gelmedi', ', not here yet') : ''}`} onPress={() => onDay(day)} />;
          })}
        </View>
  );
  const button = says && off ? <OffWord kind={off} width={doneWidth} /> : daily && !off && <DoneButton chain={chain} done={done} work={work} onPress={() => onDay(today)} />;
  const more = (
    <>
      {first && asks && !off && !done && (
        <View style={{ marginTop: 9, paddingTop: 9, borderTopWidth: 1, borderColor: color.line }}>
          <Txt style={{ fontSize: 15, lineHeight: 21 }}>{work ? iki(`Bu kutu, bu haftan. ${work.title}, ${work.app} uygulamasını açar; orada bitirince gün kendiliğinden işaretlenir. Günün yuvarlağına dokunup kendin de işaretleyebilirsin.`, `This box is your week. ${work.title} opens ${work.app}, and the day is marked when you finish there. You can also mark it yourself by tapping the day’s circle.`) : chain.quit ? iki('Bu kutu, bu haftan. Direndiğin günün sonunda Direndim’e dokun: günün yuvarlağı dolar, halkaya bir parça eklenir.', 'This box is your week. At the end of a day you resisted, tap I resisted: the day’s circle fills and the ring gets a piece.') : iki('Bu kutu, bu haftan. Yaptığın gün Yaptım’a dokun: günün yuvarlağı dolar, halkaya bir parça eklenir.', 'This box is your week. On a day you do it, tap I did it: the day’s circle fills and the ring gets a piece.')}</Txt>
        </View>
      )}
      {!!own && <Txt numberOfLines={3} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: color.own, marginTop: 6 }}>{own}</Txt>}
      {!!word && (
        <View accessible style={{ marginTop: 7 }}>
          <Txt numberOfLines={3} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: color.own }}>“{word.text}”</Txt>
          <Txt kind="note" style={{ fontSize: 13, lineHeight: 18 }}>{word.from}</Txt>
        </View>
      )}
      {!!left && (
        <Press accessibilityRole="button" accessibilityLabel={iki(`${chain.name}, yarına bıraktığın satır: ${left}. Değiştir`, `${chain.name}, your line for tomorrow: ${left}. Change it`)} onPress={onNote} hitSlop={{ top: 4, bottom: 6 }} style={{ alignSelf: 'flex-start', marginTop: 6 }}>
          <Enter y={6}><Txt kind="note" numberOfLines={2}>{iki(`Yarına: ${left}`, `For tomorrow: ${left}`)}</Txt></Enter>
        </Press>
      )}
      {chain.quit && asks && !off && (!tidy || !done || open) && <Button small look="text" title={iki('Canım çekti', 'I have a craving')} icon="dalga" accessibilityLabel={iki(`${chain.name}: canım çekti`, `${chain.name}: I have a craving`)} onPress={onUrge} style={{ alignSelf: big ? 'center' : 'flex-start', marginLeft: big ? 0 : -8, marginTop: big ? 6 : 1, marginBottom: big ? -8 : -3 }} />}
    </>
  );
  const shine = <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, back]} />;
  const hue = hueOf(sister?.id);
  const tinted = (card: ReactNode) => (hue ? <View style={hue}>{card}</View> : card);

  if (big)
    return tinted(
      <Box style={{ paddingHorizontal: 16, paddingTop: 13, paddingBottom: 16, marginTop: 9, borderRadius: 28, borderWidth: 2.5, borderColor: color.ink, backgroundColor: sister ? color[sister.id] : color.sand }}>
        {!!why && <Swap value={why}>{(t) => <Txt kind="label" style={{ fontSize: 14.5, lineHeight: 20, marginBottom: 4, color: sister ? color.ink : color.own }}>{t}</Txt>}</Swap>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {ring}
          <View style={{ flex: 1, minHeight: 46, justifyContent: 'center' }}>
            <Txt accessibilityRole="header" numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 22, lineHeight: 27 }}>{chain.name}</Txt>
            {says1}
          </View>
          {mates}
          {go}
        </View>
        <View style={{ marginTop: 8, marginBottom: 10 }}>{week7}</View>
        {says && off ? <View style={{ alignItems: 'center' }}><OffWord kind={off} width={doneWidth * 1.4} /></View> : daily && !off && <DoneButton big chain={chain} done={done} work={work} onPress={() => onDay(today)} />}
        {more}
      </Box>,
    );
  if (row)
    return tinted(
      <View style={{ paddingHorizontal: 14, paddingTop: 9, paddingBottom: 9, borderTopWidth: top ? 0 : 1, borderColor: color.line, backgroundColor: on ? color.sand : undefined }}>
        {shine}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {ring}
          <View style={{ flex: 1, minHeight: 46, justifyContent: 'center' }}>
            <Press to={0.99} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${chain.name}, ${status}. ${open ? iki('Günlerini kapat', 'Hide its days') : iki('Günlerini göster', 'Show its days')}`} onPress={() => setOpen(!open)} style={{ minHeight: mates || ask ? 22 : 46, justifyContent: 'center' }}>
              <Txt numberOfLines={open ? 3 : 1} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 22 }}>{chain.name}</Txt>
              {!mates && !ask && says1}
            </Press>
            {!mates && ask && says1}
            {mates && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: -3 }}>{mates}{!ray && says1}</View>}
            {mates && !!ray && says1}
          </View>
          {!tight && button}
          {arrow && go}
        </View>
        {tight && !!button && <View style={{ marginTop: says && off ? 0 : 6, alignItems: says && off ? 'flex-start' : undefined, marginLeft: says && off ? 52 : 0 }}>{says && off ? <OffWord kind={off} /> : <DoneButton wide chain={chain} done={done} work={work} onPress={() => onDay(today)} />}</View>}
        <Tuck open={open} tall={NAME + TALL + 8 + (arrow ? 0 : 40)}>
          <View style={{ marginTop: 8 }}>{week7}</View>
          {!arrow && <Button small look="text" icon="next" iconAfter title={iki('Zincire git', 'Go to the chain')} accessibilityLabel={iki(`${chain.name} zincirine git`, `Go to the ${chain.name} chain`)} onPress={onOpen} style={{ alignSelf: 'flex-end', marginRight: -6 }} />}
        </Tuck>
        {more}
      </View>,
    );
  return tinted(
    <Box style={[{ width, paddingHorizontal: PAD, paddingTop: 7, paddingBottom: 10, marginTop: 9, borderRadius: 24 }, on && { borderColor: color.ink }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {ring}
        <View style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
          <Txt accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17.5, lineHeight: 22 }}>{chain.name}</Txt>
          {says1}
        </View>
        {go}
      </View>
      <View style={{ marginTop: 3 }}>{week7}</View>
    </Box>,
  );
}
