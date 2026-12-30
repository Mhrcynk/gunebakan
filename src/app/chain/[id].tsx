import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withChain } from '@/components/Gone';
import { ChainPanel } from '@/components/ChainPanel';
import { Dock, dockRoom } from '@/components/Dock';
import { useStage } from '@/lib/stage';
import { useChain } from '@/state/store';
import { color } from '@/theme';

function ChainYear() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chain = useChain(id);
  const insets = useSafeAreaInsets();
  const { full, height, desk } = useStage();
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      ScreenOrientation.unlockAsync().catch(() => {});
      return () => {
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      };
    }, []),
  );
  if (!chain) return null;
  // On iki haftadan uzun zincir yan tutulunca sonsuzluk olur, kısası çember kalır ve sayfa kayar
  const bare = !desk && full > height && (!chain.weeks || chain.weeks > 12);
  const panel = (h: number) => <ChainPanel key={chain.id} chain={chain} width={full} height={h} insets={bare ? insets : { ...insets, bottom: 0 }} bare={bare} onClose={() => router.back()} />;
  if (bare) return <View style={{ flex: 1, backgroundColor: color.white }}>{panel(height)}</View>;
  // Kısa ya da yan duran ekranda zincirin şekli küçülmesin: sayfa kayar
  const tall = Math.max(height - dockRoom(insets.bottom), 596);
  return (
    <View style={{ flex: 1, backgroundColor: color.white }}>
      <ScrollView contentContainerStyle={{ paddingBottom: dockRoom(insets.bottom) }}>{panel(tall)}</ScrollView>
      <Dock width={full} bottom={insets.bottom} tab={chain.archived ? 'ben' : undefined} />
    </View>
  );
}

export default withChain(ChainYear);
