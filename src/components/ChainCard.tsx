import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { bandsOf } from '@/lib/bands';
import { DAY, Day, dateOf, daysShort, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, didLabel, didToday, endOf, goalOf, nextIn, isWaiting, lineFor, mustParts, needsAll, slips, weekLine } from '@/lib/chains';
import { offOf, worksIn } from '@/lib/workdays';
import { hueOf } from '@/lib/hue';
import { useLook, useShades } from '@/lib/look';
import { ownWord } from '@/lib/ownWord';
import { scribbled } from '@/lib/pencil';
import type { Sister } from '@/lib/sisters';
import { friendLine, type Group, groupSay, rayLine, startsLine } from '@/lib/together';
import { restLeft } from '@/lib/touch';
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

type Props = { chain: Chain; /** Zincire bağlı yan uygulama: kutu onun renginde durur, düğme oradaki işi açar */ sister?: Sister; /** Haftan'da yazılan cümleler */ weekLines: Record<string, string>; /** Son dokunulan zincir */ last: boolean; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Uygulamada daha hiçbir gün işaretlenmedi ve en üstteki kutu bu: altında nasıl işaretleneceği yazar */ first: boolean; group: Group | null; /** Çağrı gitti, katılan yok */ invited: boolean; onSeen: () => void; onDay: (day: Day) => void; /** Tatil ya da izin gününe dokunuldu */ onOff: (day: Day) => void; onFriend: () => void; onNote: () => void; /** Bırakma zincirinde: canı çekti */ onUrge: () => void; onOpen: () => void };
/** Bugün ekranında bir zincir, kendi kutusunda: haftanın halkası, adı ve kalanı, yedi günü ve günlerin yanında düğmesi. Ok zincirin içini açar.
 * Bugün yapılan zincir tek satıra iner, adına dokununca günleri açılır. Oturan zincir de öyle durur */
