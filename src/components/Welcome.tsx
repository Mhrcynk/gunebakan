import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chainYear, Day, weeksOfYear } from '@/lib/calendar';
import { type Lang, setLanguage } from '@/lib/language';
import { BLANK } from '@/lib/chains';
import { openPrivacy } from '@/lib/openSister';
import { COLUMN, useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import { Aura } from './Aura';
import { Brand } from './Brand';
import { topRoom } from './Head';
import { Figure, WIDE } from './Figure';
import { Enter } from './motion';
import { Slides } from './Slides';
import { Button, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** İlk açılış: önce ne olduğu, sonra giriş. Zincirler burada görünmez. */
export function Welcome({ today, waiting }: { today: Day; waiting: boolean }) {
  const { cloud, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height, split, full } = useStage();
  const google = cloud.status === 'out';
  // Kısa ekranda (tarayıcı çubukları açıkken) çizim küçülür ki düğmeler görünsün; yine sığmazsa sayfa kayar
  const art = Math.max(120, Math.min(252, height - insets.top - 600));
  const left = (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top, paddingBottom: Math.max(18, insets.bottom), justifyContent: 'space-between' }}>
      <Aura id="giris" top={topRoom(insets.top) + 74 + art / 2} power={0.8} />
      <View style={{ paddingHorizontal: 24, paddingTop: 16 }}><Brand size={22} /></View>
      {!waiting && <Slides width={split ? COLUMN - 3 : width} art={art} />}
      {!waiting && (
        <Enter y={12} slow style={{ paddingHorizontal: 24 }}>
          <View style={{ marginTop: 6, gap: 12 }}>
            {google ? (
              <>
                <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} />
                <Button title={iki('Girişsiz dene', 'Try without signing in')} look="outline" onPress={() => dispatch({ type: 'enter' })} />
              </>
            ) : (
              <Button title={iki('Başla', 'Start')} onPress={() => dispatch({ type: 'enter' })} />
            )}
          </View>
          {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 6 }}>{cloud.error}</Txt>}
          {google && <Txt kind="note" style={{ marginTop: 12, textAlign: 'center' }}>{iki('Girişsiz kayıtlar yalnızca bu cihazda durur.', 'Without signing in, your record stays only on this device.')}</Txt>}
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            <Button small title={iki('Nasıl çalışır?', 'How it works')} look="text" onPress={() => router.push('/how')} />
            {google && <Button small title={iki('Gizlilik', 'Privacy')} look="text" onPress={openPrivacy} />}
            {/* Öteki dilin adı kendi dilinde yazar, okuyamayan da bulur */}
            <Button small title={iki('English', 'Türkçe')} look="text" onPress={() => setLanguage(iki<Lang>('en', 'tr'))} />
          </View>
        </Enter>
      )}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', backgroundColor: color.white }}>
      <View style={{ width: split ? COLUMN : width }}>{left}</View>
      {split && (
        <View style={styles.year}>
          <Figure chain={BLANK} weeks={weeksOfYear(chainYear(today) + (new Date(today).getUTCMonth() === 11 ? 1 : 0))} today={today} scale={Math.min((full - COLUMN - 60) / WIDE.width, (height - 80) / WIDE.height)} wide />
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({ year: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.white, borderLeftWidth: 1, borderColor: color.line } });
