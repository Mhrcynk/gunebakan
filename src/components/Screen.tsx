import { ComponentRef, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStage } from '@/lib/stage';
import { color } from '@/theme';
import { Dock, dockRoom } from './Dock';
import { Frame } from './Frame';
import { EDGE, topRoom } from './Head';
import { Enter } from './motion';

/** Kaydırılabilir gövde ve altta sabit düğmeler. Küçük telefonda ve büyük yazıda içerik taşmaz. Altta düğme yoksa ekran bakılan bir ekrandır, dock durur. */
export function Screen({ children, footer, top, style, scroll, ground = color.white }: { children: ReactNode; footer?: ReactNode; top?: ReactNode; /** Sayfayı başa sarmak için */ scroll?: Ref<ComponentRef<typeof ScrollView>>; /** Zemin rengi */ ground?: string; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const { width } = useStage();
  return (
    <Frame>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {top}
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: EDGE, paddingTop: top ? 20 : topRoom(insets.top), paddingBottom: footer ? 20 : dockRoom(insets.bottom) + 12 }, style]}
      >
        {/* iPhone’da sayfa geçişini sistem yapar, tarayıcıda içerik yerine oturur */}
        {Platform.OS === 'web' ? <Enter y={10}>{children}</Enter> : children}
      </ScrollView>
      {footer && <View style={{ paddingHorizontal: EDGE, paddingTop: 10, paddingBottom: Math.max(16, insets.bottom), gap: 8 }}>{footer}</View>}
      {!footer && <Dock width={width} bottom={insets.bottom} ground={ground} />}
    </KeyboardAvoidingView>
    </Frame>
  );
}
