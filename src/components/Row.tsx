import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { color, font } from '@/theme';
import { Press } from './motion';
import { HalkaMark } from './Halka';
import { Switch } from './Switch';
import { Chevron } from './Head';
import { Line, LineName, Txt } from './ui';

type Props = { title: string; /** Baştaki simge */ icon?: LineName; /** Simge yerine kendi çizimi */ pic?: ReactNode; note?: string; onPress?: () => void; /** Verilirse satır bir anahtardır */ on?: boolean; right?: ReactNode; disabled?: boolean; /** Kartın içinde: alt çizgisi olmaz */ bare?: boolean };
/** Ayar satırı: ya açılıp kapanır ya da başka bir ekrana götürür */
export function Row({ title, icon, pic, note, onPress, on, right, disabled, bare }: Props) {
  const body = (
    <>
      {pic && <View style={styles.icon}>{pic}</View>}
      {icon && <View style={styles.icon}><HalkaMark><Line name={icon} size={21} /></HalkaMark></View>}
      <View style={{ flex: 1, paddingRight: 14 }}>
        <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{title}</Txt>
        {!!note && <Txt kind="note">{note}</Txt>}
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
    <Press to={0.985} disabled={disabled} accessibilityRole={on === undefined ? 'button' : 'switch'} accessibilityState={on === undefined ? undefined : { checked: on, disabled }} onPress={onPress} style={[styles.row, bare && { borderBottomWidth: 0 }, disabled && { opacity: 0.45 }]}>
      {body}
    </Press>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 66, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.line }, icon: { marginRight: 14 } });
