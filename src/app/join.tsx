import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Brand } from '@/components/Brand';
import { Chips } from '@/components/Chips';
import { EmptySeat } from '@/components/Duo';
import { Dawn } from '@/components/Dawn';
import { Fold } from '@/components/Fold';
import { GroupRing } from '@/components/GroupRing';
import { HalkaBack } from '@/components/Halka';
import { GoalPicker } from '@/components/GoalPicker';
import { Enter, Press, Shake } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Ring } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Slides } from '@/components/Slides';
import { PageHead } from '@/components/Head';
import { Button, Card, Field, Icon, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { Chain, countIn, Goal, goalOf, goalText, ruleOf } from '@/lib/chains';
import { openPrivacy } from '@/lib/openSister';
import { dropInvite, pendingInvite, saidYes, sayYes } from '@/lib/pendingInvite';
import { useStage } from '@/lib/stage';
import { andList, chainOf, freeChains, inviteState, shortNames } from '@/lib/together';
import { kimlik } from '../../ortak/profil';
import { Action, Draft, emptyState, reduce } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { type Opened, whyNot } from '@/state/together';
import { color, font } from '@/theme';
import { basHarf, iki, kucult } from '../../ortak/dil';

type Seen = { it: Opened | null; error: '' | 'gone' | 'closed' | 'offline' };

/** Bağlantıdan ya da uygulama içindeki çağrıdan gelen: kim çağırıyor, ne görecek, hangi zincirle katılacak */
export default function Join() {
  const { cagri } = useLocalSearchParams<{ cagri?: string }>();
  return cagri ? <FromCall kod={cagri} /> : <FromLink />;
}

/** Arkadaş zaten listede: yalnızca zincir seçilir */
function FromCall({ kod }: { kod: string }) {
  const { today, together } = useStore();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Katılınca çağrı listeden düşer, ekran kapanana kadar elde tutulur
  const now = together.calls.find((c) => c.kod === kod);
  const [kept, setKept] = useState(now);
  if (now && now !== kept) setKept(now);
  const call = now ?? kept;
  if (!call)
    return (
      <Screen footer={<Button title={iki('Günebakan’a geç', 'Go to Günebakan')} onPress={() => router.replace('/')} />}>
        <View style={{ alignItems: 'center', paddingTop: 20 }}>
          <Dawn><EmptySeat size={116} /></Dawn>
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 16 }}>{together.friends ? iki('Bu çağrı artık açık değil.', 'This invitation is no longer open.') : iki('Çağrın geliyor…', 'Your invitation is loading…')}</Txt>
        </View>
      </Screen>
    );
  const side = call.doc.k[call.doc.acan];
  const names = call.doc.kisiler.filter((id) => id !== call.doc.acan).map((id) => kimlik(call.doc.k[id], null).ad);
  return (
    <Pick
      names={names}
      theirs={{ name: side.zincir, goal: side.hedef, quit: side.birakma }}
      from={call.from.ad}
      onBack={back}
      take={(chain, add) => together.join(kod, chain, add)}
      ring={<GroupRing r={48} face={38} slices={[...call.doc.kisiler.map((id) => { const c = chainOf(call.doc.k[id]); const week = mondayOf(today); return { q: c ? Math.min(1, countIn(c, week) / Math.max(1, goalOf(c, week))) : 0, pic: kimlik(call.doc.k[id], null).resim }; }), { q: 0, pic: together.me.resim }]} label={iki(`${call.doc.kisiler.length + 1} kişilik halka`, `A ring for ${call.doc.kisiler.length + 1} people`)} />}
    />
  );
}

