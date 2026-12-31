import { router } from 'expo-router';
import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../../ortak/dock';
import { Box } from '@/components/Box';
import { Screen } from '@/components/Screen';
import { TabHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { mondayOf, toISO } from '@/lib/calendar';
import { useLook } from '@/lib/look';
import { openSister } from '@/lib/openSister';
import { Sister, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color } from '@/theme';

/** Girişsiz kullanılıyorsa kaydı yalnızca bu cihazdadır */
const here = (s: Sister) => {
  if (Platform.OS !== 'web') return false;
  try {
    return !!localStorage.getItem(`${s.id}/v1`);
  } catch {
    return false;
  }
};

/** Üç yan uygulama, Bugün'deki zincirler gibi kendi kutusunda: ne işe yarar, bu hafta orada ne yapıldı, kendi renginde düğmesi */
export default function Apps() {
  const { state, today, cloud } = useStore();
  const { dark } = useLook();
  const week = toISO(mondayOf(today));
  return (
    <Screen>
      <TabHead title="Uygulamalar" />
      <Txt style={{ marginTop: 6, marginBottom: 6 }}>Zincirinin yanında duran üç küçük uygulama. {cloud.status === 'in' ? 'Orada yaptığın gün zincirine işlenir.' : 'Google ile giriş yaparsan orada yaptığın gün zincirine işlenir.'}</Txt>
      {SISTERS.map((s) => {
        const own = cloud.sisters[s.id];
        const chain = state.chains.find((c) => c.id === own?.zincir);
        const done = own?.haftalar?.[week];
        const begun = !!own || here(s);
        const note = done ? `Bu hafta: ${done}` : chain ? `${chain.name} zincirine bağlı` : begun ? 'Zincire bağlı değil' : 'Henüz başlamadın';
        return (
          <Box key={s.id} style={{ marginTop: 12, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <SvgXml xml={logoSvg(s.id, dark)} width={56} height={56} />
              <View style={{ flex: 1 }}>
                <Txt kind="strong" accessibilityRole="header" aria-level={2} style={{ fontSize: 18 }}>{s.name}</Txt>
                <Txt kind="note">{s.about}</Txt>
              </View>
            </View>
            <Txt style={{ marginTop: 8, fontSize: 15, lineHeight: 21 }}>{note}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Button small accessibilityRole="link" title={begun ? 'Devam et' : 'Başla'} accessibilityLabel={`${s.name}: ${begun ? 'devam et' : 'başla'}`} hue={{ boya: color[`${s.id}Boya`], tara: color[`${s.id}Tara`] }} onPress={() => openSister(s)} style={{ flexGrow: 1 }} />
              {!!chain && <Button small look="outline" title="Zincire git" accessibilityLabel={`${chain.name} zincirine git`} onPress={() => router.push({ pathname: '/chain/[id]', params: { id: chain.id } })} />}
            </View>
          </Box>
        );
      })}
    </Screen>
  );
}
