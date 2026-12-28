import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CloudRow } from '@/components/CloudRow';
import { Horizon, skyColor } from '@/components/Horizon';
import { Ring } from '@/components/Ring';
import { Button, fit, Txt } from '@/components/ui';
import { chainYear, DAY, Day, dateOf, DAYS_SHORT, formatDayLong, mondayOf, toDay, toISO, weeksOfYear } from '@/lib/calendar';
import { Chain, countIn, firstWeek, goalOf, isLive, isWaiting, nextMoment, subtitle } from '@/lib/chains';
import { askPermission, hasPermission } from '@/lib/notifications';
import { scribble } from '@/lib/pencil';
import { useStore } from '@/state/store';
import { useStage } from '@/lib/stage';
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

export default function Today() {
  const { state, today, dispatch, markDay, saveFailed } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useStage();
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

  return (
    <View style={{ flex: 1, backgroundColor: color.white }}>
      <View style={{ backgroundColor: skyColor(level), paddingTop: insets.top + 8 }}>
        <View style={{ paddingHorizontal: 24, minHeight: 92 }}>
          <Txt kind="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={[{ marginRight: 48 }, fit(formatDayLong(today), width - 96, 50)]}>
            {formatDayLong(today)}
          </Txt>
          <Txt style={{ marginTop: 2 }}>
            {chainYear(today)}, {weeksOfYear(chainYear(today)).indexOf(week) + 1}. halka. {active.length ? `${COUNT[closed] ?? `${closed} güneş doğdu`}.` : ''}
          </Txt>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: state.sound }} accessibilityLabel="Çizim sesi" onPress={() => dispatch({ type: 'sound', on: !state.sound })} style={styles.sound}>
            <Svg width={26} height={26} viewBox="0 0 26 26">
              <Path d="M4 10v6h4l6 5V5L8 10Z" fill={color.ink} />
              <Path d={state.sound ? 'M17.5 9.5Q20 13 17.5 16.5M20.5 7Q24.5 13 20.5 19' : 'M18 10l6 6M24 10l-6 6'} fill="none" stroke={color.ink} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Pressable>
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
          <View key={c.id} style={styles.row}>
            <Pressable accessibilityRole="button" accessibilityHint="Yılını açar" onPress={() => router.push({ pathname: '/chain/[id]', params: { id: c.id } })} style={{ paddingRight: 88 }}>
              <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 22 }}>{c.name}</Txt>
              <Txt kind="note" numberOfLines={1}>{subtitle(c, today)}</Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${c.name}: ${c.days[toISO(today)] ? 'bugün tamam, ayrıntıyı aç' : 'bugünü işaretle'}`}
              disabled={isWaiting(c, today)}
              onPress={() => tap(c)}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }, pressed && { opacity: 0.6 }]}
            >
              <Dots chain={c} week={week} today={today} width={strip} />
              <View style={{ width: 88, marginTop: -46, alignItems: 'flex-end' }}>
                <Ring size={86} n={countIn(c, week)} goal={goalOf(c, week)} num={dateOf(Math.max(week, firstWeek(c)))} seed={c.id.charCodeAt(c.id.length - 1)} />
              </View>
            </Pressable>
          </View>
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
}

const styles = StyleSheet.create({
  sound: { position: 'absolute', right: 12, top: 0, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', marginLeft: 24, paddingTop: 8, paddingBottom: 8 },
  row: { borderTopWidth: 1, borderColor: color.line, paddingTop: 10, paddingBottom: 6 },
  link: { minHeight: 46, justifyContent: 'center', borderTopWidth: 1, borderColor: color.line },
  linkText: { fontFamily: font.semibold, fontSize: 16 },
});
