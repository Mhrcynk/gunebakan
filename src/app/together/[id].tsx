import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { withChain } from '@/components/Gone';
import { AimCard, AimRow, DoneList } from '@/components/Aim';
import { PastWeeks } from '@/components/PastWeeks';
import { EmptySeat, FaceRing } from '@/components/Duo';
import { GroupRing, groupSize } from '@/components/GroupRing';
import { Press } from '@/components/motion';
import { PersonRow } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Back, Chevron, PageHead, Title } from '@/components/Head';
import { Button, sized, Txt } from '@/components/ui';
import { aimState } from '@/lib/aim';
import { formatDay, formatWeek, mondayOf, toISO } from '@/lib/calendar';
import { Chain, restsIn, statusText } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { closedIn, firstShared, friendLine, Group, type Mate, metLine, partsOf, rayLine, raySent, rayWeek, seatsOf, startsLine } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color, font } from '@/theme';
import { basHarf, iki, kucult } from '../../../ortak/dil';

/** Yalnızca ilk harf küçülür, ay adı büyük kalır */
const small1 = (t: string) => kucult(t[0]) + t.slice(1);
/** Kendi satırım: "Sen, 2 gün oldu". İngilizcede cümle zaten "You" ile başlıyorsa yinelenmez */
const mineLine = (t: string) => iki(`Sen, ${small1(t)}`, t.startsWith('You') ? t : `You, ${small1(t)}`);
const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Zincirin birlikte ekranı: grubun bu haftaki halkası ve herkes */
function TogetherScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cloud, together } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body={iki(`${chain.name} zincirini arkadaşlarınla yan yana yürütebilirsin.`, `You can run ${chain.name} side by side with your friends.`)} />;
  if (!chain.ortak?.kod) return <Redirect href={{ pathname: '/call/[id]', params: { id } }} />;
  const g = together.groupOf(chain);
  if (g) return <Together chain={chain} g={g} />;
  return (
    <Screen>
      <PageHead title={iki('Birlikte', 'Together')} onBack={back} />
      <Txt accessibilityLiveRegion="polite">{iki('Ortak kaydınız geliyor…', 'Your shared record is loading…')}</Txt>
      <Txt kind="note" style={{ marginTop: 6 }}>{iki('Gelmezse internetini kontrol et. Zincirin bu cihazda durur.', 'If it doesn’t come, check your internet. Your chain stays on this device.')}</Txt>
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
  // İzinli olduğun hafta halka sensiz sürer
  const rest = !alone && !soon && restsIn(chain, week);
  const [big, small] = alone ? [iki('Çağrın', 'Invitation'), iki('yolda', 'on its way')] : soon ? [formatDay(first), iki('haftası başlıyor', 'is your first week')] : rest ? [iki('Bu hafta', 'This week'), iki('izinlisin', 'you’re off')] : parts.length < 2 ? [iki('Şimdilik', 'For now'), iki('tek başına', 'on your own')] : closed === parts.length ? [iki('Hepiniz', 'All of you'), iki('kapattınız', 'closed it')] : closed ? [iki(`${closed} kişi`, `${closed} of you`), iki('kapattı', 'closed it')] : [iki('Bu hafta', 'This week'), iki('sürüyor', 'is under way')];
  const [error, setError] = useState('');
  const ray = rayLine(chain, g, week, today);
  // Satırda resim ve halka dışında kalan yer: sığmayan söz ikinci satıra inmez, kısası yazar
  const noteRoom = Math.min(width, 430) - 186;
  // Halkanın altında, "Halkanız kapandı" yazana kadar onun yerinde
  const met = sized((short) => metLine(parts, week, today, short), Math.min(width, 430) - 40);
  const send = (m: Mate, w: number) => {
    setError('');
    together.sendRay(chain, m, w).catch((e) => setError(whyNot(e)));
  };
  const s = aimState(chain, g, today);
  // Dört kişi ve zincirin ucundaki de tek ekrana sığsın
  const full = g.mates.length > 2;
  const face = width < 360 || full ? 40 : 48;
  const r = Math.min(full ? 58 : 76, (Math.min(width, 430) - 40 - groupSize(0, face)) / 2);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Back onPress={back} />
        <Txt kind="label" style={{ flex: 1, textAlign: 'center', marginRight: 29 }}>{formatWeek(week)}</Txt>
      </View>
      {/* Uzun ad küçülmek yerine ikinci satıra iner */}
      <Title lines={chain.name.length > 15 ? 2 : 1}>{iki(`${chain.name}, birlikte`, `${chain.name}, together`)}</Title>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <GroupRing r={r} face={face} slices={slices} label={alone ? iki('Halkanda çağırdığın arkadaşların yeri hazır', 'The seats of the friends you invited are ready in your ring') : soon ? iki(`${slices.length} kişilik halka, ${startsLine(chain, g, week)}`, `A ring for ${slices.length} people, ${startsLine(chain, g, week)}`) : iki(`${parts.length} kişilik halka, ${closed} kişi kapattı`, `A ring for ${parts.length} people, ${closed} closed it`)}>
          {rest || closed < parts.length || parts.length < 2 ? (
            <View style={{ alignItems: 'center' }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: full ? 18 : 22, lineHeight: full ? 23 : 28 }}>{big}</Txt>
              <Txt kind="note">{small}</Txt>
            </View>
          ) : null}
        </GroupRing>
      </View>
      {!rest && closed === parts.length && parts.length > 1 && <Txt kind="strong" style={{ textAlign: 'center' }}>{iki('Halkanız kapandı', 'Your shared ring closed')}</Txt>}
      {!!met && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center' }}>{met}</Txt>}
      <Box rows>
      <PersonRow tight={full} pic={together.me.resim} name={together.me.ad} note={ray || sized((short) => mineLine(statusText(chain, week, today, short)), noteRoom)} right={<FaceRing chain={chain} week={week} today={today} size={full ? 48 : 52} rays={!!ray && closedIn(chain, week)} />} />
      {g.mates.map((m) => {
        // Halkasını kapatana bir dokunuşla ışın gider, düğmenin yerine halkası geri gelir
        const w = rayWeek(m, g, today);
        const sent = w !== null && raySent(m, g, w);
        const note = w === null || sent || w === week ? basHarf(sent ? (w === week ? iki(`${friendLine(m.chain, week, today)}, ışın gönderdin`, `${friendLine(m.chain, week, today)}, you sent a ray`) : iki('geçen haftasına ışın gönderdin', 'you sent a ray for their last week')) : friendLine(m.chain, week, today)) : iki('Geçen hafta halkasını kapattı', 'Closed their ring last week');
        return (
          <PersonRow key={m.uid} tight={full} pic={m.resim} name={m.ad} note={note} label={`${m.ad}: ${note}`} onPress={friend(m.uid) ? () => router.push({ pathname: '/friend/[uid]', params: { uid: m.uid } }) : undefined} right={<FaceRing chain={m.chain} week={week} today={today} size={full ? 48 : 52} hot={!!m.chain.days[toISO(today)]} rays={sent && w === week} />} action={w !== null && !sent ? <Button small title={iki('Işın gönder', 'Send a ray')} accessibilityLabel={iki(`${m.ad} arkadaşına ışın gönder`, `Send a ray to ${m.ad}`)} onPress={() => send(m, w)} /> : undefined} />
        );
      })}
      {g.called.map((uid) => {
        const f = friend(uid);
        return <PersonRow key={uid} pic={f?.resim ?? ''} name={f?.ad ?? iki('Çağrılan arkadaş', 'Invited friend')} note={iki('Çağrıldı, yanıtı bekleniyor', 'Invited, waiting for a reply')} right={g.mine ? <Button small look="text" title={iki('Geri çek', 'Withdraw')} accessibilityLabel={iki(`${f?.ad ?? 'Arkadaşının'} çağrısını geri çek`, `Withdraw the invitation to ${f?.ad ?? 'your friend'}`)} onPress={() => together.uncall(chain, uid)} /> : undefined} />;
      })}
      {links.map((l) => (
        <Press key={l.kod} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/invite', params: { kod: l.kod } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -5 }}><EmptySeat size={52} /></View>
          <View style={{ flex: 1 }}><Txt style={{ fontFamily: font.heavy, fontSize: 17 }}>{iki('Gönderdiğin bağlantı', 'The link you sent')}</Txt><Txt kind="note">{iki('Açan arkadaşın bekleniyor', 'Waiting for your friend to open it')}</Txt></View>
          <Chevron />
        </Press>
      ))}
      </Box>
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
      {s?.kind === 'going' ? <Box rows><AimRow chain={chain} g={g} s={s} onPress={() => router.push({ pathname: '/aim-write/[id]', params: { id: chain.id } })} /></Box> : s ? <View style={{ marginTop: 14, marginBottom: 6 }}><AimCard chain={chain} g={g} s={s} /></View> : <Box rows><Row icon="uc" title={iki('Zincirin ucunda', 'At the end of the chain')} note={alone ? iki('Yapacağınız bir şey yaz', 'Something to do together') : iki('Yapacağınız bir şey yazın', 'Something to do together')} onPress={() => router.push({ pathname: '/aim-write/[id]', params: { id: chain.id } })} /></Box>}
      <DoneList chain={chain} many={!alone} />
      <PastWeeks chain={chain} g={g} />
      <Box rows><Row icon="ayar" title={iki('Birlikte ayarları', 'Together settings')} note={g.mine ? iki('Kişiler ve görünenler', 'People and what they see') : iki('Görünenler ve ayrılmak', 'What they see and leaving')} onPress={() => router.push({ pathname: '/group/[id]', params: { id: chain.id } })} /></Box>
    </Screen>
  );
}

export default withChain(TogetherScreen);
