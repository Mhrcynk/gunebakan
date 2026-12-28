import { SofiaSans_400Regular } from '@expo-google-fonts/sofia-sans/400Regular';
import { SofiaSans_500Medium } from '@expo-google-fonts/sofia-sans/500Medium';
import { SofiaSans_600SemiBold } from '@expo-google-fonts/sofia-sans/600SemiBold';
import { SofiaSans_700Bold } from '@expo-google-fonts/sofia-sans/700Bold';
import { SofiaSansExtraCondensed_700Bold_Italic } from '@expo-google-fonts/sofia-sans-extra-condensed/700Bold_Italic';
import { SofiaSansExtraCondensed_800ExtraBold_Italic } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold_Italic';
import { useFonts } from 'expo-font';
import { router, Stack, usePathname } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, Platform, View } from 'react-native';

import { Txt } from '@/components/ui';
import { onReminderTap, syncReminders } from '@/lib/notifications';
import { toDay } from '@/lib/calendar';
import { COLUMN, useStage } from '@/lib/stage';
import { collectWidgetMarks, syncWidget } from '@/lib/widget';
import { StoreProvider, useStore } from '@/state/store';
import { color } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Kayıt değiştikçe bildirim ve widget'ı tazeler; dışarıdan gelen işaretleri içeri alır */
function Sync() {
  const { state, today, dispatch, markDay } = useStore();
  const merged = useRef(false);
  const mark = useRef(markDay);
  mark.current = markDay;

  useEffect(() => {
    const pull = async () => {
      const marks = await collectWidgetMarks();
      if (marks.length) dispatch({ type: 'merge', marks });
      merged.current = true;
    };
    pull();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && pull());
    return () => sub.remove();
  }, [dispatch]);

  useEffect(
    () =>
      onReminderTap((tap) => {
        if (tap.mark) mark.current(tap.chainId, tap.mark, toDay(tap.day));
        else router.navigate('/');
      }),
    [],
  );

  useEffect(() => {
    // Art arda gelen değişiklikleri tek seferde işle; widget işaretleri alınmadan üstüne yazma
    const timer = setTimeout(() => {
      syncReminders(state.chains, today, state.reminders);
      if (merged.current) syncWidget(state.chains, today);
    }, 600);
    return () => clearTimeout(timer);
  }, [state.chains, state.reminders, today]);
  return null;
}

function Screens() {
  const { ready, saveFailed } = useStore();
  const { desk } = useStage();
  const path = usePathname();
  const column = desk && !path.startsWith('/chain');
  useEffect(() => {
    if (ready || saveFailed) SplashScreen.hideAsync().catch(() => {});
  }, [ready, saveFailed]);
  if (!ready) {
    return saveFailed ? (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: color.white }}>
        <Txt kind="title">Kayıtların okunamadı</Txt>
        <Txt style={{ marginTop: 10 }}>Silinmediler. Uygulamayı kapatıp yeniden aç. Sorun sürerse telefonu yeniden başlat.</Txt>
      </View>
    ) : null;
  }
  return (
    <>
      <Sync />
      <View style={{ flex: 1, backgroundColor: column ? color.side : color.white }}>
      <View style={{ flex: 1, width: '100%', maxWidth: column ? COLUMN : undefined, alignSelf: 'center' }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.white } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="day/[id]" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="closing/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="chain/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="new-year" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="finish/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="comeback/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="sunday/[id]" options={{ animation: 'fade' }} />
      </Stack>
      </View>
      </View>
    </>
  );
}

export default function Layout() {
  const [loaded, failed] = useFonts({
    SofiaSans_400Regular,
    SofiaSans_500Medium,
    SofiaSans_600SemiBold,
    SofiaSans_700Bold,
    SofiaSansExtraCondensed_700Bold_Italic,
    SofiaSansExtraCondensed_800ExtraBold_Italic,
  });
  useEffect(() => {
    if (Platform.OS !== 'web') ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }, []);
  if (!loaded && !failed) return null;
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Screens />
    </StoreProvider>
  );
}
