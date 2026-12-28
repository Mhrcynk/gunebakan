import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { ChainPanel } from '@/components/ChainPanel';
import { CloudRow } from '@/components/CloudRow';
import { Figure, WIDE } from '@/components/Figure';
import { Frame } from '@/components/Frame';
import { Horizon, skyColor } from '@/components/Horizon';
import { Press, Swap } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Button, fit, Txt } from '@/components/ui';
import { chainYear, DAY, Day, dateOf, DAYS_SHORT, formatDayLong, mondayOf, toDay, toISO, weeksOfYear } from '@/lib/calendar';
import { Chain, countIn, firstWeek, goalOf, isLive, isWaiting, nextMoment, subtitle } from '@/lib/chains';
import { askPermission, hasPermission } from '@/lib/notifications';
import { scribble } from '@/lib/pencil';
import { useStore } from '@/state/store';
import { TIME } from '@/lib/motion';
import { COLUMN, useStage } from '@/lib/stage';
import { color, font } from '@/theme';

const COUNT = ['Güneşler yolda', 'Bir güneş doğdu', 'İki güneş doğdu', 'Üç güneş doğdu', 'Dört güneş doğdu'];

function Dots({ chain, week, today, width }: { chain: Chain; week: Day; today: Day; width: number }) {
  const step = width / 7;
  return (
    <Svg width={width} height={40}>
      {DAYS_SHORT.map((_, i) => {
        const day = week + i * DAY;
        const x = step * (i + 0.5);
        const marked = !!chain.days[toISO(day)];
        const isToday = day === today && !isWaiting(chain, today);
        const off = day > today || day < toDay(chain.start);
        const icon = !isToday ? '' : marked ? `M${x - 5} 20l4 4 7-8` : `M${x} 14v12M${x - 6} 20h12`;
        return [
          <Circle key={`c${i}`} cx={x} cy={20} r={marked ? 13 : isToday ? 14 : off ? 3 : 12} fill={marked ? color.tint : off ? color.faint : color.white} stroke={isToday ? color.ink : marked || off ? 'none' : color.faint} strokeWidth={isToday ? 2.6 : 1.5} />,
          marked ? <Path key={`s${i}`} d={scribble(Math.round(x), 20, 11.5, i + chain.id.length)} fill="none" stroke={color.sun} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /> : null,
          icon ? <Path key={`i${i}`} d={icon} fill="none" stroke={color.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /> : null,
        ];
      })}
    </Svg>
  );
}

/** Henüz zincir yokken bilgisayarda gösterilen boş yıl */
const BLANK: Chain = { id: '', name: '', tiny: '', cue: '', time: '', why: '', titles: {}, goal: 4, start: '2000-01-03', weeks: null, days: {}, notes: {}, archived: false };

function Row({ children, fresh, on, onSeen }: { children: ReactNode; fresh: boolean; on: boolean; onSeen: () => void }) {
  const glow = useSharedValue(fresh ? 1 : 0);
  const pick = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    pick.value = withTiming(on ? 1 : 0, TIME.fast);
  }, [on, pick]);
  const back = useAnimatedStyle(() => ({ opacity: Math.max(glow.value, pick.value) }));
  return (
    <View style={styles.row}>
      <Animated.View pointerEvents="none" style={[styles.glow, back]} />
      {children}
    </View>
  );
}

