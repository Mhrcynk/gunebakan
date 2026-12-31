import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { KAPALI } from '../../ortak/renk';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Switch } from './Switch';
import { Chevron } from './Head';
import { Simge, SimgeName, Txt } from './ui';

type Props = { title: string; /** Baştaki simge */ icon?: SimgeName; /** Simge yerine kendi çizimi */ pic?: ReactNode; note?: string; onPress?: () => void; /** Verilirse satır bir anahtardır */ on?: boolean; right?: ReactNode; disabled?: boolean; /** Kartın içinde: alt çizgisi olmaz */ bare?: boolean; /** Adı ya da altındaki kullanıcı yazdıysa: uzunsa sonu üç nokta olur, satır ötekilerle aynı boyda kalır */ oneLine?: boolean };
/** Bu telefon eninde (393) her satırın altındaki yazı tek satıra sığacak kadar kısa yazılır, testi satir.test.ts */

/** Ayar satırı: ya açılıp kapanır ya da başka bir ekrana götürür */
export function Row({ title, icon, pic, note, onPress, on, right, disabled, bare, oneLine }: Props) {
  const body = (
    <>
      {pic && <View style={styles.icon}>{pic}</View>}
      {icon && <View style={styles.icon}><Simge name={icon} /></View>}
      <View style={{ flex: 1, paddingRight: 14 }}>
        <Txt numberOfLines={oneLine ? 1 : undefined} style={{ fontFamily: font.heavy, fontSize: 16 }}>{title}</Txt>
        {!!note && <Txt kind="note" numberOfLines={oneLine ? 1 : undefined}>{note}</Txt>}
      </View>
      {right ??
        (on !== undefined ? (
          <Switch on={on} />
        ) : onPress ? (
          <Chevron />
        ) : null)}
    </>
  );
  if (!onPress) return <View style={[styles.row, bare && { borderBottomWidth: 0 }]}>{body}</View>;
  return (
    <Press to={0.985} disabled={disabled} accessibilityRole={on === undefined ? 'button' : 'switch'} accessibilityState={on === undefined ? undefined : { checked: on, disabled }} onPress={onPress} style={[styles.row, bare && { borderBottomWidth: 0 }, disabled && { opacity: KAPALI }]}>
      {body}
    </Press>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 66, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.line }, icon: { minWidth: 42, alignItems: 'center', marginRight: 14 } });
