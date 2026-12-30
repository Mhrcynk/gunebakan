import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { AimRow } from '@/components/Aim';
import { EmptySeat, FaceRing } from '@/components/Duo';
import { GroupRing, groupSize } from '@/components/GroupRing';
import { Press } from '@/components/motion';
import { PersonRow } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, fit, Icon, IconButton, Txt } from '@/components/ui';
import { aimState } from '@/lib/aim';
import { formatDay, formatWeek, mondayOf, toISO } from '@/lib/calendar';
import { Chain, statusText } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { firstShared, friendLine, Group, partsOf, seatsOf, sharedWeeks, startsLine, weeksOf } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Yalnızca ilk harf küçülür, ay adı büyük kalır */
const small1 = (t: string) => t[0].toLocaleLowerCase('tr') + t.slice(1);
const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Zincirin birlikte ekranı: grubun bu haftaki halkası ve herkes */
function TogetherScreen() {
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
  const week = mondayOf(today);
  const parts = partsOf(chain, together.me, g, week, today);
  const alone = !g.mates.length;
  const links = together.links.filter((l) => l.grup === g.kod && l.until > Date.now());
  const friend = (uid: string) => together.friends?.find((f) => f.uid === uid);
  // Çağrılanların yeri de halkada durur
  const slices = alone ? [...seatsOf(chain, together.me, g, week, today), ...g.called.map((uid) => ({ q: 0, pic: friend(uid)?.resim })), ...links.map(() => ({ q: 0, empty: true }))] : seatsOf(chain, together.me, g, week, today);
  // İkinci kişinin de başladığı hafta: ortak halka o zaman başlar
  const first = firstShared(chain, g) ?? week;
  const soon = !alone && first > week;
  const closed = parts.filter((p) => p.q >= 1).length;
  const [big, small] = alone ? ['Çağrın', 'yolda'] : soon ? [formatDay(first), 'haftası başlıyor'] : parts.length < 2 ? ['Şimdilik', 'tek başına'] : closed === parts.length ? ['Hepiniz', 'kapattınız'] : closed ? [`${closed} kişi`, 'kapattı'] : ['Bu hafta', 'sürüyor'];
  const weeks = weeksOf(chain, g, today);
  const done = sharedWeeks(chain, g, today).length;
  const s = aimState(chain, g, today);
  // Dört kişi ve zincirin ucundaki de tek ekrana sığsın
  const full = g.mates.length > 2;
  const face = width < 360 || full ? 40 : 48;
  const r = Math.min(full ? 58 : 76, (Math.min(width, 430) - 40 - groupSize(0, face)) / 2);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
        <Txt kind="label" style={{ flex: 1, textAlign: 'center', marginRight: 34 }}>{formatWeek(week)}</Txt>
      </View>
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit(`${chain.name}, birlikte`, width - 48, 34)}>{chain.name}, birlikte</Txt>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <GroupRing r={r} face={face} slices={slices} label={alone ? 'Halkanda çağırdığın arkadaşların yeri hazır' : soon ? `${slices.length} kişilik halka, ${startsLine(chain, g, week)}` : `${parts.length} kişilik halka, ${closed} kişi kapattı`}>
          {closed < parts.length || parts.length < 2 ? (
            <View style={{ alignItems: 'center' }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 22, lineHeight: 28 }}>{big}</Txt>
              <Txt kind="note">{small}</Txt>
            </View>
          ) : null}
        </GroupRing>
      </View>
      {closed === parts.length && parts.length > 1 && <Txt kind="strong" style={{ textAlign: 'center' }}>Halkanız kapandı</Txt>}
      <PersonRow tight={full} pic={together.me.resim} name={together.me.ad} note={`Sen, ${small1(statusText(chain, week, today))}`} right={<FaceRing chain={chain} week={week} today={today} size={full ? 48 : 52} />} />
      {g.mates.map((m) => (
        <PersonRow key={m.uid} tight={full} pic={m.resim} name={m.ad} note={friendLine(m.chain, week, today)} label={`${m.ad}: ${friendLine(m.chain, week, today)}`} onPress={friend(m.uid) ? () => router.push({ pathname: '/friend/[uid]', params: { uid: m.uid } }) : undefined} right={<FaceRing chain={m.chain} week={week} today={today} size={full ? 48 : 52} hot={!!m.chain.days[toISO(today)]} />} />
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
      {s ? <AimRow chain={chain} g={g} s={s} onPress={() => router.push({ pathname: alone ? '/aim/[id]' : '/weeks/[id]', params: { id: chain.id } })} /> : <Row icon="bayrak" title="Zincirin ucunda" note={alone ? 'Halkalar kapanınca yapacağın bir şey yaz' : 'Halkalar kapanınca ne yapacaksınız?'} onPress={() => router.push({ pathname: '/aim-write/[id]', params: { id: chain.id } })} />}
      {!s && weeks.length > 0 && <Row icon="zincir" title="Geçen haftalarınız" note={done ? `${done} haftayı hep birlikte kapattınız` : 'Hepiniz kapatınca o hafta boyanır'} onPress={() => router.push({ pathname: '/weeks/[id]', params: { id: chain.id } })} />}
      <Row icon="ayar" title="Birlikte ayarları" note={g.mine ? 'Çağır, çıkar, ne görünür' : 'Ne görünür, bırak'} onPress={() => router.push({ pathname: '/group/[id]', params: { id: chain.id } })} />
    </Screen>
  );
}

export default withChain(TogetherScreen);
