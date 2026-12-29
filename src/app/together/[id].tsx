import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptySeat, FaceRing } from '@/components/Duo';
import { GroupRing, groupSize } from '@/components/GroupRing';
import { Collapse, Press } from '@/components/motion';
import { Person, PersonRow, WhatTheySee } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, Card, fit, Icon, IconButton, Txt } from '@/components/ui';
import { formatWeek, mondayOf, toISO } from '@/lib/calendar';
import { Chain, statusText } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { andList, friendLine, Group, partsOf, roomIn, sharedWeeks, shortNames, weeksOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Zincirin birlikte ekranı: grubun bu haftaki halkası ve herkes */
export default function TogetherScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cloud, together } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={`${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.`} />;
  if (!chain.ortak?.kod) return <Redirect href={{ pathname: '/call/[id]', params: { id } }} />;
  const g = together.groupOf(chain);
  if (g) return <Together chain={chain} g={g} />;
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Birlikte</Txt>
      <Txt accessibilityLiveRegion="polite" style={{ marginTop: 10 }}>Ortak kaydınız geliyor…</Txt>
      <Txt kind="note" style={{ marginTop: 6 }}>Gelmezse internetini kontrol et. Zincirin bu cihazda durur.</Txt>
    </Screen>
  );
}

function Together({ chain, g }: { chain: Chain; g: Group }) {
  const { today, together } = useStore();
  const { width } = useStage();
  const [asking, setAsking] = useState(false);
  const [dropping, setDropping] = useState('');
  const week = mondayOf(today);
  const parts = partsOf(chain, together.me, g, week, today);
  const alone = !g.mates.length;
  const links = together.links.filter((l) => l.grup === g.kod && l.until > Date.now());
  const friend = (uid: string) => together.friends?.find((f) => f.uid === uid);
  // Çağrılanların yeri de halkada durur
  const slices = alone ? [...parts, ...g.called.map((uid) => ({ q: 0, pic: friend(uid)?.resim })), ...links.map(() => ({ q: 0 }))] : parts;
  const closed = parts.filter((p) => p.q >= 1).length;
  const [big, small] = alone ? ['Çağrın', 'yolda'] : parts.length < 2 ? ['Şimdilik', 'tek başına'] : closed === parts.length ? ['Hepiniz', 'kapattınız'] : closed ? [`${closed} kişi`, 'kapattı'] : ['Bu hafta', 'sürüyor'];
  const weeks = weeksOf(chain, g, today);
  const done = sharedWeeks(chain, g, today).length;
  const face = width < 360 ? 40 : 48;
  const r = Math.min(76, (Math.min(width, 430) - 40 - groupSize(0, face)) / 2);
  const names = andList(shortNames(g.mates.map((m) => m.ad)));
  const spare = roomIn(g);
  const gone = g.mates.find((m) => m.uid === dropping);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
        <Txt kind="label" style={{ flex: 1, textAlign: 'center', marginRight: 34 }}>{formatWeek(week)}</Txt>
      </View>
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(`${chain.name}, birlikte`, width - 48, 34)}>{chain.name}, birlikte</Txt>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <GroupRing r={r} face={face} slices={slices} label={alone ? 'Halkanda çağırdığın arkadaşların yeri hazır' : `${parts.length} kişilik halka, ${closed} kişi kapattı`}>
          {closed < parts.length || parts.length < 2 ? (
            <View style={{ alignItems: 'center' }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 22, lineHeight: 28 }}>{big}</Txt>
              <Txt kind="note">{small}</Txt>
            </View>
          ) : null}
        </GroupRing>
      </View>
      {closed === parts.length && parts.length > 1 && <Txt kind="strong" style={{ textAlign: 'center' }}>Halkanız kapandı</Txt>}
      <PersonRow pic={together.me.resim} name={together.me.ad} note={`Sen, ${statusText(chain, week, today).toLocaleLowerCase('tr')}`} right={<FaceRing chain={chain} week={week} today={today} size={52} />} />
      {g.mates.map((m) => (
        <PersonRow key={m.uid} pic={m.resim} name={m.ad} note={friendLine(m.chain, week, today)} label={`${m.ad}: ${friendLine(m.chain, week, today)}`} onPress={friend(m.uid) ? () => router.push({ pathname: '/friend/[uid]', params: { uid: m.uid } }) : undefined} right={<FaceRing chain={m.chain} week={week} today={today} size={52} hot={!!m.chain.days[toISO(today)]} />} />
      ))}
      {g.called.map((uid) => {
        const f = friend(uid);
        return <PersonRow key={uid} pic={f?.resim ?? ''} name={f?.ad ?? 'Çağrılan arkadaş'} note="Çağrıldı, yanıtı bekleniyor" right={g.mine ? <Button small look="text" title="Geri çek" accessibilityLabel={`${f?.ad ?? 'Arkadaşının'} çağrısını geri çek`} onPress={() => together.uncall(chain, uid)} /> : undefined} />;
      })}
      {links.map((l) => (
        <Press key={l.kod} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/invite', params: { kod: l.kod } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -4 }}><EmptySeat size={56} /></View>
          <View style={{ flex: 1 }}><Txt style={{ fontFamily: font.heavy, fontSize: 17 }}>Gönderdiğin bağlantı</Txt><Txt kind="note">Açan arkadaşın bekleniyor</Txt></View>
          <Icon name="next" />
        </Press>
      ))}
      {g.mine && spare > 0 && <Row icon="kisiEkle" title="Birini daha çağır" note={`${spare} kişilik yer var`} onPress={() => router.push({ pathname: '/call/[id]', params: { id: chain.id } })} />}
      {weeks.length > 0 && <Row icon="zincir" title="Birlikte zinciriniz" note={done ? `${done} haftayı hep birlikte kapattınız` : 'Hepiniz kapatınca o hafta boyanır'} onPress={() => router.push({ pathname: '/weeks/[id]', params: { id: chain.id } })} />}
      <Txt kind="label" style={{ marginTop: 26, marginBottom: 10 }}>Seni böyle görüyorlar</Txt>
      <Person pic={together.me.resim} name={together.me.ad} note={`${chain.name} zinciri`} right={<Button small look="outline" title="Değiştir" accessibilityLabel="Adını ve resmini değiştir" onPress={() => router.push('/profile')} />} />
      <Txt kind="label" style={{ marginTop: 24 }}>Senden neyi görüyorlar?</Txt>
      <WhatTheySee />
      {g.mine && g.mates.length > 1 && (
        <View style={{ marginTop: 22 }}>
          <Txt kind="label">Birini çıkarmak istersen</Txt>
          <Collapse open={!gone}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{g.mates.map((m) => <Button key={m.uid} small look="outline" title={m.ad} accessibilityLabel={`${m.ad} zincirden çıksın`} onPress={() => setDropping(m.uid)} />)}</View>
          </Collapse>
          <Collapse open={!!gone}>
            <Card style={{ marginTop: 10 }}>
              <Txt kind="strong">{gone?.ad} zincirden çıksın mı?</Txt>
              <Txt style={{ marginTop: 4 }}>Payı grup halkasından kalkar, kendi zinciri onda durur. Uygulamayı açınca çıktığını görür.</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                <Button small title="Evet, çıkar" onPress={() => (together.drop(chain, dropping), setDropping(''))} />
                <Button small title="Vazgeç" look="text" onPress={() => setDropping('')} />
              </View>
            </Card>
          </Collapse>
        </View>
      )}
      <View style={{ marginTop: 22 }}>
        <Collapse open={!asking}><Button title={alone ? 'Vazgeç, çağrıyı kapat' : 'Birlikte yapmayı bırak'} look="outline" onPress={() => setAsking(true)} /></Collapse>
        <Collapse open={asking}>
          <Card>
            <Txt kind="strong">{alone ? 'Çağrı kapansın mı?' : `${names} ile birlikte yapmayı bırakıyor musun?`}</Txt>
            <Txt style={{ marginTop: 4 }}>
              {alone
                ? 'Çağırdıkların artık katılamaz. Zincirin olduğu gibi sürer.'
                : g.mates.length > 1
                  ? 'Zincirin ve günlerin sende kalır. Ötekiler kendi aralarında sürdürür, ayrıldığını görürler.'
                  : 'Zincirin ve günlerin sende kalır. Bu zincirde birbirinizi göremezsiniz, birlikte kapanan haftaların işareti kalkar. Arkadaşlığınız sürer.'}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <Button small title={alone ? 'Evet, kapat' : 'Evet, bırak'} onPress={() => (together.end(chain), router.dismissTo('/'))} />
              <Button small title="Vazgeç" look="text" onPress={() => setAsking(false)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}
