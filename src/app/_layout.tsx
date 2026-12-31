import { router, Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { surumIzle } from '../../ortak/surum';
import { Oops } from '@/components/Oops';
import { Root } from '@/components/Root';
import { Txt } from '@/components/ui';
import { useFontsReady } from '@/lib/fonts';
import { useLanguage } from '@/lib/language';
import { onReminderTap, syncReminders } from '@/lib/notifications';
import { toDay } from '@/lib/calendar';
import { collectWidgetMarks, syncWidget } from '@/lib/widget';
import { StoreProvider, useStore } from '@/state/store';
import { color } from '@/theme';
import { iki } from '../../ortak/dil';

export { Oops as ErrorBoundary };

SplashScreen.preventAutoHideAsync().catch(() => {});
// Tarayıcıda yeni sürüm, ana ekranda ya da tanıtımda birkaç saniye dokunulmayınca gelir; yan uygulamaların yenisi de arkada alınır
if (Platform.OS === 'web') surumIzle('/gunebakan/', () => window.location.pathname === '/gunebakan/' && !window.location.search);

/** Kayıt değiştikçe bildirim ve widget’ı tazeler; dışarıdan gelen işaretleri içeri alır */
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
      syncReminders(state.chains, today, state.reminders, state.notify);
      if (merged.current) syncWidget(state.chains, today);
    }, 600);
    return () => clearTimeout(timer);
  }, [state.chains, state.reminders, state.notify, today]);
  return null;
}

function Screens() {
  const { ready, saveFailed } = useStore();
  useEffect(() => {
    if (!ready && !saveFailed) return;
    SplashScreen.hideAsync().catch(() => {});
    // Tarayıcıda açılış işaretini public/index.html çizer
    if (Platform.OS !== 'web') return;
    const cover = document.getElementById('acilis');
    // Bir kare beklenir: ekran arkada çizilmiş olur, işaret onun üstünden silinir. Geçiş sürerken öğe durmalı, yoksa geçiş yarıda kesilir
    requestAnimationFrame(() => cover?.classList.add('gider'));
    setTimeout(() => cover?.remove(), 450);
  }, [ready, saveFailed]);
  if (!ready) {
    return saveFailed ? (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: color.white }}>
        <Txt kind="title">{iki('Kayıtların okunamadı', 'Your record couldn’t be read')}</Txt>
        <Txt style={{ marginTop: 10 }}>{iki('Silinmediler. Uygulamayı kapatıp yeniden aç. Sorun sürerse telefonu yeniden başlat.', 'It wasn’t deleted. Close the app and open it again. If it keeps happening, restart your phone.')}</Txt>
      </View>
    ) : null;
  }
  return (
    <>
      <Sync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.white } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="day/[id]" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="off/[day]" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="closing/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="linked/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="join" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="chain/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="new-year" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="finish/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </>
  );
}

// Ana ekrana eklenmiş iPhone’da tarayıcı alt boşluğu 0 bildirebiliyor, düğmeler ana ekran çizgisine yapışıyor
const HOME_BAR = Platform.OS === 'web' && typeof navigator !== 'undefined' && (navigator as { standalone?: boolean }).standalone === true && Math.max(window.screen.height, window.screen.width) >= 812 ? 34 : 0;

export default function Layout() {
  const insets = useSafeAreaInsets();
  const fonts = useFontsReady();
  const lang = useLanguage();
  useEffect(() => {
    if (Platform.OS !== 'web') ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }, []);
  if (!fonts || !lang) return null;
  return (
    <Root>
      <StoreProvider>
        <StatusBar style="auto" />
        <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: Math.max(insets.bottom, HOME_BAR) }}>
          {/* Dil değişince ekranlar baştan kurulur */}
          <Screens key={lang} />
        </SafeAreaInsetsContext.Provider>
      </StoreProvider>
    </Root>
  );
}
