import { Children, ReactNode } from 'react';
import { Platform, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { birarada } from '../../ortak/metin';
import { KAPALI, KAPALI_OK } from '../../ortak/renk';
import { BOYALI } from '../../ortak/boyali';
import { textScale, useLook } from '@/lib/look';
import { color, font } from '@/theme';
import { Press } from './motion';

export { Chips } from './Chips';

type Kind = 'display' | 'title' | 'body' | 'label' | 'strong' | 'note';
const kinds: Record<Kind, TextStyle> = {
  display: { fontFamily: font.heavy, fontSize: 38, lineHeight: 46, letterSpacing: -0.6 },
  title: { fontFamily: font.heavy, fontSize: 28, lineHeight: 35, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 25 },
  label: { fontFamily: font.regular, fontSize: 17, lineHeight: 24, color: color.mute },
  strong: { fontFamily: font.heavy, fontSize: 19, lineHeight: 25 },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.mute },
};
const TITLE_CAP = 1.15;
/** Tarayıcıda telefonun yazı ayarı yoktur: Görünüm'deki seçim yazıyı büyütür. İç içe yazıda boy vermeyen parça olduğu gibi kalır */
export const grow = (style: StyleProp<TextStyle>, scale: number, cap: number): StyleProp<TextStyle> => {
  const k = Math.min(scale, cap);
  if (k <= 1) return style;
  const f = StyleSheet.flatten(style) ?? {};
  return { ...f, ...(typeof f.fontSize === 'number' && { fontSize: f.fontSize * k }), ...(typeof f.lineHeight === 'number' && { lineHeight: f.lineHeight * k }) };
};
/** Yan yana gelen yazı ve sayılar tek parça olur, sayı kelimesinden ayrılmaz. İçteki kalın parçalar yerinde kalır */
const joined = (children: ReactNode): ReactNode => {
  const out: ReactNode[] = [];
  Children.forEach(children, (c) => {
    const last = out[out.length - 1];
    if (typeof c !== 'string' && typeof c !== 'number') out.push(c);
    else if (typeof last === 'string') out[out.length - 1] = last + c;
    else out.push(String(c));
  });
  const tied = out.map((c) => (typeof c === 'string' ? birarada(c) : c));
  return tied.length < 2 ? tied[0] : Children.toArray(tied);
};
export function Txt({ kind = 'body', style, children, ...rest }: TextProps & { kind?: Kind }) {
  // Büyük yazı ayarına uyar, ama düzen kırılmasın diye üst sınırı var
  // Tarayıcıda bölüm başlığı ikinci düzeydir, ekranın adı birinci
  const level = kind === 'label' && rest.accessibilityRole === 'header' ? { 'aria-level': 2 } : null;
  const { scale } = useLook();
  const cap = kind === 'display' || kind === 'title' ? TITLE_CAP : 1.35;
  return <Text maxFontSizeMultiplier={cap} style={grow([{ color: color.ink }, kinds[kind], style], scale, rest.maxFontSizeMultiplier ?? cap)} lineBreakStrategyIOS="push-out" {...rest} {...level}>{joined(children)}</Text>;
}

/** Başlığı genişliğe sığdırır. adjustsFontSizeToFit tarayıcıda çalışmadığı için harf sayısından hesaplanır. */
export const fit = (text: string, width: number, size: number, lines = 1): TextStyle => {
  const perLine = lines === 1 ? text.length : Math.max(...text.split(/\s+/).map((w) => w.length), Math.ceil(text.length / lines) + 3);
  // Büyük yazıda başlık ayrıca büyür (Txt), sığacağı yer ona göre hesaplanır
  const fontSize = Math.min(size, Math.floor(width / (perLine * 0.55) / Math.min(textScale(), TITLE_CAP)));
  // Büyük İ, Ö ve Ü'nün noktası satırın üstüne değer, kesilmesin. Yazının yeri değişmez
  return { fontSize, lineHeight: Math.round(fontSize * 1.22), paddingTop: 3, marginTop: -3 };
};

/** Tek satırda durması gereken not: sığmayacaksa kısası yazar. Eni harf sayısından hesaplanır, tarayıcıda yazı ölçülmeden önce de doğrudur */
export const sized = (say: (short: boolean) => string, width: number, size = 15): string => {
  const long = say(false);
  return long.length * size * 0.5 * textScale() > width ? say(true) : long;
};

