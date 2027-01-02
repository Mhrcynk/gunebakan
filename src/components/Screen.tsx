import { ComponentRef, ReactNode, Ref, useId } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStage } from '@/lib/stage';
import { color } from '@/theme';
import { Dock, dockRoom } from './Dock';
import { Frame } from './Frame';
import { Aura } from './Aura';
import { EDGE, topRoom } from './Head';
import { Enter } from './motion';

/** Kaydırılabilir gövde ve altta sabit düğmeler. Küçük telefonda ve büyük yazıda içerik taşmaz. Altta düğme yoksa ekran bakılan bir ekrandır, dock durur. */
export function Screen({ children, footer, top, style, scroll, warm, light }: { children: ReactNode; footer?: ReactNode; top?: ReactNode; /** Sayfayı başa sarmak için */ scroll?: Ref<ComponentRef<typeof ScrollView>>; /** Özel an: ışık daha güçlü */ warm?: boolean; /** Ekranın ışığı: ortasının yeri ve gücü. Verilmezse sönük durur */ light?: { top: number; power: number }; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const { width } = useStage();
  const id = useId().replace(/\W/g, '');
  return (
    <Frame>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {top}
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: EDGE, paddingTop: top ? 20 : topRoom(insets.top), paddingBottom: footer ? 20 : dockRoom(insets.bottom) + 12 }, style]}
      >
        <Aura id={id} top={light?.top ?? (warm ? 220 : 300)} power={light?.power ?? (warm ? 0.42 : 0.2)} />
        {/* iPhone’da sayfa geçişini sistem yapar, tarayıcıda içerik yerine oturur */}
        {Platform.OS === 'web' ? <Enter y={10}>{children}</Enter> : children}
      </ScrollView>
      {footer && <View style={{ paddingHorizontal: EDGE, paddingTop: 10, paddingBottom: Math.max(16, insets.bottom), gap: 8 }}>{footer}</View>}
      {!footer && <Dock width={width} bottom={insets.bottom} />}
    </KeyboardAvoidingView>
    </Frame>
  );
}
