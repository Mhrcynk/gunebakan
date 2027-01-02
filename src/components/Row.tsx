import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { KAPALI } from '../../ortak/renk';
import { useLook } from '@/lib/look';
import { useStage } from '@/lib/stage';
import { color, font } from '@/theme';
import { EDGE, Chevron } from './Head';
import { Press } from './motion';
import { Switch } from './Switch';
import { Txt } from './ui';

type Props = { title: string; /** Baştaki resim */ pic?: ReactNode; note?: string; onPress?: () => void; /** Verilirse satır bir anahtardır */ on?: boolean; right?: ReactNode; disabled?: boolean; /** Alt çizgisi olmaz */ bare?: boolean; /** Bilgi hep adın altında */ under?: boolean; /** Adı ya da altındaki kullanıcı yazdıysa: uzunsa sonu üç nokta olur, satır ötekilerle aynı boyda kalır */ oneLine?: boolean };

/** Ad solda, bilgisi sağda tek satırdır. Yan yana sığmazsa (dar telefon, büyük yazı, uzun söz) bilgi adın altına iner */
export const sideBySide = (title: string, note: string, room: number, scale: number) => title.length * 18 * 0.54 * scale + note.length * 15 * 0.5 * scale + 18 <= room;

/** Ayar satırı: ya açılıp kapanır ya da başka bir ekrana götürür */
export function Row({ title, pic, note, onPress, on, right, disabled, bare, under, oneLine }: Props) {
  const { width } = useStage();
  const { scale } = useLook();
  const side = !!note && !under && !pic && !right && on === undefined && sideBySide(title, note, Math.min(width, 460) - EDGE * 2 - (onPress ? 26 : 0), scale);
  const body = (
    <>
      {pic && <View style={styles.pic}>{pic}</View>}
      <View style={{ flex: 1, paddingRight: 12, ...(side && { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }) }}>
        <Txt numberOfLines={oneLine || side ? 1 : undefined} style={{ fontFamily: font.heavy, fontSize: 18, lineHeight: 24 }}>{title}</Txt>
        {!!note && <Txt kind="note" numberOfLines={oneLine || side ? 1 : undefined}>{note}</Txt>}
      </View>
      {right ?? (on !== undefined ? <Switch on={on} /> : onPress ? <Chevron /> : null)}
    </>
  );
  const look = [styles.row, bare && { borderBottomWidth: 0 }];
  if (!onPress) return <View style={look}>{body}</View>;
  return (
    <Press to={0.985} disabled={disabled} accessibilityRole={on === undefined ? 'button' : 'switch'} accessibilityState={on === undefined ? undefined : { checked: on, disabled }} onPress={onPress} style={[look, disabled && { opacity: KAPALI }]}>
      {body}
    </Press>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 11, borderBottomWidth: 1, borderColor: color.line }, pic: { minWidth: 42, alignItems: 'center', marginRight: 14 } });