export default function Today() {
  const { state, today, dispatch, markDay, saveFailed } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height, split, full } = useStage();
  const [open, setOpen] = useState<string | null>(null);
  // Sonradan eklenen zincir bir kez parlar ki göz onu bulsun
  const known = useRef(new Set(state.chains.map((c) => c.id)));
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  const active = live.filter((c) => !isWaiting(c, today));
  const old = state.chains.filter((c) => c.archived);
  const closed = active.filter((c) => countIn(c, week) >= goalOf(c, week)).length;
  const level = active.length ? active.reduce((a, c) => a + Math.min(1, countIn(c, week) / goalOf(c, week)), 0) / active.length : 0;
  const strip = width - 48 - 88;

  // Özel anlar yalnızca bu ekran öndeyken ve uygulamaya dönülünce sorulur
  const [wake, setWake] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setWake((n) => n + 1));
    return () => sub.remove();
  }, []);
  useFocusEffect(
    useCallback(() => {
      const m = nextMoment(state.chains, state.seen, new Date(), today);
      if (!m) return;
      const timer = setTimeout(() => {
        if (m.kind === 'newYear') router.push('/new-year');
        else router.push({ pathname: `/${m.kind}/[id]`, params: { id: m.id } });
      }, 350);
      return () => clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.chains, state.seen, today, wake]),
  );

  const [allowed, setAllowed] = useState(true);
  useFocusEffect(
    useCallback(() => {
      hasPermission().then(setAllowed).catch(() => {});
    }, []),
  );
  const toggleReminders = async () => {
    if (state.reminders && allowed) return dispatch({ type: 'reminders', on: false });
    const ok = await askPermission();
    setAllowed(ok);
    dispatch({ type: 'reminders', on: true });
    if (!ok) Linking.openSettings().catch(() => {});
  };

  const tap = (c: Chain) => {
    if (isWaiting(c, today)) return;
    if (c.days[toISO(today)]) return router.push({ pathname: '/day/[id]', params: { id: c.id } });
    const r = markDay(c.id, 1);
    router.push({ pathname: r.closes ? '/closing/[id]' : '/day/[id]', params: { id: c.id, play: String(r.index), comeback: r.comeback ? '1' : '' } });
  };

  const shownChain = live.find((c) => c.id === open) ?? live[0];
  const list = (
    <View style={{ flex: 1, backgroundColor: color.white }}>
      <View style={{ backgroundColor: skyColor(level), paddingTop: insets.top + 8 }}>
        <View style={{ paddingHorizontal: 24, minHeight: 92 }}>
          <Txt kind="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={[{ marginRight: 48 }, fit(formatDayLong(today), width - 96, 50)]}>
            {formatDayLong(today)}
          </Txt>
          <Swap value={`${chainYear(today)}, ${weeksOfYear(chainYear(today)).indexOf(week) + 1}. halka. ${active.length ? `${COUNT[closed] ?? `${closed} güneş doğdu`}.` : ''}`}>
            {(t) => <Txt style={{ marginTop: 2 }}>{t}</Txt>}
          </Swap>
          <Press to={0.86} accessibilityRole="switch" accessibilityState={{ checked: state.sound }} accessibilityLabel="Çizim sesi" onPress={() => dispatch({ type: 'sound', on: !state.sound })} style={styles.sound} hoverStyle={{ backgroundColor: 'rgba(42,36,24,0.07)' }}>
            <Svg width={26} height={26} viewBox="0 0 26 26">
              <Path d="M4 10v6h4l6 5V5L8 10Z" fill={color.ink} />
              <Path d={state.sound ? 'M17.5 9.5Q20 13 17.5 16.5M20.5 7Q24.5 13 20.5 19' : 'M18 10l6 6M24 10l-6 6'} fill="none" stroke={color.ink} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Press>
        </View>
        <Horizon chains={active} today={today} width={width} />
      </View>

      {live.length > 0 && (
        <View style={[styles.head, { width: strip }]}>
          {DAYS_SHORT.map((d, i) => {
            const day = week + i * DAY;
            const now = day === today;
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center' }}>
                <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: now ? font.bold : font.medium, fontSize: 13, color: now ? color.ink : color.mute }}>{d}</Text>
                <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: now ? font.bold : font.medium, fontSize: 17, lineHeight: 20, color: now ? color.ink : color.mute }}>{dateOf(day)}</Text>
              </View>
            );
          })}
        </View>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 12 }}>
        {live.length === 0 && (
          <View style={{ paddingTop: 28, alignItems: 'center' }}>
            <Ring size={150} n={3} goal={4} num={dateOf(week)} />
            <Txt kind="title" style={{ textAlign: 'center', marginTop: 12 }}>{old.length ? 'Sırada ne var?' : 'İlk halkan bu hafta'}</Txt>
            <Txt style={{ textAlign: 'center', marginTop: 8 }}>Yapmak istediğin tek bir şey seç. Haftada dört gün yaptığında halka kapanır, güneşin doğar.</Txt>
          </View>
        )}
        {live.map((c) => (
          <Row key={c.id} fresh={!known.current.has(c.id)} onSeen={() => known.current.add(c.id)} on={split && c.id === shownChain?.id}>
            <Press to={0.985} accessibilityRole="button" accessibilityHint="Yılını açar" onPress={() => (split ? setOpen(c.id) : router.push({ pathname: '/chain/[id]', params: { id: c.id } }))} style={{ paddingRight: 88 }}>
              <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 22 }}>{c.name}</Txt>
              <Txt kind="note" numberOfLines={1}>{subtitle(c, today)}</Txt>
            </Press>
            <Press
              accessibilityRole="button"
              accessibilityLabel={`${c.name}: ${c.days[toISO(today)] ? 'bugün tamam, ayrıntıyı aç' : 'bugünü işaretle'}`}
              disabled={isWaiting(c, today)}
              onPress={() => (setOpen(c.id), tap(c))}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}
            >
              <Dots chain={c} week={week} today={today} width={strip} />
              <View style={{ width: 88, marginTop: -46, alignItems: 'flex-end' }}>
                <Ring size={86} n={countIn(c, week)} goal={goalOf(c, week)} num={dateOf(Math.max(week, firstWeek(c)))} seed={c.id.charCodeAt(c.id.length - 1)} />
              </View>
            </Press>
          </Row>
        ))}
        {live.length > 0 && Platform.OS !== 'web' && (
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: state.reminders && allowed }} onPress={toggleReminders} style={styles.link}>
            <Txt style={styles.linkText}>Günlük hatırlatma: {state.reminders && allowed ? 'açık' : 'kapalı'}</Txt>
          </Pressable>
        )}
        {old.length > 0 && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/archive')} style={styles.link}>
            <Txt style={styles.linkText}>Biten zincirler ({old.length})</Txt>
          </Pressable>
        )}
        {live.length === 0 && <View style={{ height: 28 }} />}
        <CloudRow />
        {saveFailed && <Txt style={{ color: '#A3341A', marginTop: 8 }}>Son değişiklik kaydedilemedi. Cihazda boş yer olduğundan emin ol.</Txt>}
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: Math.max(14, insets.bottom) }}>
        <Button title="Yeni zincir ekle" look={live.length ? 'outline' : 'solid'} onPress={() => router.push(live.length >= 3 ? '/brake' : '/new')} />
      </View>
    </View>
  );
  if (!split) return <Frame>{list}</Frame>;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.white }}>
      <View style={{ width: COLUMN, borderRightWidth: 3, borderColor: color.ink }}>{list}</View>
      <View style={{ flex: 1 }}>
        {shownChain ? (
          <ChainPanel key={shownChain.id} chain={shownChain} width={full - COLUMN} height={height} insets={insets} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sound: { position: 'absolute', right: 12, top: 0, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', marginLeft: 24, paddingTop: 8, paddingBottom: 8 },
  glow: { position: 'absolute', left: -14, right: -14, top: 3, bottom: 3, borderRadius: 18, backgroundColor: color.sand },
  row: { borderTopWidth: 1, borderColor: color.line, paddingTop: 10, paddingBottom: 6 },
  link: { minHeight: 46, justifyContent: 'center', borderTopWidth: 1, borderColor: color.line },
  linkText: { fontFamily: font.semibold, fontSize: 16 },
});
