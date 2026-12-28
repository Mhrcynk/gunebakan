import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Day, formatDay, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, goalOf, isWaiting } from '@/lib/chains';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Button, Icon, Txt } from './ui';

type Props = { chain: Chain; week: Day; today: Day; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; onSeen: () => void; onMark: () => void; onOpen: () => void };

const sentence = (c: Chain, week: Day, today: Day) => {
  if (isWaiting(c, today)) return `${formatDay(toDay(c.start))} günü başlıyor`;
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  if (left <= 0) return n === 7 ? 'Haftanın her günü' : left < 0 ? `Kapandı, ${-left} gün fazla` : `${n} gün, halka kapandı`;
  return n ? `${n} gün oldu, ${left} kaldı` : `${left} gün yap, halka kapansın`;
};

/** Bir zincir satırı: halkası ve adı zincire girer, sağdaki düğme bugünü işaretler */
export function ChainCard({ chain, week, today, on, fresh, onSeen, onMark, onOpen }: Props) {
  const done = !!chain.days[toISO(today)];
  const waiting = isWaiting(chain, today);
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(on ? 1 : 0, glow.value), [0, 1], [color.white, color.sand]) }), [on]);
  return (
    <View>
      <Animated.View style={[styles.row, back]}>
        <Press accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={styles.enter}>
          <Ring size={88} n={countIn(chain, week)} goal={goalOf(chain, week)} seed={chain.id.charCodeAt(chain.id.length - 1)} />
          <View style={{ flex: 1 }}>
            <View style={styles.name}>
              <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 19, lineHeight: 23, flexShrink: 1 }}>{chain.name}</Txt>
              <Icon name="next" size={17} />
            </View>
            <Txt kind="note" style={{ marginTop: 2 }}>{sentence(chain, week, today)}</Txt>
          </View>
        </Press>
        {!waiting && (
          <Button
            small
            icon={done ? 'check' : undefined}
            title={done ? 'Tamam' : 'Yaptım'}
            accessibilityLabel={`${chain.name}: ${done ? 'bugün tamam, ayrıntıyı aç' : 'bugün yaptım'}`}
            look={done ? 'outline' : 'solid'}
            onPress={onMark}
          />
        )}
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 26, paddingVertical: 12, paddingRight: 8 },
  enter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
