import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChainPanel } from '@/components/ChainPanel';
import { useStage } from '@/lib/stage';
import { useChain } from '@/state/store';
import { color } from '@/theme';

export default function ChainYear() {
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
  return (
    <View style={{ flex: 1, backgroundColor: color.white }}>
      <ChainPanel key={chain.id} chain={chain} width={full} height={height} insets={insets} bare={!desk && full > height} onClose={() => router.back()} />
    </View>
  );
}
