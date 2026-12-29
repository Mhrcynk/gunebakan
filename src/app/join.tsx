import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Chips } from '@/components/Chips';
import { EmptySeat } from '@/components/Duo';
import { GroupRing } from '@/components/GroupRing';
import { GoalPicker } from '@/components/GoalPicker';
import { Enter, Press, Shake } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { Button, Card, Field, Icon, IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { Chain, countIn, Goal, goalOf, goalText } from '@/lib/chains';
import { dropInvite, pendingInvite } from '@/lib/pendingInvite';
import { andList, chainOf, freeChains, inviteState, shortNames } from '@/lib/together';
import { kimlik } from '../../ortak/profil';
import { Action, Draft, emptyState, reduce } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { type Opened, whyNot } from '@/state/together';
import { color, font } from '@/theme';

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
      <Screen footer={<Button title="Günebakan’a geç" onPress={() => router.replace('/')} />}>
        <View style={{ alignItems: 'center', paddingTop: 48 }}>
          <EmptySeat size={150} />
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 16 }}>{together.friends ? 'Bu çağrı artık açık değil.' : 'Çağrın geliyor…'}</Txt>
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
      ring={<GroupRing r={48} face={38} slices={[...call.doc.kisiler.map((id) => { const c = chainOf(call.doc.k[id]); const week = mondayOf(today); return { q: c ? Math.min(1, countIn(c, week) / goalOf(c, week)) : 0, pic: kimlik(call.doc.k[id], null).resim }; }), { q: 0, pic: together.me.resim }]} label={`${call.doc.kisiler.length + 1} kişilik halka`} />}
    />
  );
}

