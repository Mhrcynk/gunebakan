import { router } from 'expo-router';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStage } from '@/lib/stage';
import { color } from '@/theme';
import { Dock, dockRoom } from './Dock';
import { Frame } from './Frame';
import { Enter } from './motion';

/** Kaydırılabilir gövde ve altta sabit düğmeler. Küçük telefonda ve büyük yazıda içerik taşmaz. Altta düğme yoksa ekran bakılan bir ekrandır, dock durur. */
export function Screen({ children, footer, top, style, ground = color.white }: { children: ReactNode; footer?: ReactNode; top?: ReactNode; /** Zemin rengi */ ground?: string; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const { width } = useStage();
  return (
    <Frame>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {top}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: 24, paddingTop: top ? 20 : insets.top + (insets.top > 20 ? 4 : 16), paddingBottom: footer ? 20 : dockRoom(insets.bottom) + 12 }, style]}
      >
        {/* iPhone'da sayfa geçişini sistem yapar, tarayıcıda içerik yerine oturur */}
        {Platform.OS === 'web' ? <Enter y={10}>{children}</Enter> : children}
      </ScrollView>
      {footer && <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: Math.max(16, insets.bottom), gap: 8 }}>{footer}</View>}
      {!footer && <Dock width={width} bottom={insets.bottom} ground={ground} onHome={() => router.dismissTo('/')} />}
    </KeyboardAvoidingView>
    </Frame>
  );
}
