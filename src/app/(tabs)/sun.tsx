import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Box } from '@/components/Box';
import { Fold } from '@/components/Fold';
import { Empty } from '@/components/Gone';
import { EDGE, TabHead } from '@/components/Head';
import { Press } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Turn } from '@/components/Turn';
import { Button, IconButton, Txt } from '@/components/ui';
import { WholeSun } from '@/components/YearSun';
import { chainYear, dateOf, type Day, formatWeek, mondayOf, toISO, weeksOfYear } from '@/lib/calendar';
import { allPages, closedCount, countIn, daysIn, goalOf, isClosed, nextIn, shownIn, totalOf, wholeSun } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { SPRING } from '@/lib/motion';
import { monthName, monthsOf } from '@/lib/month';
import { noteOf, SISTERS } from '@/lib/sisters';
import { useStage } from '@/lib/stage';
import { chainsIn, openYear, paperYears } from '@/lib/yearPage';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

/** Yılın her haftası bir ışın. Parmakla çevrilir, tepedeki işaretin altına gelen hafta altta açılır */
function TurnSun({ size, weeks, last, at, onAt }: { size: number; weeks: { week: Day; n: number }[]; /** Çevrilebilecek son hafta: bu hafta */ last: number; at: number; onAt: (i: number) => void }) {
  const still = useReducedMotion();
  const step = 360 / weeks.length;
  const angle = useSharedValue(-at * step);
  const [sent, setSent] = useState(at);
  // Oklarla ya da başka yıla geçince güneş de döner
  useEffect(() => {
    if (sent === at) return;
    setSent(at);
    angle.value = still ? -at * step : withSpring(-at * step, SPRING.glide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  const tell = (i: number) => {
    if (i === sent) return;
    setSent(i);
    onAt(i);
  };
  const near = (a: number) => {
    'worklet';
    return Math.max(0, Math.min(last, Math.round(-a / step)));
  };
  useAnimatedReaction(() => near(angle.value), (now, was) => {
    if (was !== null && now !== was) runOnJS(tell)(now);
  });
  const snap = (speed: number) => {
    const to = near(angle.value + speed * 160);
    angle.value = still ? -to * step : withSpring(-to * step, SPRING.glide);
  };
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  return (
    <View style={{ width: size, height: size + 8, alignSelf: 'center', paddingTop: 8 }}>
      <Turn c={size / 2} angle={angle} min={-last * step} max={0} snap={snap}>
        <Animated.View style={[{ width: size, height: size }, turned]}>
          <WholeSun size={size} weeks={weeks} now={weeks[at]?.week} />
        </Animated.View>
      </Turn>
      <Svg pointerEvents="none" width={22} height={14} style={{ position: 'absolute', top: 0, left: size / 2 - 11 }}>
        <Path d="M2 2H20L11 13Z" fill={color.ink} stroke={color.ink} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** Yıl: güneşin, seçilen haftan ve yıldan kalanlar */
export default function Year() {
  const { state, today, cloud } = useStore();
  const { width } = useStage();
  const { height } = useWindowDimensions();
  const { scale } = useLook();
  const current = mondayOf(today);
  const years = paperYears(state.chains, today);
  const [turned, setTurned] = useState<number | null>(null);
  const year = years.find((y) => y === turned) ?? openYear(state.chains, today) ?? chainYear(today);
  const every = useMemo(() => chainsIn(state.chains, year, today), [state.chains, year, today]);
  const sun = useMemo(() => wholeSun(every, year), [every, year]);
  // Gelecek haftaya çevrilmez. Yeni yılın ilk haftası gelmediyse ilk hafta durur
  const last = Math.max(0, sun.findLastIndex((w) => w.week <= current));
  const [picked, setPicked] = useState<Day | null>(null);
  const at = picked === null ? last : Math.max(0, sun.findIndex((w) => w.week === picked));
  const week = sun[at].week;
  const turnYear = (to: number) => { setPicked(null); setTurned(to); };
  const days = every.reduce((n, c) => n + totalOf(c, year).days, 0);
  const rings = every.reduce((n, c) => n + closedCount(c, year), 0);
  const list = every.filter((c) => shownIn(c, week));
  const closed = list.filter((c) => isClosed(c, week)).length;
  const key = toISO(week);
  const words = [...new Set([state.cumleler[key], ...list.map((c) => c.lines[key])].filter(Boolean))];
  const work = SISTERS.map((s) => ({ s, t: noteOf(cloud.sisters[s.id], 'haftalar', key) })).filter((x) => x.t);
  const old = state.chains.filter((c) => c.archived).length;
  const months = monthsOf(state.chains, today).filter((m) => Number(m.slice(0, 4)) === year);
  const lines = state.chains.reduce((n, c) => n + allPages(c).length, 0) + Object.keys(state.cumleler).length;
  const no = weeksOfYear(year).indexOf(week) + 1;
  const size = Math.round(Math.min(width - EDGE * 2, 360, Math.max(240, height * 0.42)));
  const head = (
    <TabHead title={String(year)} note={state.chains.length ? iki(`${days} gün, ${rings} halka`, `${cogul(days, 'day')}, ${cogul(rings, 'ring')}`) : undefined} room={years.length > 1 ? 96 : 0}>
      {years.length > 1 && <><IconButton icon="back" label={iki('Önceki yıl', 'Previous year')} disabled={years.indexOf(year) <= 0} onPress={() => turnYear(years[years.indexOf(year) - 1])} /><IconButton icon="next" label={iki('Sonraki yıl', 'Next year')} disabled={years.indexOf(year) >= years.length - 1} onPress={() => turnYear(years[years.indexOf(year) + 1])} /></>}
    </TabHead>
  );
  if (!every.length)
    return (
      <Screen>
        {head}
        <Empty title={iki('Güneşin ilk ışığını bekliyor', 'Your sun is waiting for its first ray')} body={iki('Her hafta bir ışın. İlk zincirini başlatınca yılın burada birikir.', 'Each week is a ray. Your year collects here once you start your first chain.')} />
      </Screen>
    );
  const date = week === current ? iki('Bu hafta', 'This week') : formatWeek(week);
  const sum = !list.length ? iki('Bu haftada süren zincirin yoktu', 'You had no chain running this week') : closed === list.length ? iki(closed > 1 ? 'Bütün halkaların kapandı' : 'Halkan kapandı', closed > 1 ? 'All your rings closed' : 'Your ring closed') : closed ? iki(`${list.length} halkanın ${closed} tanesi kapandı`, `${closed} of ${cogul(list.length, 'ring')} closed`) : week === current ? iki(`${list.length} halka açık`, `${cogul(list.length, 'ring')} open`) : iki('Halka kapanmadı', 'No ring closed');
  // Dört halka bir satıra sığar, fazlası alta iner. Dar ekranda ve büyük yazıda üçer durur ki adları okunsun
  const cell = Math.floor((width - EDGE * 2 - 4 - 20) / (width < 350 || scale > 1.1 ? 3 : 4));
  return (
    <Screen>
      {head}
      <View style={{ marginTop: 6, marginBottom: 12 }}>
        <TurnSun key={year} size={size} weeks={sun} last={last} at={at} onAt={(i) => setPicked(sun[i].week)} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 8 + size / 2 - 27, alignItems: 'center' }}>
          <View style={{ backgroundColor: color.sand, borderRadius: 24, minWidth: 66, height: 54, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}>
            <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 24, lineHeight: 27 }}>{no ? iki(`${no}.`, String(no)) : iki('Ön', 'Pre')}</Txt>
            <Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 12.5, lineHeight: 16 }}>{iki('hafta', 'week')}</Txt>
          </View>
        </View>
      </View>
      <Box style={{ paddingTop: 4, paddingBottom: 12, paddingHorizontal: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -6 }}>
          <IconButton icon="back" label={iki('Önceki hafta', 'Previous week')} disabled={at <= 0} onPress={() => setPicked(sun[at - 1].week)} />
          <View accessibilityLiveRegion="polite" style={{ flex: 1, alignItems: 'center' }}>
            <Txt kind="strong">{date}</Txt>
            <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center' }}>{sum}</Txt>
          </View>
          <IconButton icon="next" label={iki('Sonraki hafta', 'Next week')} disabled={at >= last} onPress={() => setPicked(sun[at + 1].week)} />
        </View>
        {list.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
            {list.map((c) => (
              <Press key={c.id} to={0.94} accessibilityRole="button" accessibilityLabel={iki(`${c.name}: ${goalOf(c, week) ? `${goalOf(c, week)} günün ${countIn(c, week)} tanesi oldu` : 'dinlendi'}. Zincire git`, `${c.name}: ${goalOf(c, week) ? `${countIn(c, week)} of ${cogul(goalOf(c, week), 'day')} done` : 'rested'}. Go to the chain`)} onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} style={{ width: cell, alignItems: 'center' }}>
                <Ring bare size={66} n={countIn(c, week)} goal={goalOf(c, week)} days={daysIn(c, week)} next={nextIn(c, week, today)} seed={dateOf(week)} />
                <Txt kind="note" numberOfLines={2} style={{ textAlign: 'center', width: cell - 4, lineHeight: 18 }}>{c.name}</Txt>
              </Press>
            ))}
          </View>
        )}
        {(words.length > 0 || work.length > 0) && (
          <View style={{ borderTopWidth: 1, borderColor: color.line, marginTop: 12, marginHorizontal: 4, paddingTop: 10, gap: 3 }}>
            {words.map((t) => <Txt key={t} style={{ fontFamily: font.heavy, color: color.own }}>“{t}”</Txt>)}
            {work.map(({ s, t }) => <Txt key={s.id} kind="note">{s.name}: {t}</Txt>)}
          </View>
        )}
      </Box>
      <Box rows style={{ marginTop: 14 }}>
        {months.length > 0 && (
          <Fold title={iki('Ayların', 'Your months')} icon="takvim" note={months.length > 3 ? iki(`${monthName(months[0])} ile ${monthName(months[months.length - 1])} arası`, `${monthName(months[0])} to ${monthName(months[months.length - 1])}`) : months.map(monthName).join(', ')}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 14 }}>
              {months.map((m) => <Button key={m} small look="outline" title={monthName(m)} accessibilityLabel={iki(`${monthName(m)} ${year} sayfası`, `${monthName(m)} ${year} page`)} onPress={() => router.push({ pathname: '/month/[ay]', params: { ay: m } })} />)}
            </View>
          </Fold>
        )}
        <Row icon="defter" title={iki('Defterin', 'Your notebook')} note={lines ? iki(`Biten haftalardan ${lines} cümle`, `${cogul(lines, 'sentence')} from past weeks`) : iki('Haftaların cümleleri', 'Sentences from your weeks')} onPress={() => router.push({ pathname: '/book', params: { year: String(year) } })} />
        <Row icon="bayrak" title={iki('Biten zincirler', 'Ended chains')} note={old ? iki(`${old} zincir`, cogul(old, 'chain')) : iki('Henüz yok', 'None yet')} onPress={() => router.push('/archive')} />
        <Row icon="yil" title={iki('Yıl sayfası', 'Year page')} note={iki('Bütün zincirlerin tek kâğıtta', 'All your chains on one sheet')} onPress={() => router.push({ pathname: '/year', params: { year: String(year) } })} />
      </Box>
    </Screen>
  );
}
