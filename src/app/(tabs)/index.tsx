import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChainPanel } from '@/components/ChainPanel';
import { Dock, dockRoom } from '@/components/Dock';
import { Figure, WIDE } from '@/components/Figure';
import { Frame } from '@/components/Frame';
import { Ring } from '@/components/Ring';
import { Box } from '@/components/Box';
import { ChainCard, type CardLook } from '@/components/ChainCard';
import { Sky, skyInk, skySoft } from '@/components/Sky';
import { News } from '@/components/News';
import { MomentCard } from '@/components/Moment';
import { HomeTipCard, useHomeTip } from '@/components/Tips';
import { EDGE, TabHead, topRoom } from '@/components/Head';
import { Button, IconButton, Txt } from '@/components/ui';
import { Welcome } from '@/components/Welcome';
import { aimState, isNewlyReady } from '@/lib/aim';
import { chainYear, DAY, Day, formatDayLong, formatWeek, mondayOf, toDay, toISO, WEEK, weeksOfYear } from '@/lib/calendar';
import { BLANK, Chain, dayOrder, dayParts, goalOf, mustParts, isLive, isWaiting, nextMoment, nextNudge, shownIn } from '@/lib/chains';
import { dueMonth } from '@/lib/month';
import { isSeen } from '@/lib/tips';
import { openUrge } from '@/lib/urge';
import { sisterOf } from '@/lib/sisters';
import { useSkyHour } from '@/lib/sky';
import { arcsOf } from '@/lib/pencil';
import { pendingInvite } from '@/lib/pendingInvite';
import { toCelebrate } from '@/lib/together';
import { playDrawing } from '@/lib/sound';
import { COLUMN, useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { color } from '@/theme';
import { iki } from '../../../ortak/dil';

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
  // Hesaptan hep birlikte gelen zincirler yeni eklenmiş sayılmaz
  if (!known.current.size && state.chains.length > 1) state.chains.forEach((c) => known.current.add(c.id));
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today));
  // Yan tutulan telefonda yedi gün ekrana yayılmaz, ortada durur
  const lane = Math.min(width - insets.left - insets.right, 560);

  // Oklarla eski haftalara gidilir. Gün dönünce kendiliğinden bu haftaya gelir
  const [back, setBack] = useState<{ day: Day; weeks: number } | null>(null);
  const ago = back?.day === today ? back.weeks : 0;
  const past = ago > 0;
  const shownWeek = week - ago * WEEK;
  // Sırası gelen büyük kutuda, bekleyenler altında satır satır, bugün bir şey istemeyenler ve yapılanlar en altta. Ekrana her gelişte kurulur, işaretlerken hiçbir şey yer değiştirmez
  const [visit, setVisit] = useState(0);
  useFocusEffect(useCallback(() => setVisit((n) => n + 1), []));
  const order = useRef({ key: '', big: '', wait: [] as string[], rest: [] as string[], done: [] as string[], must: false });
  const orderKey = `${today}|${visit}|${live.map((c) => c.id).join()}`;
  if (order.current.key !== orderKey) {
    const ids = dayOrder(live, today).map((c) => c.id);
    const asks = new Set(dayParts(live, today).left.map((c) => c.id));
    const wait = ids.filter((id) => asks.has(id));
    // Tek zinciri olanın zinciri hep öndedir
    const big = wait[0] ?? (ids.length === 1 ? ids[0] : '');
    order.current = { key: orderKey, big, wait: wait.slice(1), rest: ids.filter((id) => id !== big && !asks.has(id)), done: ids.filter((id) => live.some((c) => c.id === id && !!c.days[toISO(today)])), must: mustParts(live, today).left.some((c) => c.id !== big) };
  }
  const pick = (ids: string[]) => ids.flatMap((id) => live.find((c) => c.id === id) ?? []);
  const rows = past ? state.chains.filter((c) => shownIn(c, shownWeek)) : [];
  const older = state.chains.some((c) => mondayOf(toDay(c.start)) < shownWeek);
  const go = (weeks: number) => setBack(weeks ? { day: today, weeks } : null);
  const { all: due, left } = dayParts(state.chains, today);
  const all = due.length > 0 && !left.length;
  // Gök yalnızca süren zinciri olanın bugününde durur: güneş bugünün işleri bittikçe yükselir
  const hour = useSkyHour();
  const sky = !past && live.length > 0;
  /** Geçmiş gün olduğu yerde işaretlenir ya da işareti kalkar */
  const togglePast = (c: Chain, d: Day) => {
    if (c.days[toISO(d)]) return dispatch({ type: 'mark', id: c.id, day: toISO(d), mark: null });
    const r = markDay(c.id, 1, d);
    if (r.closes) return router.push({ pathname: '/closing/[id]', params: { id: c.id, play: String(r.index), gun: toISO(d) } });
    playDrawing(r.index, false, state.sound, arcsOf(goalOf(c, mondayOf(d))));
  };

  const first = state.chains.every((c) => !Object.keys(c.days).length);
  const add = () => router.push('/new');
  // Uygulamaya ilk kez giren, boş ekranda durmadan ilk zincirini kurar. Bir kez olur, vazgeçen boş ekrana döner
  const fresh = !state.chains.length && !isSeen(state.seen, 'ilk') && cloud.status !== 'loading' && !cloud.fetching && !cloud.error && !together.calls.length;
  useFocusEffect(
    useCallback(() => {
      if (!fresh) return;
      dispatch({ type: 'tip', id: 'ilk' });
      router.push('/new');
    }, [fresh, dispatch]),
  );
  const { tip, close } = useHomeTip();
  const nudge = nextNudge(state.chains, state.seen, new Date(), today);

  const enter = (c: Chain) => (split ? setOpen(c.id) : router.push({ pathname: '/chain/[id]', params: { id: c.id } }));

  // Arkadaş haberinden gelinmişse ilgili ekran açılır
  const link = useLocalSearchParams<{ /** Pazar özetinden */ hafta?: string; kisi?: string; cagri?: string; birlikte?: string; uc?: string }>();
  useEffect(() => {
    const { kisi, cagri, birlikte, uc, hafta } = link;
    if (!kisi && !cagri && !birlikte && !uc && !hafta) return;
    router.replace('/');
    if (hafta) router.push('/week');
    else if (kisi) router.push({ pathname: '/friend/[uid]', params: { uid: kisi } });
    else if (cagri) router.push({ pathname: '/join', params: { cagri } });
    else if (birlikte) router.push({ pathname: '/together/[id]', params: { id: birlikte } });
    else if (uc) router.push({ pathname: '/aim/[id]', params: { id: uc } });
  }, [link]);

  // Bildirimden gelinmişse: ?isaret=zincir~gün~1 işaretler, ?ac=zincir açar
  const { isaret, ac } = useLocalSearchParams<{ isaret?: string; ac?: string }>();
  const handled = useRef('');
  useEffect(() => {
    const ask = isaret ?? ac;
    if (!ask || handled.current === ask || !state.chains.length) return;
    handled.current = ask;
    router.replace('/');
    const [id, day] = ask.split('~');
    const c = state.chains.find((x) => x.id === id);
    if (!c) return;
    setOpen(c.id);
    if (!isaret) {
      if (!split) enter(c);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || toDay(day) > today) return;
    if (toDay(day) === today) mark(c, true);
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
      const m = nextMoment(state.chains, state.seen, today);
      // Herkes haftayı kapattıysa grup halkası kapanır. Yeni yıl ve biten zincir sorusu önce gelir
      const linked = m ? null : live.map((c) => { const g = together.withOthers(c); const w = g && toCelebrate(c, g, today); return w ? { id: c.id, week: toISO(w) } : null; }).find(Boolean);
      // Zincir bittiyse de ucundaki önce söylenir
      const ready = m?.kind === 'newYear' || linked ? undefined : state.chains.find((c) => !c.archived && isNewlyReady(c, aimState(c, together.groupOf(c), today)));
      // Ayın sayfası hiçbirinin önüne geçmez
      const month = m || linked || ready || nudge ? null : dueMonth(state.chains, state.seen, today);
      if ((!m && !linked && !ready && !month) || isaret || ac) return;
      const timer = setTimeout(() => {
        if (linked) return router.push({ pathname: '/linked/[id]', params: linked });
        if (ready) return router.push({ pathname: '/aim-ready/[id]', params: { id: ready.id } });
        if (month) return router.push({ pathname: '/month/[ay]', params: { ay: month, yeni: '1' } });
        if (!m) return;
        if (m.kind === 'newYear') router.push('/new-year');
        else router.push({ pathname: '/finish/[id]', params: { id: m.id } });
      }, 350);
      return () => clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.chains, state.seen, today, wake, together]),
  );

  // Eski haftada bitmiş zincire de girilir
  const shown = (past ? rows : live).find((c) => c.id === open) ?? live.find((c) => c.id === order.current.big) ?? live[0];
  const title = ago === 1 ? iki('Geçen hafta', 'Last week') : past ? iki(`${ago} hafta önce`, `${ago} weeks ago`) : iki('Bugün', 'Today');
  const note = past ? formatWeek(shownWeek) : formatDayLong(today);
  const buttons = [older, past, !past && (live.length > 0 || together.calls.length > 0)].filter(Boolean).length;
  const ready = all ? iki('Bugün tamam', 'All done today') : undefined;
  const horizon = topRoom(insets.top) + (height < 620 ? 136 : 160);
  const head = (
    <TabHead title={title} note={note} room={buttons * 48} ring={!past} ink={sky ? skyInk(hour) : undefined} soft={sky ? skySoft(hour) : undefined} extra={ready} style={{ paddingHorizontal: EDGE, marginBottom: sky ? undefined : 10, height: sky ? horizon - topRoom(insets.top) + 20 : undefined }}>
      {older && <IconButton icon="back" label={iki('Önceki hafta', 'Previous week')} tint={sky ? skyInk(hour) : undefined} onPress={() => go(ago + 1)} />}
      {past && <IconButton icon="next" label={ago === 1 ? iki('Bu haftaya dön', 'Back to this week') : iki('Sonraki hafta', 'Next week')} onPress={() => go(ago - 1)} />}
      {!past && (live.length > 0 || together.calls.length > 0) && <IconButton ring="full" icon="plus" label={iki('Yeni zincir ekle', 'Add a new chain')} onPress={add} />}
    </TabHead>
  );
  const card = (c: Chain, look: CardLook, top = false) => (
    <ChainCard
      key={`${c.id}-${shownWeek}`}
      chain={c}
      look={look}
      top={top}
      tidy={order.current.done.includes(c.id)}
      arrow={split}
      sister={past ? undefined : sisterOf(cloud.sisters, c.id)?.sister}
      weekLines={state.cumleler}
      last={open === c.id}
      week={shownWeek}
      today={today}
      width={lane - EDGE * 2}
      group={past ? null : together.withOthers(c)}
      invited={!past && !!together.groupOf(c) && !together.withOthers(c)}
      on={split && c.id === shown?.id}
      fresh={!known.current.has(c.id)}
      first={first && look === 'big'}
      onSeen={() => {
        if (!known.current.has(c.id)) setOpen(c.id);
        known.current.add(c.id);
      }}
      onDay={(d) => {
        setOpen(c.id);
        if (d === today) mark(c);
        else togglePast(c, d);
      }}
      onOff={(d) => router.push({ pathname: '/off/[day]', params: { day: toISO(d) } })}
      onNote={() => mark(c)}
      onUrge={() => openUrge(c.id, cloud.sisters)}
      onFriend={() => router.push({ pathname: '/together/[id]', params: { id: c.id } })}
      onOpen={() => enter(c)}
    />
  );
  const word = nudge ? <MomentCard nudge={nudge} /> : <HomeTipCard tip={tip} onClose={close} />;
  const body = (
    <>
      {!past && <News />}
      {!past && !live.length && word}
      {!past && live.length === 0 && !cloud.fetching && !together.calls.length && (
        <View style={{ paddingTop: 20, paddingHorizontal: 24, alignItems: 'center' }}>
          <Ring bare size={168} n={3} goal={4} next />
          <Txt kind="title" style={{ textAlign: 'center', marginTop: 12 }}>{state.chains.length ? iki('Yeni bir halkaya başla', 'Start a new ring') : iki('İlk halkana başla', 'Start your first ring')}</Txt>
          <Txt style={{ textAlign: 'center', marginTop: 8 }}>{state.chains.length ? iki('Şu an süren zincirin yok. Bitirdiklerin Yıl’da, Biten zincirler’de durur; oradan yeniden sürdürebilirsin.', 'You have no chain running right now. The ones you finished are in Year, under Ended chains, and you can continue them from there.') : iki('Yapmak ya da bırakmak istediğin tek bir şey seç. Haftada kaç gün olacağına sen karar ver, o kadar gün dolunca halka kapanır.', 'Pick one thing you want to do or quit. You decide how many days a week, and the ring closes when that many days are filled.')}</Txt>
          <Button title={iki('Yeni zincir ekle', 'Add a new chain')} icon="plus" onPress={add} style={{ marginTop: 20, alignSelf: 'stretch' }} />
          <Button title={iki('Nasıl çalışır?', 'How it works')} look="text" onPress={() => router.push('/how')} style={{ marginTop: 6 }} />
        </View>
      )}
      {cloud.fetching && live.length === 0 && <Txt style={{ textAlign: 'center', paddingTop: 40, color: color.mute }}>{iki('Zincirlerin geliyor…', 'Your chains are loading…')}</Txt>}
      {past && !rows.length && <Txt style={{ textAlign: 'center', paddingTop: 40, paddingHorizontal: 24, color: color.mute }}>{iki('Bu haftada süren zincirin yoktu.', 'You had no chain running this week.')}</Txt>}
      {past ? (
        rows.length > 0 && <View style={{ marginHorizontal: EDGE }}>{rows.map((c) => card(c, 'card'))}</View>
      ) : live.length > 0 && (
        <View style={{ marginHorizontal: EDGE }}>
          {pick([order.current.big]).map((c) => card(c, 'big'))}
          {/* Öneri ve ipucu öne çıkan zincirin altında durur: ekranda önce bugünün işi görünür */}
          <View style={{ marginHorizontal: -EDGE }}>{word}</View>
          {order.current.wait.length > 0 && <Txt kind="label" accessibilityRole="header" style={{ marginTop: 20, marginBottom: 1 }}>{order.current.must ? iki('Ötekiler', 'The others') : iki('Bugün olabilir', 'Also for today')}</Txt>}
          {[order.current.wait, order.current.rest].map((ids, k) => ids.length > 0 && <Box key={k} style={{ marginTop: k && (order.current.wait.length || order.current.big) ? 14 : 9 }}>{pick(ids).map((c, i) => card(c, 'row', !i))}</Box>)}
        </View>
      )}
      {(saveFailed || !!cloud.error) && (
        <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginHorizontal: EDGE }}>{saveFailed ? iki('Son değişiklik kaydedilemedi. Cihazda boş yer olduğundan emin ol.', 'The last change couldn’t be saved. Make sure there’s free space on your device.') : cloud.error}</Txt>
      )}
    </>
  );
  const room = { paddingTop: topRoom(insets.top), paddingBottom: dockRoom(insets.bottom) + 12 };
  const list = (
    <View style={{ flex: 1, backgroundColor: color.white, paddingLeft: insets.left, paddingRight: insets.right }}>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={room}>
        {sky && <Sky width={width - insets.left - insets.right} horizon={horizon} hour={hour} done={due.length - left.length} total={due.length} rest={live.some((c) => !isWaiting(c, today))} />}
        <View style={{ width: '100%', maxWidth: lane, alignSelf: 'center' }}>{head}{body}</View>
      </ScrollView>
      <Dock width={width} bottom={insets.bottom} middle={split ? COLUMN / 2 : undefined} onAgain={() => { setBack(null); scroll.current?.scrollTo({ y: 0, animated: true }); }} />
    </View>
  );
  if (!split) return <Frame>{list}</Frame>;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.white }}>
      <View style={{ width: COLUMN, borderRightWidth: 3, borderColor: color.ink }}>{list}</View>
      <View style={{ flex: 1 }}>
        {shown ? (
          <ScrollView key={shown.id}><ChainPanel chain={shown} width={full - COLUMN} height={height} insets={insets} /></ScrollView>
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today + 7 * DAY))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
          </View>
        )}
      </View>
    </View>
  );
}
