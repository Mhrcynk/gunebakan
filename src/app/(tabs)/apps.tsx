import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../../ortak/dock';
import { Press } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Icon, Txt } from '@/components/ui';
import { mondayOf, toISO } from '@/lib/calendar';
import { useLook } from '@/lib/look';
import { openSister } from '@/lib/openSister';
import { Sister, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Girişsiz kullanılıyorsa kaydı yalnızca bu cihazdadır */
const here = (s: Sister) => {
  if (Platform.OS !== 'web') return false;
  try {
    return !!localStorage.getItem(`${s.id}/v1`);
  } catch {
    return false;
  }
};

/** Üç yan uygulama: ne işe yarar, bu hafta orada ne yapıldı */
export default function Apps() {
  const { state, today, cloud } = useStore();
  const { dark } = useLook();
  const week = toISO(mondayOf(today));
  const note = (s: Sister) => {
    const own = cloud.sisters[s.id];
    const done = own?.haftalar?.[week];
    if (done) return `Bu hafta: ${done}`;
    const chain = state.chains.find((c) => c.id === own?.zincir);
    if (chain) return `${chain.name} zincirine bağlı`;
    return own || here(s) ? 'Zincire bağlı değil' : 'Daha başlamadın';
  };
  return (
    <Screen>
      <View style={{ minHeight: 48, justifyContent: 'center' }}><Txt kind="display" accessibilityRole="header">Uygulamalar</Txt></View>
      <Txt style={{ marginTop: 6, marginBottom: 6 }}>Bir zincirin yanında duran üç küçük uygulama. Google ile giriş yaptıysan orada yaptığın gün zincirine kendiliğinden işlenir.</Txt>
      {SISTERS.map((s) => (
        <Press key={s.id} to={0.98} accessibilityRole="link" accessibilityLabel={`${s.name}. ${s.about}. ${note(s)}`} onPress={() => openSister(s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, padding: 16, marginTop: 12, backgroundColor: color[s.id] }}>
          <SvgXml xml={logoSvg(s.id, dark)} width={62} height={62} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.heavy, fontSize: 20, lineHeight: 26 }}>{s.name}</Txt>
            <Txt>{s.about}</Txt>
            <Txt kind="note" style={{ marginTop: 2 }}>{note(s)}</Txt>
          </View>
          <Icon name="next" />
        </Press>
      ))}
    </Screen>
  );
}
