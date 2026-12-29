import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chainYear, Day, weeksOfYear } from '@/lib/calendar';
import { BLANK } from '@/lib/chains';
import { openPrivacy } from '@/lib/openSister';
import { COLUMN, useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import { Brand } from './Brand';
import { Figure, WIDE } from './Figure';
import { Enter } from './motion';
import { SketchRing } from './SketchRing';
import { Button, Txt } from './ui';

/** İlk açılış: önce ne olduğu, sonra giriş. Zincirler burada görünmez. */
export function Welcome({ today, waiting }: { today: Day; waiting: boolean }) {
  const { cloud, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height, split, full } = useStage();
  // Halka bir kez kendi kendine çizilir: uygulamanın yaptığı iş budur
  const [play] = useState({ key: 1, index: 3, closes: true });
  const google = cloud.status === 'out';
  // Kısa ekranda (tarayıcı çubukları açıkken) çizim küçülür ki düğmeler görünsün; yine sığmazsa sayfa kayar
  const sky = Math.max(140, Math.min(height * 0.42, height - insets.top - 450));
  const r = Math.min(88, sky * 0.27);
  const left = (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top, paddingBottom: Math.max(18, insets.bottom), justifyContent: 'space-between' }}>
      <View style={{ height: sky }}>{!waiting && <SketchRing width={width} height={sky} cx={width / 2} cy={sky * 0.6} r={r} n={4} goal={4} hot play={play} />}</View>
      {!waiting && (
        <Enter y={12} slow style={{ paddingHorizontal: 24 }}>
          <Brand size={Math.min(34, width * 0.086)} />
          <Txt style={{ marginTop: 10, fontSize: 17.5, lineHeight: 25 }}>Haftada kaç gün, sen seç. Yaptığın ya da uzak durduğun her gün bir parça olur, parçalar halkayı kapatır.</Txt>
          <View style={{ marginTop: 28, gap: 8 }}>
            {google ? (
              <>
                <Button title="Google ile giriş yap" onPress={cloud.signIn} />
                <Button title="Girişsiz dene" look="outline" onPress={() => dispatch({ type: 'enter' })} />
              </>
            ) : (
              <Button title="Başla" onPress={() => dispatch({ type: 'enter' })} />
            )}
            <Button title="Nasıl çalışır?" look="text" onPress={() => router.push('/how')} />
          </View>
          {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 6 }}>{cloud.error}</Txt>}
          {google && <Txt kind="note" style={{ marginTop: 6, textAlign: 'center', color: color.mute }}>Giriş yapınca zincirlerin telefonda da bilgisayarda da açılır. Girişsiz kayıtlar yalnızca bu cihazda durur.</Txt>}
          {google && <Button small title="Gizlilik" look="text" onPress={openPrivacy} style={{ alignSelf: 'center' }} />}
        </Enter>
      )}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', backgroundColor: color.sand }}>
      <View style={{ width: split ? COLUMN : width }}>{left}</View>
      {split && (
        <View style={styles.year}>
          <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today) + (new Date(today).getUTCMonth() === 11 ? 1 : 0))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({ year: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.white, borderLeftWidth: 3, borderColor: color.ink } });