export function ChainCard({ chain, sister, weekLines, last, week, today, width, on, fresh, first, group, invited, onSeen, onDay, onOff, onFriend, onNote, onUrge, onOpen }: Props) {
  const shades = useShades();
  const past = today >= week + 7 * DAY;
  // Düğmenin yeri, düğmesi olmayan zincirde de boş durur ki günler bütün kutularda alt alta gelsin. Geçen haftada düğme yoktur
  const doneWidth = useDoneWidth();
  const inner = width - PAD * 2 - 4;
  const beside = (inner - doneWidth - GAP) / 7;
  const under = beside < (doneWidth > DONE_WIDTH ? NARROW_BIG : NARROW);
  const cell = Math.min(WIDE, past || under ? inner / 7 : beside);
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
  const lineRoom = inner - 46 - 28 - 8 - (group ? 38 + (group.mates.length - 1) * 23 : invited ? 40 : 0) - 8;
  const all = !past && needsAll(chain, week, today);
  const status = cheer.on ? iki(`Oldu! ${n >= goal ? 'Bir gün daha' : slips(chain, week, today) ? `Bu hafta ${n} gün` : `${goal - n} gün kaldı`}`, `Nice! ${n >= goal ? 'One more day' : slips(chain, week, today) ? `${cogul(n, 'day')} this week` : `${cogul(goal - n, 'day')} to go`}`) : ray || sized((short) => weekLine(chain, week, today, first, short), lineRoom);
  // Kendine bıraktığın satır bugün yapılana kadar durur
  const own = done || past ? '' : lineFor(chain, today);
  // Halka bu hafta artık kapanamıyorsa kendi sözü geri gelir
  const word = !own && !done && !past && !chain.archived && !isWaiting(chain, today) && !offOf(chain, today) && slips(chain, week, today) ? ownWord(chain, today, weekLines) : null;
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
  // Bugün yapılan kutu, sevinç bitince ve parmak bir süredir ekranda değilken tek satıra iner. Arkadaştan ışın geldiyse açık durur
  const settled = !past && !!chain.oturdu && !chain.archived && !isWaiting(chain, today);
  const rest = (done && !past && !ray) || settled;
  const [open, setOpen] = useState(false);
  const [slim, setSlim] = useState(rest);
  if (!rest && slim) setSlim(false);
  useEffect(() => {
    if (!rest || slim || cheer.on) return;
    let t: ReturnType<typeof setTimeout>;
    const tuck = () => {
      const wait = restLeft();
      if (wait) t = setTimeout(tuck, wait);
      else setSlim(true);
    };
    t = setTimeout(tuck, 0);
    return () => clearTimeout(t);
  }, [rest, slim, cheer.on]);
  const small = rest && slim && !open;
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(glow.value, [0, 1], [`${shades.sand}00`, shades.sand]) }), [shades]);
  const from = toDay(chain.start);
  // Başlamamış ya da bitmiş zincir bugünden bir şey istemez
  const asks = !past && !chain.archived && !isWaiting(chain, today) && endOf(chain) > today;
  // Oturan zincirde düğme yoktur, pazarları sorulur. Günü yuvarlağından yine işaretlenir
  const daily = asks && (!settled || done);
  // Tatil ve izin başlamamış zincirde de düğmenin yerinde yazar
  const says = asks || (!past && !chain.archived && isWaiting(chain, today));
  const work = workOf(sister);
  const { scale } = useLook();
  // Yaptın yazısı ada yer kalmıyorsa yazmaz, tik durur
  const says2 = chain.name.length * 17.5 * 0.52 * scale + (26 + didLabel(chain).length * 7.9) * scale < inner - 46 - 28 - 24 - (group ? 38 + (group.mates.length - 1) * 23 : 0);
  const must = bugunSart();
  const card = (
    <Box style={[{ width, paddingHorizontal: PAD, paddingTop: 7, paddingBottom: 10, marginTop: 9, borderRadius: 24 }, on && { borderColor: color.ink }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, back]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View accessible accessibilityRole="image" accessibilityLabel={iki(`Haftanın halkası: ${!goal ? 'bu hafta dinleniyor' : n >= goal ? 'kapandı' : `${goal} günün ${n} tanesi oldu`}`, `The week’s ring: ${!goal ? 'resting this week' : n >= goal ? 'closed' : `${n} of ${cogul(goal, 'day')} done`}`)} style={{ marginLeft: -2, marginTop: -3 }}>
          <Svg width={46} height={46} viewBox={lit ? '1 5 62 62' : '4 3 56 56'}>{lit && <Rays cx={32} cy={36} r={20} />}<RingShape bare cx={32} cy={36} r={20} n={n} goal={goal} days={daysIn(chain, week)} next={nextIn(chain, week, today)} seed={goal + 3} /></Svg>
        </View>
        <Press to={0.99} disabled={!rest || !slim} accessibilityRole={rest && slim ? 'button' : 'text'} accessibilityState={rest && slim ? { expanded: open } : undefined} accessibilityLabel={rest && slim ? `${chain.name}, ${done ? didToday(chain) : status}. ${open ? iki('Günlerini kapat', 'Hide its days') : iki('Günlerini göster', 'Show its days')}` : undefined} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
          <Txt accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17.5, lineHeight: 22 }}>{chain.name}</Txt>
          <Tuck open={!small || !done} tall={20 * Math.min(scale, 1.2)}><View accessibilityLiveRegion="polite"><Swap value={status}>{(t) => (t.startsWith(must) ? <Txt kind="note"><Txt kind="note" style={{ fontFamily: font.heavy, color: color.own }}>{must}</Txt>{t.slice(must.length)}</Txt> : <Txt kind="note" style={(t.startsWith(iki('Oldu', 'Nice')) || t === iki('Halka kapandı', 'Ring closed') || t === ray) && { fontFamily: font.heavy, color: color.ink }}>{t}</Txt>)}</Swap></View></Tuck>
        </Press>
        {small && done && (
          <Enter><Press accessibilityRole="button" hitSlop={{ top: 8, bottom: 8 }} accessibilityLabel={iki(`${chain.name}: ${didToday(chain).toLocaleLowerCase('tr')}, günün sayfasını aç`, `${chain.name}: ${didToday(chain).toLowerCase()}, open the day’s page`)} onPress={() => onDay(today)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 }}>
            <Icon name="check" size={18} />
            {says2 && <Txt maxFontSizeMultiplier={1.12} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20 }}>{didLabel(chain)}</Txt>}
          </Press></Enter>
        )}
        {group ? <Mates chain={chain} group={group} week={week} today={today} onPress={onFriend} /> : invited && <Press hitSlop={8} accessibilityRole="button" accessibilityLabel={iki('Arkadaşın bekleniyor. Çağrıyı aç', 'Waiting for your friend. Open the invitation')} onPress={onFriend}><EmptySeat size={32} /></Press>}
        <IconButton icon="next" label={iki(`${chain.name} zincirine git`, `Go to the ${chain.name} chain`)} onPress={onOpen} style={{ width: 40, height: 44, marginLeft: -6, marginRight: -6 }} />
      </View>
      <Tuck open={!small} tall={NAME + TALL + 3 + (under ? 48 : 0)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 3 }}>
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
        {says && off && !under && <OffWord kind={off} width={doneWidth} />}
        {daily && !off && !under && <DoneButton chain={chain} done={done} work={work} onPress={() => onDay(today)} />}
      </View>
      {daily && !off && under && <DoneButton wide chain={chain} done={done} work={work} onPress={() => onDay(today)} style={{ marginTop: 8 }} />}
      </Tuck>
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
      {(ask || (chain.quit && asks && !off && !small)) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginHorizontal: -8, marginTop: 3, marginBottom: -7 }}>
          {chain.quit && asks && !off && !small && <Button small look="text" title={iki('Canım çekti', 'I have a craving')} icon="dalga" accessibilityLabel={iki(`${chain.name}: canım çekti`, `${chain.name}: I have a craving`)} onPress={onUrge} />}
          {ask && <Enter y={6}><Button small look="text" title={iki('Yarına bir satır bırak', 'Leave a line for tomorrow')} accessibilityLabel={iki(`${chain.name}: yarına bir satır bırak`, `${chain.name}: leave a line for tomorrow`)} onPress={onNote} /></Enter>}
        </View>
      )}
    </Box>
  );
  const hue = hueOf(sister?.id);
  return hue ? <View style={hue}>{card}</View> : card;
}
