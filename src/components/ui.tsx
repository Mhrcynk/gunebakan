import { Children, ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { birarada } from '../../ortak/metin';
import { KAPALI, KAPALI_OK } from '../../ortak/renk';
import { BOYALI } from '../../ortak/boyali';
import { textScale, useLook } from '@/lib/look';
import { color, font } from '@/theme';
import { Halka, HalkaBack, Hue } from './Halka';
import { Press } from './motion';

export { Chips } from './Chips';

type Kind = 'display' | 'title' | 'body' | 'label' | 'strong' | 'note';
const kinds: Record<Kind, TextStyle> = {
  display: { fontFamily: font.heavy, fontSize: 37, lineHeight: 45 },
  title: { fontFamily: font.heavy, fontSize: 29, lineHeight: 36 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: font.heavy, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: font.heavy, fontSize: 17.5, lineHeight: 24 },
  note: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.mute },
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
  const fontSize = Math.min(size, Math.floor(width / (perLine * 0.58) / Math.min(textScale(), TITLE_CAP)));
  // Büyük İ, Ö ve Ü'nün noktası satırın üstüne değer, kesilmesin. Yazının yeri değişmez
  return { fontSize, lineHeight: Math.round(fontSize * 1.22), paddingTop: 3, marginTop: -3 };
};

/** Tek satırda durması gereken not: sığmayacaksa kısası yazar. Eni harf sayısından hesaplanır, tarayıcıda yazı ölçülmeden önce de doğrudur */
export const sized = (say: (short: boolean) => string, width: number, size = 14): string => {
  const long = say(false);
  return long.length * size * 0.52 * textScale() > width ? say(true) : long;
};

const SUN: Hue = { boya: color.tint, tara: color.dugmeTara };
type IconName = keyof typeof ICONS;
const isMark = (n: string): n is IconName => n in ICONS;
type ButtonProps = { title: string; onPress: () => void; look?: 'solid' | 'outline' | 'text' | 'danger'; small?: boolean; icon?: IconName | SimgeName; iconAfter?: boolean; accessibilityLabel?: string; style?: StyleProp<ViewStyle>; disabled?: boolean; /** Yazının rengi, yalnızca yazı düğmesinde */ tint?: string; /** Yan uygulamanın rengi, yalnızca dolu düğmede */ hue?: Hue; accessibilityRole?: 'button' | 'link' };
/** solid: ekranın ana işi, dolu halka. outline ve danger: ikinci iş, boş halka. text: yalnızca yazı */
export function Button({ title, onPress, look = 'solid', small, icon, iconAfter, accessibilityLabel, style, disabled, tint: own, hue, accessibilityRole = 'button' }: ButtonProps) {
  const tint = own ?? (look === 'danger' ? color.danger : look === 'solid' ? color.on : color.ink);
  const { scale } = useLook();
  const mark = icon && (isMark(icon) ? <Icon name={icon} size={small ? 18 : 22} tint={tint} /> : <Simge name={icon} size={small ? 25 : 29} tint={tint} hue={look === 'solid' ? hue ?? SUN : undefined} />);
  return (
    <Press
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      hitSlop={small ? 4 : 0}
      style={[styles.button, look === 'text' && styles.text, small && styles.small, small && look === 'text' && { paddingHorizontal: 8 }, disabled && { opacity: KAPALI }, style]}
      hoverStyle={look === 'text' ? { backgroundColor: color.sand } : styles.over}
    >
      {look !== 'text' && <HalkaBack full={look === 'solid'} red={look === 'danger'} hue={hue} stroke={(small ? 3 : 4) - (look === 'solid' ? 0 : 0.8)} gap={small ? 2.6 : 3.4} />}
      {!iconAfter && mark}
      <Text maxFontSizeMultiplier={1.25} style={grow({ fontFamily: font.heavy, fontSize: small ? 14.5 : look === 'text' ? 15.5 : 17, color: tint, textAlign: 'center' }, scale, small ? 1.12 : 1.25)}>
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
  gear: 'M10 2h4l.6 2.6 1.9.9 2.4-1.1 2 3.4-2 1.9.2 2.3-.2 2.3 2 1.9-2 3.4-2.4-1.1-1.9.9L14 22h-4l-.6-2.6-1.9-.9-2.4 1.1-2-3.4 2-1.9L4.9 12l.2-2.3-2-1.9 2-3.4 2.4 1.1 1.9-.9ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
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
/** Dört uygulamanın boyalı simgesi: kalın çizgi, güneş gibi taranan bir yer. Yalın işaretler (geri, artı, tik) Icon'dadır */
export function Simge({ name, size = 38, tint = color.ink, hue }: { name: SimgeName; size?: number; tint?: string; /** Dolu düğmenin üstünde düğmenin kendi rengi */ hue?: Hue }) {
  const b: { boya: string; tara: string; es?: string; esTara?: string; cizgi: string } = BOYALI[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 480 480">
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d={b.boya} fill={hue?.boya ?? color.simgeBoya} />
        <Path d={b.tara} stroke={hue?.tara ?? color.simgeTara} strokeWidth={25} />
        {!!b.es && <Path d={b.es} fill={color.es} />}
        {!!b.esTara && <Path d={b.esTara} stroke={color.esKoyu} strokeWidth={25} />}
        <Path d={b.cizgi} stroke={tint} strokeWidth={35} />
      </G>
    </Svg>
  );
}
/** Gezinme tuşu (geri, kapat, oklar) yalın durur. İş yapan tuş halkadır: full ekler, empty sayıyı değiştirir */
export function IconButton({ icon, label, onPress, style, disabled, ring, size = 40 }: { icon: IconName | SimgeName; label: string; onPress: () => void; disabled?: boolean; ring?: 'full' | 'empty'; /** Halkanın boyu */ size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} to={0.86} style={[styles.icon, size > 48 && { width: size, height: size, borderRadius: size / 2 }, disabled && { opacity: KAPALI_OK }, style]} hoverStyle={ring ? styles.over : { backgroundColor: color.press }}>
      {ring && <View pointerEvents="none" style={{ position: 'absolute', zIndex: -1 }}><Halka w={size} h={size} full={ring === 'full'} stroke={ring === 'full' ? 3 : 2.6} gap={2.4} /></View>}
      {isMark(icon) ? <Icon name={icon} size={ring ? size / 2 : 26} tint={ring === 'full' ? color.on : color.ink} /> : <Simge name={icon} size={30} />}
    </Press>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const { scale } = useLook();
  return (
    <View style={style as StyleProp<ViewStyle>}>
      <Txt kind="label">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={color.hint} maxFontSizeMultiplier={1.3} returnKeyType="done" submitBehavior="blurAndSubmit" style={grow(styles.input, scale, 1.3)} {...rest} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 28, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  text: { minHeight: 46, borderRadius: 23 },
  small: { minHeight: 44, borderRadius: 22, paddingHorizontal: 15, paddingVertical: 6, gap: 5 },
  over: { opacity: 0.78 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 46, borderBottomWidth: 2, borderColor: color.ink, fontFamily: font.regular, fontSize: 17.5, color: color.ink, paddingVertical: 8 },
  card: { backgroundColor: color.sand, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 18 },
});
