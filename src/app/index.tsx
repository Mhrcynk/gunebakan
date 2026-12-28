import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChainCard } from '@/components/ChainCard';
import { ChainPanel } from '@/components/ChainPanel';
import { Figure, WIDE } from '@/components/Figure';
import { Frame } from '@/components/Frame';
import { Horizon, skyColor } from '@/components/Horizon';
import { Swap } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Button, Card, fit, Txt } from '@/components/ui';
import { Welcome } from '@/components/Welcome';
import { weeklyPick } from '@/lib/advice';
import { chainYear, dateOf, formatDayLong, mondayOf, toDay, toISO, weeksOfYear } from '@/lib/calendar';
import { BLANK, Chain, countIn, goalOf, isLive, isWaiting, nextMoment } from '@/lib/chains';
import { COLUMN, useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { color } from '@/theme';

const WORD = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz'];

/** Kapıda kim var: girmemişse karşılama, girmişse bugün */
export default function Home() {
  const { state, today, cloud } = useStore();
  const inside = state.entered || state.chains.length > 0 || cloud.status === 'in';
  if (!inside) return <Welcome today={today} waiting={cloud.status === 'loading'} />;
  return <Today />;
}

function Today() {
  const { state, today, markDay, saveFailed, cloud } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height, split, full } = useStage();
  const mark = useMark();
  const [open, setOpen] = useState<string | null>(null);
  // Sonradan eklenen zincir bir kez parlar, bilgisayarda sağda açılır
  const known = useRef(new Set(state.chains.map((c) => c.id)));
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  const active = live.filter((c) => !isWaiting(c, today));
  const todo = active.filter((c) => !c.days[toISO(today)]).length;
  const level = active.length ? active.reduce((a, c) => a + Math.min(1, countIn(c, week) / goalOf(c, week)), 0) / active.length : 0;

  const enter = (c: Chain) => (split ? setOpen(c.id) : router.push({ pathname: '/chain/[id]', params: { id: c.id } }));

  // Bildirimden gelinmişse: ?isaret=zincir~gün~1 işaretler, ?ac=zincir açar
  const { isaret, ac } = useLocalSearchParams<{ isaret?: string; ac?: string }>();
  const handled = useRef('');
  useEffect(() => {
    const ask = isaret ?? ac;
    if (!ask || handled.current === ask || !state.chains.length) return;
    handled.current = ask;
    router.setParams({ isaret: undefined, ac: undefined });
    const [id, day, value] = ask.split('~');
    const c = state.chains.find((x) => x.id === id);
    if (!c) return;
    setOpen(c.id);
    if (!isaret) {
      if (!split) enter(c);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || toDay(day) > today) return;
    const how = value === '2' ? 2 : 1;
    if (toDay(day) === today) mark(c, how);
    else if (!c.days[day]) markDay(c.id, how, toDay(day));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isaret, ac, state.chains]);

  // Özel anlar yalnızca bu ekran öndeyken ve uygulamaya dönülünce sorulur
  const [wake, setWake] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setWake((n) => n + 1));
    return () => sub.remove();
  }, []);
  useFocusEffect(
    useCallback(() => {
      const m = nextMoment(state.chains, state.seen, new Date(), today);
      if (!m || isaret || ac) return;
      const timer = setTimeout(() => {
        if (m.kind === 'newYear') router.push('/new-year');
        else router.push({ pathname: `/${m.kind}/[id]`, params: { id: m.id } });
      }, 350);
      return () => clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.chains, state.seen, today, wake]),
  );

  const advice = weeklyPick(state.chains, today);
  const shown = live.find((c) => c.id === open) ?? live[0];
  const line = !active.length ? (live.length ? 'Zincirin başlamayı bekliyor.' : 'Bugün güzel bir başlangıç.') : todo ? `Bugün ${WORD[todo] ?? todo} zincir seni bekliyor.` : 'Bugünlük hepsi tamam.';
  const list = (
    <View style={{ flex: 1, backgroundColor: color.white }}>
      <View style={{ backgroundColor: skyColor(level), paddingTop: insets.top + 8 }}>
        <View style={{ paddingHorizontal: 24 }}>
          <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(formatDayLong(today), width - 48, 50)}>
            {formatDayLong(today)}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
            <Swap value={line} style={{ flex: 1 }}>{(t) => <Txt>{t}</Txt>}</Swap>
            <Button small icon="settings" title="Ayarlar" look="text" onPress={() => router.push('/settings')} style={{ marginRight: -8 }} />
          </View>
        </View>
        <Horizon level={level} width={width} sky={height < 740 ? 58 : 92} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}>
        {live.length === 0 && !cloud.fetching && (
          <View style={{ paddingTop: 16, paddingHorizontal: 8, alignItems: 'center' }}>
            <Ring size={150} n={3} goal={4} num={dateOf(week)} />
            <Txt kind="title" style={{ textAlign: 'center', marginTop: 12 }}>İlk halkana başla</Txt>
            <Txt style={{ textAlign: 'center', marginTop: 8 }}>Yapmak istediğin tek bir şey seç. Haftada kaç gün yapacağına sen karar ver, o kadar yapınca halka kapanır.</Txt>
            <Button title="Nasıl çalışır?" look="text" onPress={() => router.push('/how')} style={{ marginTop: 8 }} />
          </View>
        )}
        {cloud.fetching && live.length === 0 && <Txt style={{ textAlign: 'center', paddingTop: 40, color: color.mute }}>Zincirlerin geliyor…</Txt>}
        {live.map((c, i) => (
          <ChainCard
            key={c.id}
            first={i === 0}
            chain={c}
            week={week}
            today={today}
            on={split && c.id === shown?.id}
            fresh={!known.current.has(c.id)}
            onSeen={() => {
              if (!known.current.has(c.id)) setOpen(c.id);
              known.current.add(c.id);
            }}
            onMark={() => (setOpen(c.id), mark(c))}
            onOpen={() => enter(c)}
          />
        ))}
        {advice && (
          <Card style={{ marginTop: 14, marginHorizontal: 8 }}>
            <Txt kind="note">{advice.chain.name} için öneri</Txt>
            <Txt style={{ marginTop: 4 }}>{advice.tip.text}</Txt>
            <Button small icon="next" iconAfter title={advice.step ? 'Gün sayısını değiştir' : 'Bütün öneriler'} look="text" onPress={() => router.push({ pathname: '/tips/[id]', params: { id: advice.chain.id } })} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4 }} />
          </Card>
        )}
        {(saveFailed || !!cloud.error) && (
          <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, margin: 8 }}>{saveFailed ? 'Son değişiklik kaydedilemedi. Cihazda boş yer olduğundan emin ol.' : cloud.error}</Txt>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(14, insets.bottom) }}>
        <Button title="Yeni zincir ekle" icon="plus" look={live.length ? 'outline' : 'solid'} onPress={() => router.push(live.length >= 3 ? '/brake' : '/new')} />
      </View>
    </View>
  );
  if (!split) return <Frame>{list}</Frame>;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.white }}>
      <View style={{ width: COLUMN, borderRightWidth: 3, borderColor: color.ink }}>{list}</View>
      <View style={{ flex: 1 }}>
        {shown ? (
          <ChainPanel key={shown.id} chain={shown} width={full - COLUMN} height={height} insets={insets} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
          </View>
        )}
      </View>
    </View>
  );
}
