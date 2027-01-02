import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Box } from '@/components/Box';
import { CROP, Figure, FIGURE } from '@/components/Figure';
import { Fold } from '@/components/Fold';
import { Empty } from '@/components/Gone';
import { BAR, Corner, EDGE, TabHead } from '@/components/Head';
import { Enter, Press, Swap } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { chainYear, type Day, formatWeek, mondayOf, toISO } from '@/lib/calendar';
import { allPages, closedCount, countIn, goalOf, livedIn, nextIn, ringsOf, shownIn, statusText, totalOf } from '@/lib/chains';
import { marksOf } from '@/lib/marks';
import { layoutFor } from '@/lib/layout';
import { monthName, monthsOf } from '@/lib/month';
import { noteOf, SISTERS } from '@/lib/sisters';
import { useStage } from '@/lib/stage';
import { sharedWeeks, weeksWith } from '@/lib/together';
import { chainsIn, openYear, paperYears } from '@/lib/yearPage';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

/** Yıl: seçilen zincirin bütün haftaları tek bakışta, altında öteki zincirlerin ve yıldan kalanlar */
export default function Year() {
  const { state, today, cloud, together } = useStore();
  const { width } = useStage();
  const { height } = useWindowDimensions();
  const current = mondayOf(today);
  const years = paperYears(state.chains, today);
  const [turned, setTurned] = useState<number | null>(null);
  const year = years.find((y) => y === turned) ?? openYear(state.chains, today) ?? chainYear(today);
  const every = useMemo(() => chainsIn(state.chains, year, today), [state.chains, year, today]);
  const [asked, setAsked] = useState<string | null>(null);
  const chain = every.find((c) => c.id === asked) ?? every.find((c) => !c.weeks && !c.archived) ?? every[0];
  const weeks = useMemo(() => (chain ? ringsOf(chain, year) : []), [chain, year]);
  const [picked, setPicked] = useState<Day | null>(null);
  const turnYear = (to: number) => { setPicked(null); setTurned(to); };
  const days = every.reduce((n, c) => n + totalOf(c, year).days, 0);
  const rings = every.reduce((n, c) => n + closedCount(c, year), 0);
  const arrows = years.length > 1 && (
    <>
      <IconButton icon="back" label={iki('Önceki yıl', 'Previous year')} disabled={years.indexOf(year) <= 0} onPress={() => turnYear(years[years.indexOf(year) - 1])} />
      <IconButton icon="next" label={iki('Sonraki yıl', 'Next year')} disabled={years.indexOf(year) >= years.length - 1} onPress={() => turnYear(years[years.indexOf(year) + 1])} />
    </>
  );
  if (!chain)
    return (
      <Screen>
        <TabHead title={String(year)} room={arrows ? 96 : 0}>{arrows}</TabHead>
        <Empty title={iki('Yılın ilk ışığını bekliyor', 'Your year is waiting for its first light')} body={iki('Her hafta bir halka, kapanan her halka bir ışık. İlk zincirini başlatınca yılın burada birikir.', 'Each week is a ring, each closed ring a light. Your year collects here once you start your first chain.')} />
      </Screen>
    );
  const own = weeks.filter((w) => livedIn(chain, w));
  const home = weeks.includes(current) ? current : (own.filter((w) => w <= current).pop() ?? own[0] ?? weeks[0]);
  const week = picked !== null && weeks.includes(picked) ? picked : home;
  const list = every.filter((c) => shownIn(c, week));
  const key = toISO(week);
  const words = [...new Set([state.cumleler[key], chain.lines[key]].filter(Boolean))];
  const work = SISTERS.map((s) => ({ s, t: noteOf(cloud.sisters[s.id], 'haftalar', key) })).filter((x) => x.t);
  const old = state.chains.filter((c) => c.archived).length;
  const months = monthsOf(state.chains, today).filter((m) => Number(m.slice(0, 4)) === year);
  const lines = state.chains.reduce((n, c) => n + allPages(c).length, 0) + Object.keys(state.cumleler).length;
  const closed = closedCount(chain, year);
  const group = weeksWith(chain, together.withOthers(chain), weeks);
  const kind = layoutFor(weeks.length).kind;
  const eight = kind === 'eight';
  const box = eight ? FIGURE.height : CROP.height;
  const k = Math.min((Math.min(width, 460) - 8) / FIGURE.width, Math.max(eight ? 0.68 : 0.8, (height - 380) / box), 1.05);
  const eye = (top: number, big: string, size: number, small: string, loud = false) => (
    <View pointerEvents="none" style={{ position: 'absolute', left: 95 * k, width: 200 * k, top: (top - 60) * k, height: 120 * k, alignItems: 'center', justifyContent: 'center' }}>
      <Swap value={big}>{(t) => <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={[{ fontFamily: font.heavy, textAlign: 'center' }, fit(t, 190 * k, size * k)]}>{t}</Txt>}</Swap>
      <Swap value={small}>{(t) => <Txt kind="note" numberOfLines={2} maxFontSizeMultiplier={1.1} style={[{ textAlign: 'center' }, loud && { color: color.own }]}>{t}</Txt>}</Swap>
    </View>
  );
  const lit = goalOf(chain, week) > 0 && countIn(chain, week) >= goalOf(chain, week);
  return (
    <Screen light={{ top: 130 + (box * k) / 2, power: 0.18 + 0.5 * Math.min(1, closed / 30) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: BAR }}>
        <Txt accessibilityLabel={iki(`${year} yılı, bütün zincirlerinde ${days} gün ve ${rings} halka`, `${year}, ${cogul(days, 'day')} and ${cogul(rings, 'ring')} across all your chains`)} style={{ flex: 1, color: color.mute }}>{iki(`${year}, ${days} gün`, `${year}, ${cogul(days, 'day')}`)}</Txt>
        {!!arrows && <Corner>{arrows}</Corner>}
      </View>
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(chain.name, Math.min(width, 560) - EDGE * 2, 38)}>{chain.name}</Txt>
      <Enter key={`${chain.id}-${year}`} y={8} style={{ alignItems: 'center', marginHorizontal: -EDGE, marginTop: 6 }}>
        <View>
          <Figure chain={chain} weeks={weeks} today={today} scale={k} crop={!eight} selected={picked === null ? null : week} onSelect={(w) => setPicked(w === picked ? null : w)} shared={group ? sharedWeeks(chain, group, today) : undefined} marks={marksOf(cloud.sisters, chain)} />
          {eight && eye(149, String(closed), 62, iki('halka kapandı', closed === 1 ? 'ring closed' : 'rings closed'))}
          {eight && eye(499, week === current ? iki('Bu hafta', 'This week') : formatWeek(week), 26, statusText(chain, week, today, true), lit)}
          {kind === 'circle' && eye(324 - CROP.top, String(closed), 50, iki('halka kapandı', closed === 1 ? 'ring closed' : 'rings closed'))}
        </View>
      </Enter>
      {!eight && <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', marginTop: 8 }}><Txt kind="strong">{week === current ? iki('Bu hafta', 'This week') : formatWeek(week)}</Txt><Txt kind="note" style={lit && { color: color.own }}>{statusText(chain, week, today)}</Txt></View>}
      {every.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -EDGE, marginTop: 14 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 6, paddingHorizontal: EDGE - 8, paddingVertical: 4 }}>
          {every.map((c) => {
            const on = c.id === chain.id;
            const runs = list.includes(c);
            return (
              <Press key={c.id} to={0.94} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={iki(`${c.name} zincirinin yılı`, `The year of ${c.name}`)} onPress={() => setAsked(c.id)} style={{ width: 84, alignItems: 'center', gap: 7 }}>
                <Ring size={58} n={runs ? countIn(c, week) : 0} goal={goalOf(c, week) || c.goal} next={runs && nextIn(c, week, today)} light={on} past={week < current && countIn(c, week) < goalOf(c, week)} />
                <Txt kind="note" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ width: 88, textAlign: 'center', fontSize: 14, letterSpacing: -0.1, ...(on && { fontFamily: font.bold, color: color.ink }) }}>{c.name}</Txt>
              </Press>
            );
          })}
        </ScrollView>
      )}
      {(words.length > 0 || work.length > 0) && (
        <View style={{ marginTop: 18, gap: 4 }}>
          {words.map((t) => <Txt key={t} style={{ fontFamily: font.heavy, fontSize: 19, lineHeight: 27, color: color.own }}>“{t}”</Txt>)}
          {work.map(({ s, t }) => <Txt key={s.id} kind="note">{s.name}: {t}</Txt>)}
        </View>
      )}
      <Box rows style={{ marginTop: 18 }}>
        <Row title={iki('Zincire git', 'Go to the chain')} note={chain.name} oneLine onPress={() => router.push({ pathname: '/chain/[id]', params: { id: chain.id } })} />
        {months.length > 0 && (
          <Fold title={iki('Ayların', 'Your months')} note={months.length > 3 ? iki(`${monthName(months[0])} ile ${monthName(months[months.length - 1])} arası`, `${monthName(months[0])} to ${monthName(months[months.length - 1])}`) : months.map(monthName).join(', ')}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 14 }}>
              {months.map((m) => <Button key={m} small look="outline" title={monthName(m)} accessibilityLabel={iki(`${monthName(m)} ${year} sayfası`, `${monthName(m)} ${year} page`)} onPress={() => router.push({ pathname: '/month/[ay]', params: { ay: m } })} />)}
            </View>
          </Fold>
        )}
        <Row title={iki('Defterin', 'Your notebook')} note={lines ? iki(`${lines} cümle`, cogul(lines, 'sentence')) : iki('Henüz boş', 'Still empty')} onPress={() => router.push({ pathname: '/book', params: { year: String(year) } })} />
        <Row title={iki('Biten zincirler', 'Ended chains')} note={old ? iki(`${old} zincir`, cogul(old, 'chain')) : iki('Henüz yok', 'None yet')} onPress={() => router.push('/archive')} />
        <Row title={iki('Yıl sayfası', 'Year page')} note={iki('Kâğıda bas', 'Print it')} onPress={() => router.push({ pathname: '/year', params: { year: String(year) } })} />
      </Box>
    </Screen>
  );
}
