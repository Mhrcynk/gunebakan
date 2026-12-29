import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chips } from '@/components/Chips';
import { EmptySeat, FaceRing } from '@/components/Duo';
import { GoalPicker } from '@/components/GoalPicker';
import { Enter, Press, Shake } from '@/components/motion';
import { Person, WhatTheySee } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { Button, Card, Field, Icon, IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { Goal, goalText } from '@/lib/chains';
import { dropInvite, pendingInvite } from '@/lib/pendingInvite';
import { chainOf, freeChains, inviteState, type Pair } from '@/lib/together';
import { kimlik } from '../../ortak/profil';
import { Action, Draft, emptyState, reduce } from '@/state/model';
import { newId, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color, font } from '@/theme';

type Seen = { pair: Pair | null; error: '' | 'gone' | 'closed' | 'offline' };

/** Davet bağlantısından gelen: kim çağırıyor, ne görecek, hangi zincirle katılacak */
export default function Join() {
  const { state, today, cloud, together } = useStore();
  const [kod] = useState(pendingInvite);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [again, setAgain] = useState(0);
  const [picking, setPicking] = useState(false);
  const ready = cloud.status !== 'loading';
  const inside = cloud.status === 'in';
  const { read } = together;

  useEffect(() => {
    if (!kod || !ready) return;
    let old = false;
    setSeen(null);
    read(kod).then(
      (pair) => !old && setSeen({ pair, error: pair ? '' : 'gone' }),
      (e) => !old && setSeen({ pair: null, error: (e as { code?: string })?.code === 'permission-denied' ? 'closed' : 'offline' }),
    );
    return () => {
      old = true;
    };
  }, [kod, ready, inside, read, again]);

  const leave = () => {
    dropInvite();
    router.replace('/');
  };
  const p = seen?.pair;
  const where = p ? inviteState(p, together.uid || '-', Date.now()) : null;
  const other = p ? p.k[p.acan] : undefined;
  const chain = chainOf(other);

  // Kendi davetini ya da zaten katıldığı zinciri açtıysa oraya gider
  const own = kod ? state.chains.find((c) => c.ortak?.kod === kod) : undefined;
  const mine = (where === 'mine' || where === 'joined') && own;
  useEffect(() => {
    if (!mine) return;
    dropInvite();
    router.replace('/');
    router.push({ pathname: '/together/[id]', params: { id: mine.id } });
  }, [mine]);

  if (!kod || (seen && (!p || !chain || !other || where === 'late' || where === 'used' || where === 'mine' || where === 'joined'))) {
    const offline = seen?.error === 'offline';
    const [title, text] = offline
      ? ['Davet açılamadı', 'İnternet bağlantısı yok gibi görünüyor. Bağlanınca yeniden dene.']
      : where === 'late'
        ? ['Bu davetin süresi doldu', 'Davetler 7 gün açık kalır. Arkadaşından yenisini iste.']
        : where === 'mine' || where === 'joined'
          ? ['Bu davet sende', 'Bağlantıyı arkadaşın açmalı.']
          : ['Bu davet artık açık değil', 'Geri çekilmiş, süresi dolmuş ya da başka biri katılmış olabilir. Arkadaşından yeni bir bağlantı iste.'];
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
  if (!seen || !chain || !other)
    return (
      <Screen>
        <View style={{ alignItems: 'center', paddingTop: 48 }}>
          <EmptySeat size={150} />
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 16, color: color.mute }}>Davetin açılıyor…</Txt>
        </View>
      </Screen>
    );

  const who = kimlik(other, null);
  if (picking && inside) return <Pick kod={kod} name={who.ad} theirs={{ name: chain.name, goal: chain.goal, quit: !!chain.quit }} onBack={() => setPicking(false)} />;
  return (
    <Screen
      ground={color.sand}
      footer={
        <>
          {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{cloud.error}</Txt>}
          <Button title={inside ? 'Katıl' : 'Google ile gir ve katıl'} disabled={cloud.status === 'none'} onPress={() => { setPicking(true); if (!inside) cloud.signIn(); }} />
          <Button title="Şimdi değil" look="text" onPress={leave} />
        </>
      }
    >
      <View style={{ flexDirection: 'row', justifyContent: 'center', paddingTop: 10 }}>
        <Enter x={-14}><FaceRing chain={chain} week={mondayOf(today)} today={today} pic={who.resim} size={140} /></Enter>
        <Enter x={14} delay={120}><EmptySeat size={140} label="Sen" /></Enter>
      </View>
      <Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 14 }}>{who.ad}{'\n'}seni çağırıyor</Txt>
      <Txt style={{ textAlign: 'center', marginTop: 8 }}>
        Zinciri: <Txt style={{ fontFamily: font.heavy }}>{chain.name}</Txt>, {goalText(chain.goal).toLocaleLowerCase('tr')}. Sen de kendi halkanı kapatırsın, boş gün ötekininkini bozmaz.
      </Txt>
      <Card style={{ backgroundColor: color.white, marginTop: 20, paddingVertical: 8 }}>
        <Txt kind="label" style={{ marginTop: 6 }}>Senden neyi görecek?</Txt>
        <WhatTheySee />
      </Card>
    </Screen>
  );
}

/** Yeni bir zincir ya da sürenlerden biri */
function Pick({ kod, name, theirs, onBack }: { kod: string; name: string; theirs: { name: string; goal: Goal; quit: boolean }; onBack: () => void }) {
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
      await together.join(kod, chain, name, add);
      dispatch({ type: 'enter' });
      dropInvite();
      router.replace('/');
    } catch (e) {
      setError((e as { code?: string })?.code === 'permission-denied' ? 'Davet bu arada kapanmış. Arkadaşından yeni bir bağlantı iste.' : whyNot(e));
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
      <Txt style={{ marginTop: 6 }}>Adı ve gün sayısı onunkiyle aynı olmak zorunda değil.</Txt>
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
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 10 }}>Seni böyle görecek</Txt>
      <Person pic={together.me.resim} name={together.me.ad} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
    </Screen>
  );
}
