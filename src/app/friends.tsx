import { router } from 'expo-router';
import { View } from 'react-native';

import { EmptySeat } from '@/components/Duo';
import { Press } from '@/components/motion';
import { Calls } from '@/components/News';
import { PersonRow } from '@/components/Person';
import { Screen } from '@/components/Screen';
import { SignInFirst } from '@/components/SignInFirst';
import { Button, Icon, IconButton, Txt } from '@/components/ui';
import { DAY, formatDay, localToday, mondayOf } from '@/lib/calendar';
import { andList, friendLine } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Bağlantının ne kadar daha açık olduğu */
const linkNote = (until: number, zincir?: string) => {
  const left = Math.ceil((until - Date.now()) / DAY);
  const when = left < 1 ? 'Süresi doldu' : left === 1 ? 'Yarın kapanır' : `${formatDay(localToday(new Date(until)))} gününe kadar açık`;
  return zincir ? `${zincir}. ${when}` : when;
};

/** Kişi kişi arkadaşların, gelen çağrılar ve yanıt bekleyen bağlantılar */
export default function Friends() {
  const { state, today, cloud, together } = useStore();
  if (cloud.status !== 'in') return <SignInFirst onBack={back} body="Arkadaşını bir kez eklersin, sonra istediğin zinciri yan yana yürütürsünüz." />;
  const { friends, links } = together;
  const none = !!friends && !friends.length && !links.length;
  const note = (uid: string) => {
    const shared = state.chains.flatMap((c) => { const m = together.withOthers(c)?.mates.find((x) => x.uid === uid); return m ? [{ name: c.name, chain: m.chain }] : []; });
    if (!shared.length) return 'Birlikte yürüttüğünüz zincir yok';
    // Birkaç zincir varsa bugün yaptığı söylenir, kalan günler kendi sayfasındadır
    if (shared.length === 1) return `${shared[0].name}, ${friendLine(shared[0].chain, mondayOf(today), today)}`;
    return `${andList(shared.map((s) => s.name))} zincirlerinde birliktesiniz`;
  };
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 8 }}>{none ? 'Arkadaş ekle' : 'Arkadaşların'}</Txt>
      {none && (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <EmptySeat size={150} />
          <Txt style={{ textAlign: 'center', marginTop: 10 }}>Arkadaşına bir bağlantı gönder. Kabul edince burada belirir, onu istediğin zincirine çağırırsın.</Txt>
        </View>
      )}
      {!friends && <Txt accessibilityLiveRegion="polite" style={{ color: color.mute }}>Arkadaşların geliyor…</Txt>}
      {together.closed && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginBottom: 6 }}>Arkadaş listesi şu an açılamıyor. Biraz sonra yeniden dene.</Txt>}
      <Calls />
      {friends?.map((f) => <PersonRow key={f.uid} pic={f.resim} name={f.ad} note={note(f.uid)} onPress={() => router.push({ pathname: '/friend/[uid]', params: { uid: f.uid } })} />)}
      {links.length > 0 && <Txt kind="label" accessibilityRole="header" style={{ marginTop: 24 }}>Yanıt bekleyenler</Txt>}
      {links.map((l) => (
        <Press key={l.kod} to={0.985} accessibilityRole="button" onPress={() => router.push({ pathname: '/invite', params: { kod: l.kod } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.line }}>
          <View style={{ margin: -4 }}><EmptySeat size={56} /></View>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>Gönderdiğin bağlantı</Txt>
            <Txt kind="note">{linkNote(l.until, l.zincir)}</Txt>
          </View>
          <Icon name="next" />
        </Press>
      ))}
      {!!friends && <Button title={none ? 'Bağlantı hazırla' : 'Arkadaş ekle'} look={none ? 'solid' : 'outline'} icon="plus" onPress={() => router.push('/invite')} style={{ marginTop: 24 }} />}
    </Screen>
  );
}
