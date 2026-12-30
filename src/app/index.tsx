import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/components/Brand';
import { ChainPanel } from '@/components/ChainPanel';
import { Dock, dockRoom } from '@/components/Dock';
import { Figure, WIDE } from '@/components/Figure';
import { Frame } from '@/components/Frame';
import { Ring } from '@/components/Ring';
import { Sun } from '@/components/Sun';
import { News } from '@/components/News';
import { DockTip, HomeTipCard, useHomeTip } from '@/components/Tips';
import { Button, fit, IconButton, Txt } from '@/components/ui';
import { WeekChain } from '@/components/WeekChain';
import { Welcome } from '@/components/Welcome';
import { aimState, isNewlyReady } from '@/lib/aim';
import { chainYear, DAY, Day, formatDayLong, formatWeek, mondayOf, toDay, toISO, weeksOfYear, yearOf } from '@/lib/calendar';
import { asOf, BLANK, Chain, goalOf, isLive, isWaiting, nextMoment } from '@/lib/chains';
import { arcsOf } from '@/lib/pencil';
import { pendingInvite } from '@/lib/pendingInvite';
import { toCelebrate } from '@/lib/together';
import { playDrawing } from '@/lib/sound';
import { COLUMN, useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { color } from '@/theme';

const dayTitle = (d: Day, today: Day) => `${d === today - DAY ? 'Dün, ' : ''}${formatDayLong(d)}`;

/** Kapıda kim var: girmemişse karşılama, girmişse bugün */
export default function Home() {
  const { state, today, cloud } = useStore();
  // Davet bağlantısından gelindiyse önce o açılır
  if (pendingInvite()) return <Redirect href="/join" />;
  const inside = state.entered || state.chains.length > 0 || cloud.status === 'in';
  if (!inside) return <Welcome today={today} waiting={cloud.status === 'loading'} />;
  return <Today />;
}

function Today() {
  const { state, today, dispatch, markDay, saveFailed, cloud, together } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height, split, full } = useStage();
  const mark = useMark(true);
  const scroll = useRef<ScrollViewInstance>(null);
  const [open, setOpen] = useState<string | null>(null);
  // Sonradan eklenen zincir bir kez parlar, bilgisayarda sağda açılır
  const known = useRef(new Set(state.chains.map((c) => c.id)));
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  const active = live.filter((c) => !isWaiting(c, today));
  // Yan tutulan telefonda ekran ikiye bölünür: solda hafta ve dock, sağda güneşler
  const lying = !split && width > height && height < 480;
  const lane = lying ? Math.floor((width - insets.left - insets.right) / 2) : width;
  const tile = Math.floor((lane - 24) / 2);

  // Geçmiş bir güne dokunulunca güneşler o günü gösterir. Gün dönünce kendiliğinden bugüne gelir.
  const [picked, setPicked] = useState<{ day: Day; on: Day } | null>(null);
  const past = picked && picked.on === today && picked.day >= week && picked.day < today ? picked.day : null;
  const openDay = (d: Day) => {
    setPicked(d === today || d === past ? null : { day: d, on: today });
  };
  const togglePast = (c: Chain, d: Day) => {
    if (c.days[toISO(d)]) return dispatch({ type: 'mark', id: c.id, day: toISO(d), mark: null });
    const r = markDay(c.id, 1, d);
    if (r.closes) return router.push({ pathname: '/closing/[id]', params: { id: c.id, play: String(r.index) } });
    playDrawing(r.index, false, state.sound, arcsOf(goalOf(c, week)));
  };

  const add = () => router.push('/new');
  const { tip, close } = useHomeTip();

  const enter = (c: Chain) => (split ? setOpen(c.id) : router.push({ pathname: '/chain/[id]', params: { id: c.id } }));

  // Arkadaş haberinden gelinmişse ilgili ekran açılır
  const go = useLocalSearchParams<{ kisi?: string; cagri?: string; birlikte?: string; uc?: string }>();
  useEffect(() => {
    const { kisi, cagri, birlikte, uc } = go;
    if (!kisi && !cagri && !birlikte && !uc) return;
    router.setParams({ kisi: undefined, cagri: undefined, birlikte: undefined, uc: undefined });
    if (kisi) router.push({ pathname: '/friend/[uid]', params: { uid: kisi } });
    else if (cagri) router.push({ pathname: '/join', params: { cagri } });
    else if (birlikte) router.push({ pathname: '/together/[id]', params: { id: birlikte } });
    else if (uc) router.push({ pathname: '/aim/[id]', params: { id: uc } });
  }, [go]);

  // Bildirimden gelinmişse: ?isaret=zincir~gün~1 işaretler, ?ac=zincir açar
  const { isaret, ac } = useLocalSearchParams<{ isaret?: string; ac?: string }>();
  const handled = useRef('');
  useEffect(() => {
    const ask = isaret ?? ac;
    if (!ask || handled.current === ask || !state.chains.length) return;
    handled.current = ask;
    router.setParams({ isaret: undefined, ac: undefined });
    const [id, day] = ask.split('~');
    const c = state.chains.find((x) => x.id === id);
    if (!c) return;
    setOpen(c.id);
    if (!isaret) {
      if (!split) enter(c);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || toDay(day) > today) return;
    if (toDay(day) === today) mark(c);
    else if (!c.days[day]) markDay(c.id, 1, toDay(day));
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
      // Herkes haftayı kapattıysa grup halkası kapanır. Yeni yıl ve biten zincir sorusu önce gelir
      const linked = m && m.kind !== 'sunday' && m.kind !== 'comeback' ? null : live.map((c) => { const g = together.withOthers(c); const w = g && toCelebrate(c, g, today); return w ? { id: c.id, week: toISO(w) } : null; }).find(Boolean);
      // Zincir bittiyse de ucundaki önce söylenir
      const ready = m?.kind === 'newYear' || linked ? undefined : state.chains.find((c) => !c.archived && isNewlyReady(c, aimState(c, together.groupOf(c), today)));
      if ((!m && !linked && !ready) || isaret || ac) return;
      const timer = setTimeout(() => {
        if (linked) return router.push({ pathname: '/linked/[id]', params: linked });
        if (ready) return router.push({ pathname: '/aim-ready/[id]', params: { id: ready.id } });
        if (!m) return;
        if (m.kind === 'newYear') router.push('/new-year');
        else router.push({ pathname: `/${m.kind}/[id]`, params: { id: m.id } });
      }, 350);
      return () => clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.chains, state.seen, today, wake, together]),
  );

  const shown = live.find((c) => c.id === open) ?? live[0];
  const head = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 12, marginBottom: 20 }}>
        <View style={{ flex: 1 }}><Brand size={Math.min(24, (lane - 136) / 7.2)} /></View>
        {live.length > 0 && <IconButton icon="plus" label="Yeni zincir ekle" onPress={add} />}
        <IconButton icon="settings" label="Ayarlar" onPress={() => router.push('/settings')} />
      </View>
      {/* Alttaki yedi günün tarihi. Yıl, haftanın bittiği günün yılıdır: 28 Aralık – 3 Ocak 2027 */}
      <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 24, marginBottom: 8, gap: 7 }}>
        <Txt kind="title" maxFontSizeMultiplier={1.1} style={{ fontSize: 18.5, lineHeight: 26 }}>{formatWeek(week)}</Txt>
        <Txt kind="title" maxFontSizeMultiplier={1.1} style={{ fontSize: 18.5, lineHeight: 26, color: color.own }}>{yearOf(week + 6 * DAY)}</Txt>
      </View>
      <WeekChain chains={state.chains} week={week} today={today} width={lane} picked={past} onDay={openDay} />
      {past !== null && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 50, marginTop: 14, paddingHorizontal: 24 }}>
          <Txt kind="title" accessibilityLiveRegion="polite" numberOfLines={1} style={[{ flexShrink: 1 }, fit(dayTitle(past, today), lane - 138, 18.5)]}>{dayTitle(past, today)}</Txt>
          <Button small look="outline" title="Bugün" accessibilityLabel="Bugüne dön" onPress={() => setPicked(null)} />
        </View>
      )}
    </>
  );
  const suns = (
    <>
      <News />
      {past === null && <HomeTipCard tip={tip} onClose={close} />}
      {live.length === 0 && !cloud.fetching && (
        <View style={{ paddingTop: 20, paddingHorizontal: 24, alignItems: 'center' }}>
          <Ring size={168} n={3} goal={4} hot />
          <Txt kind="title" style={{ textAlign: 'center', marginTop: 12 }}>İlk halkana başla</Txt>
          <Txt style={{ textAlign: 'center', marginTop: 8 }}>Yapmak ya da bırakmak istediğin tek bir şey seç. Haftada kaç gün olacağına sen karar ver, o kadar gün dolunca halka kapanır.</Txt>
          <Button title="Yeni zincir ekle" icon="plus" onPress={add} style={{ marginTop: 20, alignSelf: 'stretch' }} />
          <Button title="Nasıl çalışır?" look="text" onPress={() => router.push('/how')} style={{ marginTop: 6 }} />
        </View>
      )}
      {cloud.fetching && live.length === 0 && <Txt style={{ textAlign: 'center', paddingTop: 40, color: color.mute }}>Zincirlerin geliyor…</Txt>}
      {live.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingTop: 18 }}>
          {live.map((c) => (
            <Sun
              key={past === null ? c.id : `${c.id}-${past}`}
              chain={past === null ? c : asOf(c, past)}
              week={week}
              today={past ?? today}
              past={past !== null}
              width={live.length === 1 ? lane - 24 : tile}
              alone={live.length === 1}
              group={together.withOthers(c)}
              invited={!!together.groupOf(c) && !together.withOthers(c)}
              onFriend={() => router.push({ pathname: '/together/[id]', params: { id: c.id } })}
              on={split && c.id === shown?.id}
              fresh={!known.current.has(c.id)}
              onSeen={() => {
                if (!known.current.has(c.id)) setOpen(c.id);
                known.current.add(c.id);
              }}
              onMark={() => {
                setOpen(c.id);
                if (past === null) mark(c);
                else togglePast(c, past);
              }}
              onOpen={() => enter(c)}
            />
          ))}
        </View>
      )}
      {(saveFailed || !!cloud.error) && (
        <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginHorizontal: 24 }}>{saveFailed ? 'Son değişiklik kaydedilemedi. Cihazda boş yer olduğundan emin ol.' : cloud.error}</Txt>
      )}
    </>
  );
  const room = { paddingTop: insets.top + 14, paddingBottom: dockRoom(insets.bottom) + 12 };
  const list = (
    <View style={{ flex: 1, backgroundColor: color.white, paddingLeft: lying ? insets.left : 0 }}>
      {lying ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <ScrollView style={{ width: lane, flexGrow: 0 }} contentContainerStyle={room}>{head}</ScrollView>
          <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ ...room, paddingBottom: Math.max(20, insets.bottom), width: lane }}>{suns}</ScrollView>
        </View>
      ) : (
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={room}>{head}{suns}</ScrollView>
      )}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: lying ? insets.left : 0, top: 0, bottom: 0, width: lane }}>
        {tip?.id === 'gunes' && past === null && <DockTip bottom={insets.bottom} onClose={close} />}
      </View>
      <Dock width={lane} bottom={insets.bottom} middle={split ? COLUMN / 2 : lying ? insets.left + lane / 2 : undefined} onHome={() => { setPicked(null); scroll.current?.scrollTo({ y: 0, animated: true }); }} />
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
            <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today + 7 * DAY))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
          </View>
        )}
      </View>
    </View>
  );
}
