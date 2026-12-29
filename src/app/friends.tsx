import { router } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { EmptySeat } from '@/components/Duo';
import { Press } from '@/components/motion';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { Button, Icon, IconButton, Txt } from '@/components/ui';
import { mondayOf } from '@/lib/calendar';
import { goalText } from '@/lib/chains';
import { freeChains, friendLine } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Kiminle hangi zinciri yürütüyorsun, bekleyen davetler ve arkadaş çağırabileceğin zincirler */
export default function Friends() {
  const { state, today, together } = useStore();
  const tied = state.chains.filter((c) => c.ortak?.kod);
  const free = freeChains(state.chains, today);
  const open = (id: string) => router.push({ pathname: '/together/[id]', params: { id } });
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 8 }}>{tied.length ? 'Arkadaşların' : 'Arkadaş ekle'}</Txt>
      {!tied.length && <Txt>Bir zinciri arkadaşınla yan yana yürütebilirsin. Herkes kendi halkasını kapatır, boş gün ötekininkini bozmaz.</Txt>}
      {tied.map((c) => {
        const f = together.friendOf(c);
        const pair = together.pairOf(c);
        const name = f?.ad ?? c.ortak?.ad ?? (pair && Date.now() >= pair.bitis ? 'Davetin süresi doldu' : 'Arkadaşın bekleniyor');
        return (
          <Press key={c.id} to={0.985} accessibilityRole="button" onPress={() => open(c.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.line }}>
            {f ? <Avatar pic={f.resim} size={52} /> : <View style={{ margin: -4 }}><EmptySeat size={60} /></View>}
            <View style={{ flex: 1 }}>
              <Txt style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{name}</Txt>
              <Txt kind="note">{f ? `${c.name}, ${friendLine(f.chain, mondayOf(today), today)}` : c.name}</Txt>
            </View>
            <Icon name="next" />
          </Press>
        );
      })}
      {free.length > 0 && <Txt kind="label" accessibilityRole="header" style={{ marginTop: 26 }}>{tied.length ? 'Başka bir zincirine çağır' : 'Hangi zincirine çağıracaksın?'}</Txt>}
      {free.map((c) => <Row key={c.id} icon="zincir" title={c.name} note={goalText(c.goal)} onPress={() => open(c.id)} />)}
      {!free.length && !tied.length && <Button title="Önce bir zincir ekle" icon="plus" onPress={() => router.replace('/new')} style={{ marginTop: 20 }} />}
    </Screen>
  );
}
