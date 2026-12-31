import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { GroupRing } from '@/components/GroupRing';
import { Collapse, Press } from '@/components/motion';
import { Person } from '@/components/Person';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Back, Chevron } from '@/components/Head';
import { Button, Card, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { ruleOf, isLive, isWaiting } from '@/lib/chains';
import { friendLine, roomIn, seatsOf, sinceMonth } from '@/lib/together';
import { useStore } from '@/state/store';
import { Empty } from '@/components/Gone';
import { color, font } from '@/theme';
import { iki } from '../../../ortak/dil';

const back = () => (router.canGoBack() ? router.back() : router.replace('/friends'));

/** Bir arkadaşın: birlikte yürüyen zincirleriniz, bir zincirine çağırma, arkadaşlıktan çıkarma */
export default function FriendScreen() {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { state, today, together } = useStore();
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState(false);
  const f = together.friends?.find((x) => x.uid === uid);
  if (!f)
    return (
      <Screen>
        <Back onPress={back} />
        {together.friends ? <Empty main title={iki('Bu kişi listende yok', 'This person isn’t on your list')} body={iki('Arkadaşlıktan çıkmış ya da hesabını silmiş olabilir.', 'They may have left your list or deleted their account.')} /> : <Txt accessibilityLiveRegion="polite" style={{ marginTop: 40, textAlign: 'center', color: color.mute }}>{iki('Arkadaşların geliyor…', 'Your friends are loading…')}</Txt>}
      </Screen>
    );
  const week = mondayOf(today);
  const live = state.chains.filter((c) => isLive(c, today)).map((c) => ({ c, g: together.groupOf(c) }));
  const shared = live.flatMap(({ c, g }) => { const m = g?.mates.find((x) => x.uid === uid); return g && m ? [{ c, g, m }] : []; });
  const waiting = live.filter(({ g }) => g?.called.includes(uid));
  // Çağırabileceğim zincirler: başkasının başlattığı ya da dolu olan değil
  const open = live.filter(({ c, g }) => !shared.some((s) => s.c.id === c.id) && !waiting.some((w) => w.c.id === c.id) && (g ? g.mine && roomIn(g) > 0 : !c.ortak?.kod));
  const pair = shared.filter(({ g }) => g.mates.length === 1);
  const crowd = shared.length - pair.length;
  const leave = () => {
    together.unfriend(f);
    back();
  };
  return (
    <Screen>
      <Back onPress={back} style={{ marginBottom: 6 }} />
      <View accessible accessibilityRole="header"><Person pic={f.resim} name={f.ad} note={f.since === null ? undefined : iki(`${sinceMonth(f.since)} arkadaşsınız`, `Friends ${sinceMonth(f.since)}`)} size={84} big /></View>
      <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>{iki('Birlikte zincirleriniz', 'Your chains together')}</Txt>
      {!shared.length && !waiting.length && <Txt style={{ marginTop: 6 }}>{iki(`Daha yok. ${f.ad.split(' ')[0]} çağrını kabul edince burada belirir.`, `None yet. When ${f.ad.split(' ')[0]} accepts your invitation, it appears here.`)}</Txt>}
      <Box rows>{shared.map(({ c, g, m }) => (
        <Press key={c.id} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/together/[id]', params: { id: c.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingVertical: 8, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -2.25 }}><GroupRing r={19} slices={seatsOf(c, together.me, g, week, today)} /></View>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{c.name}</Txt>
            <Txt kind="note">{g.mates.length > 1 ? iki(`${g.mates.length + 1} kişi. `, `${g.mates.length + 1} people. `) : ''}{isWaiting(m.chain, today) ? '' : `${f.ad.split(' ')[0]} `}{friendLine(m.chain, week, today)}</Txt>
          </View>
          <Chevron />
        </Press>
      ))}
      {waiting.map(({ c }) => (
        <Row key={c.id} oneLine icon="zincir" title={c.name} note={iki('Çağırdın, yanıtı bekleniyor', 'Invited, waiting for a reply')} onPress={() => router.push({ pathname: '/together/[id]', params: { id: c.id } })} />
      ))}
      </Box>
      {!f.kod && <Box rows><Row icon="kisiEkle" title={iki('Listende kalsın', 'Keep them on your list')} note={iki('Ona bir bağlantı gönder', 'Send them a link')} onPress={() => router.push('/invite')} /></Box>}
      {shared.length > 0 && <Txt kind="note" style={{ marginTop: 14 }}>{iki(`${f.ad.split(' ')[0]} yalnızca bu zincirleri görür, ötekiler sende kalır.`, `${f.ad.split(' ')[0]} only sees these chains, the others stay yours.`)}</Txt>}
      <View style={{ marginTop: 22 }}>
          <Collapse open={!picking}><Button title={iki('Bir zincirine çağır', 'Invite to one of your chains')} onPress={() => setPicking(true)} /></Collapse>
          <Collapse open={picking}>
            <Txt kind="label" accessibilityRole="header">{iki('Hangi zincirine çağıracaksın?', 'Which chain will you invite them to?')}</Txt>
            {!open.length && <Txt style={{ marginTop: 6 }}>{iki('Çağırabileceğin başka zincir yok.', 'You have no other chain to invite them to.')}</Txt>}
            <Box rows>{open.map(({ c, g }) => <Row key={c.id} oneLine icon="zincir" title={c.name} note={g?.mates.length ? iki(`${g.mates.length + 1} kişi`, `${g.mates.length + 1} people`) : ruleOf(c, today)} onPress={() => router.push({ pathname: '/call/[id]', params: { id: c.id, kisi: uid } })} />)}
            <Row icon="zincir" title={iki('Yeni zincir ekle', 'Add a new chain')} note={iki('Sonra buradan çağırırsın', 'Then invite them from here')} onPress={() => router.push('/new')} /></Box>
          </Collapse>
      </View>
      <View style={{ marginTop: 10 }}>
        <Collapse open={!asking}><Button title={iki('Arkadaşlıktan çıkar', 'Remove friend')} look="text" onPress={() => setAsking(true)} /></Collapse>
        <Collapse open={asking}>
          <Card>
            <Txt kind="strong">{iki(`${f.ad} listenden çıksın mı?`, `Remove ${f.ad} from your list?`)}</Txt>
            <Txt style={{ marginTop: 4 }}>
              {iki(`Sen de onun listesinden çıkarsın.${pair.length ? ` İkinizin yürüttüğü ${pair.length > 1 ? 'zincirlerde' : `${pair[0].c.name} zincirinde`} birlikte yapmanız da biter, zincirin ve günlerin sende kalır.` : ''}${crowd ? ' Kalabalık zincirlerde ikiniz de kalırsınız, istersen zincirin birlikte ekranından ayrılırsın.' : ''}`, `You leave their list too.${pair.length ? ` Doing ${pair.length > 1 ? 'the chains you two share' : pair[0].c.name} together ends as well, your chain and your days stay with you.` : ''}${crowd ? ' In group chains you both stay, you can leave from the chain’s Together screen if you like.' : ''}`)}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <Button small title={iki('Evet, çıkar', 'Yes, remove')} onPress={leave} />
              <Button small title={iki('Vazgeç', 'Cancel')} look="text" onPress={() => setAsking(false)} />
            </View>
          </Card>
        </Collapse>
      </View>
    </Screen>
  );
}
