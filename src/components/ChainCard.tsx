import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { dateOf, Day, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, firstWeek, goalOf, isWaiting } from '@/lib/chains';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Button, Txt } from './ui';

type Props = { chain: Chain; week: Day; today: Day; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; onSeen: () => void; onMark: () => void; onOpen: () => void };

const sentence = (c: Chain, week: Day, today: Day) => {
  if (isWaiting(c, today)) return `${formatDayLong(toDay(c.start))} başlıyor`;
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  if (left <= 0) return 'Bu haftanın halkası kapandı';
  return n ? `Bu hafta ${n} gün oldu, ${left} gün kaldı` : `Bu hafta ${left} gün yap, halka kapansın`;
};

/** Bir zincir: solda haftanın halkası, sağda bugün için tek iş */
export function ChainCard({ chain, week, today, on, fresh, onSeen, onMark, onOpen }: Props) {
  const done = !!chain.days[toISO(today)];
  const waiting = isWaiting(chain, today);
  const fill = useSharedValue(done ? 1 : 0);
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    fill.value = withTiming(done ? 1 : 0, TIME.slow);
  }, [done, fill]);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(fill.value, glow.value), [0, 1], [color.white, color.sand]) }));
  return (
    <Animated.View style={[styles.card, { borderColor: on ? color.ink : color.line }, back]}>
      <Press to={0.94} accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={{ width: 88, alignItems: 'center' }}>
        <Ring size={92} n={countIn(chain, week)} goal={goalOf(chain, week)} num={dateOf(Math.max(week, firstWeek(chain)))} seed={chain.id.charCodeAt(chain.id.length - 1)} />
      </Press>
      <View style={{ flex: 1, paddingVertical: 2 }}>
        <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 19, lineHeight: 23 }}>{chain.name}</Txt>
        <Txt kind="note" style={{ marginTop: 1 }}>{sentence(chain, week, today)}</Txt>
        <View style={styles.acts}>
          {!waiting && <Button small icon={done ? 'check' : undefined} title={done ? 'Yapıldı' : 'Bugün yaptım'} accessibilityLabel={`${chain.name}: ${done ? 'bugün tamam, ayrıntıyı aç' : 'bugün yaptım'}`} look={done ? 'outline' : 'solid'} onPress={onMark} />}
          <Button small icon="next" iconAfter title="Zincire gir" look="text" onPress={onOpen} />
        </View>
      </View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 24, paddingVertical: 10, paddingLeft: 6, paddingRight: 10, marginBottom: 10 },
  acts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2, marginTop: 8 },
});
