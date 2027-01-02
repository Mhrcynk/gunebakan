import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { useLook } from '@/lib/look';
import { TIME } from '@/lib/motion';
import { useStage } from '@/lib/stage';
import { color, font } from '@/theme';
import { Collapse, Press } from './motion';
import { EDGE } from './Head';
import { sideBySide } from './Row';
import { Icon, Txt } from './ui';

/** Dokununca altında açılan satır. Ok aşağı döner */
export function Fold({ title, note, bare, onOpen, children }: { title: string; note?: string; /** Kartın içinde: alt çizgisi olmaz */ bare?: boolean; onOpen?: (open: boolean) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const { width } = useStage();
  const { scale } = useLook();
  const side = !!note && sideBySide(title, note, Math.min(width, 460) - EDGE * 2 - 26, scale);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = still ? (open ? 1 : 0) : withTiming(open ? 1 : 0, TIME.fast);
  }, [open, still, p]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * p.value}deg` }] }));
  return (
    <View style={!bare && { borderBottomWidth: 1, borderColor: color.line }}>
      <Press to={0.985} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => (setOpen(!open), onOpen?.(!open))} style={styles.row}>
        <View style={{ flex: 1, paddingRight: 12, ...(side && { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }) }}>
          <Txt numberOfLines={side ? 1 : undefined} style={{ fontFamily: font.heavy, fontSize: 18, lineHeight: 24 }}>{title}</Txt>
          {!!note && <Txt kind="note" numberOfLines={side ? 1 : undefined}>{note}</Txt>}
        </View>
        <Animated.View style={[{ marginRight: -3 }, turn]}><Icon name="next" size={20} tint={color.mute} /></Animated.View>
      </Press>
      <Collapse open={open}><View style={{ paddingBottom: bare ? 8 : 16 }}>{children}</View></Collapse>
    </View>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 11 } });
