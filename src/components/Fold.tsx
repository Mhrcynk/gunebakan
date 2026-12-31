import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Collapse, Press } from './motion';
import { Icon, Line, LineName, Txt } from './ui';

/** Dokununca altında açılan satır. Ok aşağı döner */
export function Fold({ title, note, icon, bare, onOpen, children }: { title: string; note?: string; icon?: LineName; /** Kartın içinde: alt çizgisi olmaz */ bare?: boolean; onOpen?: (open: boolean) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = still ? (open ? 1 : 0) : withTiming(open ? 1 : 0, TIME.fast);
  }, [open, still, p]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * p.value}deg` }] }));
  return (
    <View style={!bare && { borderBottomWidth: 1, borderColor: color.line }}>
      <Press to={0.985} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => (setOpen(!open), onOpen?.(!open))} style={[styles.row, icon && { minHeight: 66 }]}>
        {icon && <View style={styles.icon}><Line name={icon} /></View>}
        <View style={{ flex: 1, paddingRight: 14 }}>
          <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{title}</Txt>
          {!!note && <Txt kind="note">{note}</Txt>}
        </View>
        <Animated.View style={[{ marginRight: -4 }, turn]}><Icon name="next" /></Animated.View>
      </Press>
      <Collapse open={open}><View style={{ paddingBottom: bare ? 8 : 16 }}>{children}</View></Collapse>
    </View>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingVertical: 10 }, icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center', marginRight: 14 } });
