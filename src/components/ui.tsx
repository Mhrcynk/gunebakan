import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color, font } from '@/theme';
import { Press } from './motion';

export { Chips } from './Chips';

type Kind = 'display' | 'title' | 'body' | 'label' | 'strong' | 'note';
const kinds: Record<Kind, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 50, lineHeight: 50 },
  title: { fontFamily: font.display, fontSize: 40, lineHeight: 41 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 23 },
  label: { fontFamily: font.bold, fontSize: 17, lineHeight: 23 },
  strong: { fontFamily: font.semibold, fontSize: 19, lineHeight: 25 },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: color.mute },
};
export function Txt({ kind = 'body', style, ...rest }: TextProps & { kind?: Kind }) {
  // Büyük yazı ayarına uyar, ama düzen kırılmasın diye üst sınırı var
  return <Text maxFontSizeMultiplier={kind === 'display' || kind === 'title' ? 1.15 : 1.35} style={[{ color: color.ink }, kinds[kind], style]} {...rest} />;
}

/** Başlığı genişliğe sığdırır. adjustsFontSizeToFit tarayıcıda çalışmadığı için harf sayısından hesaplanır. */
export const fit = (text: string, width: number, size: number, lines = 1): TextStyle => {
  const perLine = lines === 1 ? text.length : Math.max(...text.split(/\s+/).map((w) => w.length), Math.ceil(text.length / lines) + 3);
  const fontSize = Math.min(size, Math.floor(width / (perLine * 0.36)));
  return { fontSize, lineHeight: Math.round(fontSize * 1.04) };
};

type ButtonProps = { title: string; onPress: () => void; look?: 'solid' | 'outline' | 'text'; style?: StyleProp<ViewStyle>; disabled?: boolean };
export function Button({ title, onPress, look = 'solid', style, disabled }: ButtonProps) {
  return (
    <Press
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, styles[look], disabled && { opacity: 0.4 }, style]}
      hoverStyle={look === 'solid' ? { backgroundColor: '#443B28' } : { backgroundColor: color.sand }}
    >
      <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: look === 'text' ? font.semibold : font.bold, fontSize: look === 'text' ? 16 : 17, color: look === 'solid' ? color.white : color.ink }}>
        {title}
      </Text>
    </Press>
  );
}

const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  edit: 'M5 19l1-4L16 5l3 3L9 18l-4 1ZM14 7l3 3',
} as const;
export function IconButton({ icon, label, onPress, style }: { icon: keyof typeof ICONS; label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} to={0.86} style={[styles.icon, style]} hoverStyle={{ backgroundColor: 'rgba(42,36,24,0.07)' }}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d={ICONS[icon]} fill="none" stroke={color.ink} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Press>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={style as StyleProp<ViewStyle>}>
      <Txt kind="label">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor="#7D735F" maxFontSizeMultiplier={1.3} returnKeyType="done" submitBehavior="blurAndSubmit" style={styles.input} {...rest} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  solid: { backgroundColor: color.ink },
  outline: { borderWidth: 2, borderColor: color.ink, backgroundColor: color.white },
  text: { minHeight: 46, borderRadius: 23 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 46, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.regular, fontSize: 19, color: color.ink, paddingVertical: 8 },
  card: { backgroundColor: color.sand, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 18 },
});
