import { router } from 'expo-router';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { dockVerisi, halkalar, kucukSvg } from '../../ortak/dock';
import { Press } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Switch } from '@/components/Switch';
import { IconButton, Txt } from '@/components/ui';
import { toISO } from '@/lib/calendar';
import { openSister } from '@/lib/openSister';
import { SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';

/** Güneşe dokununca hangi yan uygulamalar dursun. Adına dokununca açılır, anahtar yalnızca oradan kaldırır */
export default function Apps() {
  const { state, today, cloud, dispatch } = useStore();
  const day = toISO(today);
  const rings = halkalar(dockVerisi(state.chains, cloud.sisters, day), day);
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.dismissTo('/settings')} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Uygulamalar</Txt>
      <Txt style={{ marginTop: 8, marginBottom: 14 }}>Alttaki güneşe dokununca bunlar açılır. Kullanmadığını buradan kaldırırsın, kaydı silinmez.</Txt>
      {SISTERS.map((s) => {
        const chain = state.chains.find((c) => c.id === cloud.sisters[s.id]?.zincir);
        const on = state.dock[s.id] !== false;
        return (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: color.line }}>
            <Press to={0.985} accessibilityRole="link" accessibilityLabel={`${s.name} uygulamasını aç`} onPress={() => openSister(s)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 10 }}>
              <SvgXml xml={kucukSvg(s.id, rings[s.id])} width={44} height={44} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{s.name}</Txt>
                <Txt kind="note">{chain ? `“${chain.name}” zincirine bağlı` : s.about}</Txt>
              </View>
            </Press>
            <Press to={0.95} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`${s.name} güneşin yanında dursun`} onPress={() => dispatch({ type: 'dock', id: s.id, on: !on })} style={{ minHeight: 56, paddingLeft: 14, justifyContent: 'center' }}>
              <Switch on={on} />
            </Press>
          </View>
        );
      })}
    </Screen>
  );
}
