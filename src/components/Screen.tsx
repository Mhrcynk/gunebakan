import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color } from '@/theme';
import { Frame } from './Frame';
import { Enter } from './motion';

/** Kaydırılabilir gövde ve altta sabit düğmeler. Küçük telefonda ve büyük yazıda içerik taşmaz. */
export function Screen({ children, footer, top, style, ground = color.white }: { children: ReactNode; footer?: ReactNode; top?: ReactNode; /** Zemin rengi */ ground?: string; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <Frame>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {top}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: 24, paddingTop: top ? 20 : insets.top + 16, paddingBottom: 20 }, style]}
      >
        {/* iPhone'da sayfa geçişini sistem yapar, tarayıcıda içerik yerine oturur */}
        {Platform.OS === 'web' ? <Enter y={10}>{children}</Enter> : children}
      </ScrollView>
      {footer && <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: Math.max(16, insets.bottom), gap: 8 }}>{footer}</View>}
    </KeyboardAvoidingView>
    </Frame>
  );
}