type IconName = keyof typeof ICONS;
const isMark = (n: string): n is IconName => n in ICONS;
/** Yapılmış olanın zemini: yanan renk ve çevresine vuran ışık */
export const LIT: ViewStyle = { backgroundColor: color.dolgu, ...(Platform.OS === 'web' && ({ backgroundImage: `linear-gradient(140deg, ${color.acik}, ${color.dolgu})`, boxShadow: `0 0 22px color-mix(in srgb, ${color.dolgu} 42%, transparent)` } as object)) };
type ButtonProps = { title: string; onPress: () => void; look?: 'solid' | 'outline' | 'text' | 'danger'; small?: boolean; icon?: IconName | SimgeName; iconAfter?: boolean; accessibilityLabel?: string; style?: StyleProp<ViewStyle>; disabled?: boolean; /** Yazının rengi, yalnızca yazı düğmesinde */ tint?: string; accessibilityRole?: 'button' | 'link' };
/** solid: ekranın ana işi, krem. outline ve danger: ikinci iş, kenarlı. text: yalnızca yazı. Yanan renk düğmede kullanılmaz, o yapılmış demektir (DoneButton) */
export function Button({ title, onPress, look = 'solid', small, icon, iconAfter, accessibilityLabel, style, disabled, tint: own, accessibilityRole = 'button' }: ButtonProps) {
  const tint = own ?? (look === 'danger' ? color.danger : look === 'solid' ? color.onBas : look === 'text' ? color.soft : color.ink);
  const { scale } = useLook();
  const mark = icon && (isMark(icon) ? <Icon name={icon} size={small ? 18 : 22} tint={tint} /> : <Simge name={icon} size={small ? 21 : 24} tint={tint} />);
  return (
    <Press
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      hitSlop={small ? 4 : 0}
      style={[styles.button, look === 'text' ? styles.text : styles[look], small && styles.small, small && look === 'text' && { paddingHorizontal: 8 }, disabled && { opacity: KAPALI }, style]}
      hoverStyle={look === 'solid' ? { backgroundColor: color.hover } : { backgroundColor: color.press }}
    >
      {!iconAfter && mark}
      <Text maxFontSizeMultiplier={1.25} style={grow({ fontFamily: look === 'text' ? font.heavy : font.bold, fontSize: small ? 16 : look === 'text' ? 17 : 19, color: tint, textAlign: 'center' }, scale, small ? 1.12 : 1.2)}>
        {birarada(title)}
      </Text>
      {iconAfter && mark}
    </Press>
  );
}

const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3',
} as const;
export function Icon({ name, size = 24, tint = color.ink }: { name: IconName; size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill="none" stroke={tint} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
export type SimgeName = keyof typeof BOYALI;
/** Dört uygulamanın çizgi simgesi. Yalın işaretler (geri, artı, tik) Icon'dadır */
export function Simge({ name, size = 28, tint = color.ink }: { name: SimgeName; size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 480 480">
      <Path d={BOYALI[name].cizgi} fill="none" stroke={tint} strokeWidth={size < 24 ? 42 : 36} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
/** Gezinme tuşu (geri, kapat, oklar) yalın durur. ring: bir şey ekleyen ya da sayıyı değiştiren tuş, yuvarlak zeminli */
export function IconButton({ icon, label, onPress, style, disabled, ring, size = 44, tint }: { /** Çizginin rengi */ tint?: string; icon: IconName | SimgeName; label: string; onPress: () => void; disabled?: boolean; ring?: boolean; /** Yuvarlak zeminin boyu */ size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} to={0.86} style={[styles.icon, size > 48 && { width: size, height: size, borderRadius: size / 2 }, disabled && { opacity: KAPALI_OK }, style]} hoverStyle={ring ? { opacity: 0.8 } : { backgroundColor: color.press }}>
      <View pointerEvents="none" style={ring && { width: size, height: size, borderRadius: size / 2, backgroundColor: color.template, alignItems: 'center', justifyContent: 'center' }}>
        {isMark(icon) ? <Icon name={icon} size={ring ? size / 2 : 26} tint={tint} /> : <Simge name={icon} size={26} tint={tint} />}
      </View>
    </Press>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const { scale } = useLook();
  return (
    <View style={style as StyleProp<ViewStyle>}>
      <Txt kind="label">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={color.hint} maxFontSizeMultiplier={1.3} returnKeyType="done" submitBehavior="blurAndSubmit" style={grow(rest.multiline ? [styles.input, styles.area] : styles.input, scale, 1.3)} {...rest} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 58, borderRadius: 30, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  solid: { backgroundColor: color.bas },
  outline: { backgroundColor: color.kutu, borderWidth: 1.5, borderColor: color.own },
  danger: { backgroundColor: color.kutu, borderWidth: 1.5, borderColor: color.danger },
  text: { minHeight: 46, borderRadius: 23 },
  small: { minHeight: 44, borderRadius: 22, paddingHorizontal: 17, paddingVertical: 6, gap: 6 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 54, marginTop: 4, borderBottomWidth: 2, borderColor: color.own, borderRadius: 0, backgroundColor: 'transparent', fontFamily: font.heavy, fontSize: 21, color: color.ink, paddingVertical: 10, paddingHorizontal: 0 },
  area: { marginTop: 8, borderBottomWidth: 0, borderRadius: 20, backgroundColor: color.kutu, fontFamily: font.regular, fontSize: 18, lineHeight: 26, paddingVertical: 15, paddingHorizontal: 18, minHeight: 88, textAlignVertical: 'top' },
  card: { backgroundColor: color.kutu, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 18 },
});