function FromLink() {
  const { state, cloud, together, dispatch } = useStore();
  const [kod] = useState(pendingInvite);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [again, setAgain] = useState(0);
  // Girişten önce verilen evet, giriş bitince uygulanır
  const [yes, setYes] = useState(() => saidYes(kod));
  const [picking, setPicking] = useState(yes);
  const [open, setOpen] = useState(false);
  const { width, height } = useStage();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Arkadaşlık bir kez kabul edilir, zincire katılma yeniden denense de
  const bound = useRef(false);
  const ready = cloud.status !== 'loading';
  const inside = cloud.status === 'in';
  const { read } = together;
  // Günebakan’ı ilk kez gören önce uygulamayı tanır. Girince ekran değişmesin diye bir kez karar verilir
  const [fresh, setFresh] = useState<boolean | null>(null);
  if (fresh === null && ready) setFresh(!inside && !state.entered && !state.chains.length);

  useEffect(() => {
    if (!kod || !ready) return;
    let old = false;
    // Girince yeniden okunur, eldeki ekranda kalır
    setSeen((s) => (s?.it ? s : null));
    read(kod).then(
      (it) => !old && setSeen({ it, error: it ? '' : 'gone' }),
      (e) => !old && setSeen({ it: null, error: (e as { code?: string })?.code === 'permission-denied' ? 'closed' : 'offline' }),
    );
    return () => {
      old = true;
    };
  }, [kod, ready, inside, read, again]);

  const leave = () => {
    dropInvite();
    router.replace('/');
  };
  const it = seen?.it;
  const where = it ? inviteState(it.bond, together.uid || '-', Date.now()) : null;
  const card = it?.bond.k[it.bond.acan];
  const to = it?.bond.zincir;

  // Kendi bağlantısını ya da zaten kabul ettiğini açtıysa arkadaş listesine gider
  const mine = (where === 'mine' || where === 'joined') && !bound.current;
  useEffect(() => {
    if (!mine) return;
    dropInvite();
    router.replace('/friends');
  }, [mine]);
  if (mine) return null;

  if (!kod || (seen && (!it || !card || where === 'late' || where === 'used'))) {
    const offline = seen?.error === 'offline';
    const [title, text] = offline
      ? [iki('Bağlantı açılamadı', 'The link couldn’t be opened'), iki('İnternet bağlantısı yok gibi görünüyor. Bağlanınca yeniden dene.', 'There seems to be no internet connection. Try again when you’re connected.')]
      : where === 'late'
        ? [iki('Bu bağlantının süresi doldu', 'This link has expired'), iki('Bağlantılar 7 gün açık kalır. Arkadaşından yenisini iste.', 'Links stay open for 7 days. Ask your friend for a new one.')]
        : [iki('Bu bağlantı artık açık değil', 'This link is no longer open'), iki('Geri çekilmiş, süresi dolmuş ya da başka biri kabul etmiş olabilir. Arkadaşından yeni bir bağlantı iste.', 'It may have been withdrawn, expired, or accepted by someone else. Ask your friend for a new link.')];
    return (
      <Screen footer={<>{offline && <Button title={iki('Yeniden dene', 'Try again')} onPress={() => setAgain(again + 1)} />}<Button title={iki('Günebakan’a geç', 'Go to Günebakan')} look={offline ? 'text' : 'solid'} onPress={leave} /></>}>
        <View style={{ alignItems: 'center', paddingTop: 20 }}>
          <Dawn><EmptySeat size={116} /></Dawn>
          <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 16 }}>{title}</Txt>
          <Txt style={{ textAlign: 'center', marginTop: 8 }}>{text}</Txt>
        </View>
      </Screen>
    );
  }
  if (!it || !card)
    return (
      <Screen>
        <View style={{ alignItems: 'center', paddingTop: 20 }}>
          <Dawn><EmptySeat size={116} /></Dawn>
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 16, color: color.mute }}>{iki('Bağlantın açılıyor…', 'Your link is opening…')}</Txt>
        </View>
      </Screen>
    );

  const who = kimlik(card, null);
  const settle = !!together.uid && !cloud.fetching;
  const befriend = async () => {
    if (it.old || bound.current) return;
    await together.befriend(kod, it.bond);
    bound.current = true;
  };
  if (picking && inside && to)
    return (
      <Pick
        names={[]}
        theirs={{ name: to.ad, goal: to.hedef, quit: to.birakma }}
        from={who.ad}
        onBack={() => setPicking(false)}
        take={async (chain, add) => {
          await befriend();
          await together.join(it.bond.grup!, chain, add);
          dropInvite();
        }}
      />
    );
  // Yalnızca arkadaşlık bağlantısı: seçilecek bir şey yok
  const accept = async () => {
    setBusy(true);
    setError('');
    try {
      await befriend();
      dispatch({ type: 'enter' });
      dropInvite();
      router.replace('/friends');
    } catch (e) {
      setError((e as { code?: string })?.code === 'permission-denied' ? iki('Bağlantı bu arada kapanmış. Arkadaşından yenisini iste.', 'The link closed in the meantime. Ask your friend for a new one.') : whyNot(e));
      setBusy(false);
    }
  };
  const go = () => {
    if (!inside) {
      sayYes(kod);
      setYes(true);
      cloud.signIn();
    }
    if (to) setPicking(true);
    else if (inside) accept();
  };
  const verb = to ? iki('katıl', 'join') : iki('kabul et', 'accept');
  const late = height < 720;
  const title = !inside ? iki(`Google ile gir ve ${verb}`, `Sign in with Google to ${verb}`) : !to && !settle ? iki('Hesabın açılıyor', 'Your account is opening') : busy ? iki('Ekleniyor', 'Adding') : basHarf(verb);
  const links = (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      <Button small title={iki('Nasıl çalışır?', 'How it works')} look="text" onPress={() => router.push('/how')} />
      <Button small title={iki('Gizlilik', 'Privacy')} look="text" onPress={openPrivacy} />
    </View>
  );
  const footer = (
    <>
      {!!(error || cloud.error) && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error || cloud.error}</Txt>}
      <Button title={title} disabled={cloud.status === 'none' || busy || (inside && !to && !settle)} onPress={go} />
      <Button title={iki('Şimdi değil', 'Not now')} look="text" onPress={leave} />
      {fresh && !late && links}
    </>
  );
  const sees = <Fold bare title={iki('Neleri görecek?', 'What will they see?')} onOpen={setOpen}><WhatTheySee friend={!to} /></Fold>;
  if (fresh)
    return (
      <Screen ground={color.sand} footer={footer}>
        <Yes when={yes && inside && !to && settle && where === 'open' && !error} run={accept} />
        <Brand size={26} />
        <Card style={{ backgroundColor: color.kutu, marginTop: 14, paddingTop: 14, paddingBottom: 0 }}>
          <View accessible accessibilityRole="header" accessibilityLabel={`${who.ad} ${to ? iki('seni zincirine çağırıyor', 'is inviting you to their chain') : iki('arkadaşın olmak istiyor', 'wants to be your friend')}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar pic={who.resim} size={58} />
              <View style={{ marginLeft: -16, marginRight: -6 }}><EmptySeat size={72} /></View>
            </View>
            <View style={{ flex: 1 }}>
              <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 18, lineHeight: 23 }}>{who.ad}</Txt>
              <Txt style={{ fontSize: 15.5, lineHeight: 21 }}>{to ? iki('seni zincirine çağırıyor', 'is inviting you to their chain') : iki('arkadaşın olmak istiyor', 'wants to be your friend')}</Txt>
            </View>
          </View>
          {to && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.sand, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12, marginTop: 12 }}>
              <Ring size={46} n={0} goal={to.hedef} seed={3} bare />
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 16.5, lineHeight: 22 }}>{to.ad}</Txt>
                <Txt kind="note">{to.birakma ? iki('Bırakma zinciri, ', 'A quitting chain, ') : ''}{kucult(goalText(to.hedef))}</Txt>
              </View>
            </View>
          )}
          <View style={{ borderTopWidth: 1, borderColor: color.line, marginTop: 12 }}>{sees}</View>
        </Card>
        <View style={{ marginHorizontal: -24, marginTop: 12 }}>
          <Slides width={width} art={Math.max(110, Math.min(230, height - insets.top - (to ? 724 : 608)))} small={open} />
        </View>
        {late && links}
      </Screen>
    );
  return (
    <Screen ground={color.sand} footer={footer}>
      <Yes when={yes && inside && !to && settle && where === 'open' && !error} run={accept} />
      <Brand size={26} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingTop: late ? 14 : 34 }}>
        <Enter x={-14}><View style={{ borderRadius: 70, borderWidth: 4, borderColor: color.white }}><Avatar pic={who.resim} size={116} /></View></Enter>
        <Enter x={14} delay={120} style={{ marginLeft: -18 }}>{inside ? <View style={{ borderRadius: 70, borderWidth: 4, borderColor: color.white }}><Avatar pic={together.me.resim} size={116} /></View> : <EmptySeat size={140} />}</Enter>
      </View>
      <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 16 }}>{who.ad}{'\n'}{to ? iki('seni çağırıyor', 'is inviting you') : iki('arkadaşın olmak istiyor', 'wants to be your friend')}</Txt>
      <Txt style={{ textAlign: 'center', marginTop: 8 }}>
        {to ? <>{iki('Zinciri:', 'Their chain:')} <Txt style={{ fontFamily: font.heavy }}>{to.ad}</Txt>{iki(`, ${kucult(goalText(to.hedef))}. Sen de kendi halkanı kapatırsın, boş gün ötekilerinkini bozmaz.`, `, ${kucult(goalText(to.hedef))}. You close your own ring too, and an empty day doesn’t spoil theirs.`)}</> : iki('Kabul edince listenizde görünürsünüz. Sonra istediğiniz zinciri yan yana yürütürsünüz.', 'Once you accept, you appear on each other’s lists. Then you can run any chain side by side.')}
      </Txt>
      <Card style={{ backgroundColor: color.kutu, marginTop: 20, paddingVertical: 0 }}>{sees}</Card>
    </Screen>
  );
}

/** Koşul sağlanınca bir kez çalışır */
function Yes({ when, run }: { when: boolean; run: () => void }) {
  const done = useRef(false);
  useEffect(() => {
    if (!when || done.current) return;
    done.current = true;
    run();
  });
  return null;
}

/** Yeni bir zincir ya da sürenlerden biri */
function Pick({ from, names, theirs, onBack, take, ring }: { from: string; /** Zincirde daha önceden olanlar */ names: string[]; theirs: { name: string; goal: Goal; quit: boolean }; onBack: () => void; take: (c: Chain, add?: Action) => Promise<void>; ring?: ReactNode }) {
  const { state, today, dispatch, cloud, together } = useStore();
  const [pick, setPick] = useState('');
  const [quit, setQuit] = useState(theirs.quit);
  const [text, setText] = useState(theirs.name);
  const [goal, setGoal] = useState<Goal>(theirs.goal);
  const [missing, setMissing] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const free = freeChains(state.chains, today);
  const start = async () => {
    if (!pick && !text.trim()) return setMissing(missing + 1);
    setBusy(true);
    setError('');
    const id = pick || newId();
    const draft: Draft = { name: text.trim(), quit, goal, time: quit ? '21:30' : '20:00', why: '', title: '', weeks: null, start: today };
    const add: Action | undefined = pick ? undefined : { type: 'add', id, draft, today };
    const chain = (add ? reduce(emptyState(today), add) : state).chains.find((c) => c.id === id)!;
    try {
      await take(chain, add);
      dispatch({ type: 'enter' });
      router.dismissTo('/');
    } catch (e) {
      setError((e as { code?: string })?.code === 'permission-denied' ? iki('Zincir bu arada dolmuş ya da kapanmış olabilir. Arkadaşına sor.', 'The chain may have filled up or closed in the meantime. Ask your friend.') : whyNot(e));
      setBusy(false);
    }
  };
  const option = (id: string, title: string, note?: string) => (
    <Press key={id || 'new'} to={0.985} accessibilityRole="radio" accessibilityState={{ checked: pick === id }} onPress={() => setPick(id)} style={[{ minHeight: 56, borderRadius: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 8 }, pick !== id && { borderWidth: 2, borderColor: color.faint, paddingHorizontal: 20, paddingVertical: 6 }]}>
      {pick === id && <HalkaBack full />}
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 16.5, ...(pick === id && { color: color.on }) }}>{title}</Txt>
        {!!note && <Txt kind="note" style={pick === id && { color: color.on }}>{note}</Txt>}
      </View>
      {pick === id && <Icon name="check" tint={color.on} />}
    </Press>
  );
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={cloud.fetching || !together.uid ? iki('Zincirlerin geliyor', 'Your chains are loading') : busy ? iki('Katılıyorsun', 'Joining') : iki('Birlikte başla', 'Start together')} disabled={busy || cloud.fetching || !together.uid} onPress={start} />
        </>
      }
    >
      <PageHead title={iki('Hangi zincirinle?', 'With which chain?')} onBack={onBack} />
      {ring && <View style={{ alignItems: 'center', marginTop: 6 }}>{ring}</View>}
      <Txt style={{ marginTop: 6 }}><Txt style={{ fontFamily: font.heavy }}>{andList([from, ...shortNames(names)])}</Txt> {iki('ile', 'and you will run')} <Txt style={{ fontFamily: font.heavy }}>{theirs.name}</Txt> {iki('zincirini yürüteceksin. Adı ve gün sayısı aynı olmak zorunda değil.', 'together. The name and the number of days don’t have to match.')}</Txt>
      {free.length > 0 && <View accessibilityRole="radiogroup" accessibilityLabel={iki('Zincir', 'Chain')} style={{ gap: 8, marginTop: 18 }}>{option('', iki('Yeni zincir aç', 'Start a new chain'))}{free.map((c) => option(c.id, c.name, ruleOf(c, today)))}</View>}
      {!pick && (
        <Enter y={8}>
          <View style={{ marginTop: 22 }}><Chips<string> value={quit ? 'quit' : 'do'} onChange={(v) => setQuit(v === 'quit')} options={[{ value: 'do', label: iki('Yapacağım', 'I’ll do it') }, { value: 'quit', label: iki('Bırakacağım', 'I’ll quit it') }]} /></View>
          <Shake times={missing}>
            <Field label={quit ? iki('Neyi bırakıyorsun?', 'What are you quitting?') : iki('Neyi yapacaksın?', 'What will you do?')} value={text} onChangeText={(v) => (setText(v), setMissing(0))} maxLength={40} style={{ marginTop: 20 }} />
            {missing > 0 && <Txt kind="note" style={{ marginTop: 6, color: color.danger }}>{quit ? iki('Önce neyi bıraktığını yaz.', 'First write what you’re quitting.') : iki('Önce ne yapacağını yaz.', 'First write what you’ll do.')}</Txt>}
          </Shake>
          <Txt kind="label" style={{ marginTop: 22, marginBottom: 6 }}>{quit ? iki('Haftada kaç gün direneceksin?', 'How many days a week will you resist?') : iki('Haftada kaç gün?', 'How many days a week?')}</Txt>
          <GoalPicker value={goal} onChange={setGoal} />
          <Txt kind="note" style={{ marginTop: 8 }}>{iki('Bugün başlar. Hatırlatma saatini ve nedenini sonra Düzenle’den yazabilirsin.', 'It starts today. You can set the reminder time and your reason later in Edit.')}</Txt>
        </Enter>
      )}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 10 }}>{ring ? iki('Seni böyle görecekler', 'They’ll see you like this') : iki('Seni böyle görecek', 'They’ll see you like this')}</Txt>
      <Person pic={together.me.resim} name={together.me.ad} right={<Button small look="outline" title={iki('Değiştir', 'Change')} accessibilityLabel={iki('Adını ve resmini değiştir', 'Change your name and picture')} onPress={() => router.push('/profile')} />} />
      {ring && <><Txt kind="label" style={{ marginTop: 24 }}>{iki('Neleri görecekler?', 'What will they see?')}</Txt><WhatTheySee /></>}
    </Screen>
  );
}
