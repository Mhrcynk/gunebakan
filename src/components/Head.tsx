import { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { useStage } from '@/lib/stage';
import { color, font } from '@/theme';
import { fit, Icon, IconButton, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Bütün ekranların kenar çizgisi. Yazı, simge ve düğme soldan da sağdan da bu çizgide başlar, bu çizgide biter */
export const EDGE = 24;
/** Üst satır her ekranda aynı yerde başlar */
export const topRoom = (inset: number) => Math.max(16, inset + 4);
/** Üst satırın boyu: geri oku, sekme başlığı ve sağdaki düğmeler bunun ortasındadır */
export const BAR = 48;

type BackProps = { icon?: 'back' | 'close'; label?: string; onPress: () => void; style?: StyleProp<ViewStyle> };
/** Sol üstteki düğme. 48'lik dokunma alanı taşar, simgenin çizgisi kenar çizgisinde durur */
export const Back = ({ icon = 'back', label = icon === 'back' ? iki('Geri', 'Back') : iki('Kapat', 'Close'), onPress, style }: BackProps) => (
  <IconButton icon={icon} label={label} onPress={onPress} style={[{ marginLeft: icon === 'back' ? -20 : -18 }, style]} />
);
/** Sağ üstteki düğmeler: sonuncunun çizgisi kenar çizgisinde biter. ring: sonuncu halkalıysa */
export const Corner = ({ children, ring }: { children: ReactNode; ring?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', height: BAR, marginRight: ring ? -4 : -17 }}>{children}</View>;
/** Satırın sonundaki ok, kenar çizgisinde biter */
export const Chevron = () => <View style={{ marginRight: -7 }}><Icon name="next" /></View>;

/** Ekranın adı: her yerde aynı boyda, sığmazsa küçülür */
export function Title({ children, lines = 1, style }: { children: string; lines?: number; style?: StyleProp<ViewStyle> }) {
  const { width } = useStage();
  return <View style={style}><Txt kind="display" accessibilityRole="header" numberOfLines={lines} style={fit(children, width - EDGE * 2, 37, lines)}>{children}</Txt></View>;
}
/** Açılan ekranların başı: üstte geri, altında ad ve istenirse tek satır bilgi */
export const PageHead = ({ title, note, lines, onBack, ...back }: { title: string; note?: string; lines?: number; onBack: () => void } & Omit<BackProps, 'onPress' | 'style'>) => (
  <View style={{ marginBottom: 12 }}>
    <Back {...back} onPress={onBack} />
    <Title lines={lines}>{title}</Title>
    {!!note && <Txt kind="note">{note}</Txt>}
  </View>
);
/** Alttaki dört yerin başı: ad ve sağdaki düğmeler aynı satırda, bilgi altında */
export function TabHead({ title, note, room = 0, ring, ink, soft, extra, children, style }: { /** Renkli zeminde adın ve bilginin rengi */ ink?: string; soft?: string; /** Bilginin altındaki ikinci satır */ extra?: string; ring?: boolean; title: string; note?: string; /** Sağdaki düğmelerin eni */ room?: number; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { width } = useStage();
  return (
    <View style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: BAR }}>
        <View style={{ flex: 1 }}><Txt kind="display" accessibilityRole="header" numberOfLines={1} style={[fit(title, Math.min(width, 560) - EDGE * 2 - room, 37), !!ink && { color: ink }]}>{title}</Txt></View>
        {!!children && <Corner ring={ring}>{children}</Corner>}
      </View>
      {!!note && <Txt accessibilityLiveRegion="polite" style={{ color: soft ?? color.mute }}>{note}</Txt>}
      {!!extra && <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.heavy, color: ink ?? color.ink }}>{extra}</Txt>}
    </View>
  );
}