function FromLink() {
  const { state, cloud, together, dispatch } = useStore();
  const [kod] = useState(pendingInvite);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [again, setAgain] = useState(0);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Arkadaşlık bir kez kabul edilir, zincire katılma yeniden denense de
  const bound = useRef(false);
  const ready = cloud.status !== 'loading';
  const inside = cloud.status === 'in';
  const { read } = together;

  useEffect(() => {
    if (!kod || !ready) return;
    let old = false;
    setSeen(null);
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
    router.replace('/');
    router.push('/friends');
  }, [mine]);
  if (mine) return null;

  if (!kod || (seen && (!it || !card || where === 'late' || where === 'used'))) {
    const offline = seen?.error === 'offline';
    const [title, text] = offline
      ? ['Bağlantı açılamadı', 'İnternet bağlantısı yok gibi görünüyor. Bağlanınca yeniden dene.']
      : where === 'late'
        ? ['Bu bağlantının süresi doldu', 'Bağlantılar 7 gün açık kalır. Arkadaşından yenisini iste.']
        : ['Bu bağlantı artık açık değil', 'Geri çekilmiş, süresi dolmuş ya da başka biri kabul etmiş olabilir. Arkadaşından yeni bir bağlantı iste.'];
    return (
      <Screen footer={<>{offline && <Button title="Yeniden dene" onPress={() => setAgain(again + 1)} />}<Button title="Günebakan’a geç" look={offline ? 'text' : 'solid'} onPress={leave} /></>}>
        <View style={{ alignItems: 'center', paddingTop: 48 }}>
          <EmptySeat size={150} />
          <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 16 }}>{title}</Txt>
          <Txt style={{ textAlign: 'center', marginTop: 8 }}>{text}</Txt>
        </View>
      </Screen>
    );
  }
  if (!it || !card)
    return (
      <Screen>
        <View style={{ alignItems: 'center', paddingTop: 48 }}>
          <EmptySeat size={150} />
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 16, color: color.mute }}>Bağlantın açılıyor…</Txt>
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
      router.replace('/');
      router.push('/friends');
    } catch (e) {
      setError((e as { code?: string })?.code === 'permission-denied' ? 'Bağlantı bu arada kapanmış. Arkadaşından yenisini iste.' : whyNot(e));
      setBusy(false);
    }
  };
  const go = () => {
    if (!inside) cloud.signIn();
    if (to) setPicking(true);
    else if (inside) accept();
  };
  const verb = to ? 'katıl' : 'kabul et';
  return (
    <Screen
      ground={color.sand}
      footer={
        <>
          {!!(error || cloud.error) && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error || cloud.error}</Txt>}
          <Button title={!inside ? (to ? 'Google ile gir ve katıl' : 'Google ile gir') : !to && !settle ? 'Hesabın açılıyor' : busy ? 'Ekleniyor' : verb[0].toLocaleUpperCase('tr') + verb.slice(1)} disabled={cloud.status === 'none' || busy || (inside && !to && !settle)} onPress={go} />
          <Button title="Şimdi değil" look="text" onPress={leave} />
        </>
      }
    >
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingTop: 18 }}>
        <Enter x={-14}><View style={{ borderRadius: 70, borderWidth: 4, borderColor: color.white }}><Avatar pic={who.resim} size={116} /></View></Enter>
        <Enter x={14} delay={120}>{inside ? <View style={{ borderRadius: 70, borderWidth: 4, borderColor: color.white }}><Avatar pic={together.me.resim} size={116} /></View> : <EmptySeat size={132} />}</Enter>
      </View>
      <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 16 }}>{who.ad}{'\n'}{to ? 'seni çağırıyor' : 'arkadaşın olmak istiyor'}</Txt>
      <Txt style={{ textAlign: 'center', marginTop: 8 }}>
        {to ? <>Zinciri: <Txt style={{ fontFamily: font.heavy }}>{to.ad}</Txt>, {goalText(to.hedef).toLocaleLowerCase('tr')}. Sen de kendi halkanı kapatırsın, boş gün ötekilerinkini bozmaz.</> : 'Kabul edince listenizde görünürsünüz. Sonra istediğiniz zinciri yan yana yürütürsünüz.'}
      </Txt>
      <Card style={{ backgroundColor: color.white, marginTop: 20, paddingVertical: 8 }}>
        <Txt kind="label" style={{ marginTop: 6 }}>Senden neyi görecek?</Txt>
        {to ? <WhatTheySee /> : <Txt style={{ marginVertical: 8 }}>Yalnızca adını, soyadını ve resmini. Günlerini, bir zinciri birlikte yürütmeye başlayınca ve yalnızca o zincir için görür.</Txt>}
      </Card>
    </Screen>
  );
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
      setError((e as { code?: string })?.code === 'permission-denied' ? 'Zincir bu arada dolmuş ya da kapanmış olabilir. Arkadaşına sor.' : whyNot(e));
      setBusy(false);
    }
  };
  const option = (id: string, title: string, note?: string) => (
    <Press key={id || 'new'} to={0.985} accessibilityRole="radio" accessibilityState={{ checked: pick === id }} onPress={() => setPick(id)} style={{ minHeight: 58, borderRadius: 18, borderWidth: pick === id ? 3 : 2, borderColor: pick === id ? color.ink : color.template, backgroundColor: pick === id ? color.tint : color.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: pick === id ? 16 : 17, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.heavy, fontSize: 16.5 }}>{title}</Txt>
        {!!note && <Txt kind="note" style={pick === id && { color: color.ink }}>{note}</Txt>}
      </View>
      {pick === id && <Icon name="check" />}
    </Press>
  );
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={cloud.fetching || !together.uid ? 'Zincirlerin geliyor' : busy ? 'Katılıyorsun' : 'Birlikte başla'} disabled={busy || cloud.fetching || !together.uid} onPress={start} />
        </>
      }
    >
      <IconButton icon="back" label="Geri" onPress={onBack} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42 }}>Hangi zincirinle?</Txt>
      {ring && <View style={{ alignItems: 'center', marginTop: 6 }}>{ring}</View>}
      <Txt style={{ marginTop: 6 }}>{from}{names.length ? `, ${andList(shortNames(names))}` : ''} ile {theirs.name} zincirini yürüteceksin. Adı ve gün sayısı aynı olmak zorunda değil.</Txt>
      {free.length > 0 && <View accessibilityRole="radiogroup" accessibilityLabel="Zincir" style={{ gap: 8, marginTop: 18 }}>{option('', 'Yeni zincir aç')}{free.map((c) => option(c.id, c.name, goalText(c.goal)))}</View>}
      {!pick && (
        <Enter y={8}>
          <View style={{ marginTop: 22 }}><Chips<string> value={quit ? 'quit' : 'do'} onChange={(v) => setQuit(v === 'quit')} options={[{ value: 'do', label: 'Yapacağım' }, { value: 'quit', label: 'Bırakacağım' }]} /></View>
          <Shake times={missing}>
            <Field label={quit ? 'Neyi bırakıyorsun?' : 'Neyi yapacaksın?'} value={text} onChangeText={(v) => (setText(v), setMissing(0))} maxLength={40} style={{ marginTop: 20 }} />
            {missing > 0 && <Txt kind="note" style={{ marginTop: 6, color: color.danger }}>{quit ? 'Önce neyi bıraktığını yaz.' : 'Önce ne yapacağını yaz.'}</Txt>}
          </Shake>
          <Txt kind="label" style={{ marginTop: 22, marginBottom: 6 }}>{quit ? 'Haftada kaç gün uzak duracaksın?' : 'Haftada kaç gün?'}</Txt>
          <GoalPicker value={goal} onChange={setGoal} />
          <Txt kind="note" style={{ marginTop: 8 }}>Bugün başlar. Hatırlatma saatini ve nedenini sonra Düzenle’den yazabilirsin.</Txt>
        </Enter>
      )}
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 10 }}>{ring ? 'Seni böyle görecekler' : 'Seni böyle görecek'}</Txt>
      <Person pic={together.me.resim} name={together.me.ad} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
      {ring && <><Txt kind="label" style={{ marginTop: 24 }}>Senden neyi görecekler?</Txt><WhatTheySee /></>}
    </Screen>
  );
}
