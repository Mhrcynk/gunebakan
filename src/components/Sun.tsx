import { ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Day, formatDay, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, doneLabel, doneToday, daysIn, goalOf, isWaiting } from '@/lib/chains';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Press } from './motion';
import { RingShape } from './Ring';
import { Icon, Txt } from './ui';

const R = 62;
const TALL = 164;
const CY = 96;

const sentence = (c: Chain, week: Day, today: Day) => {
  if (isWaiting(c, today)) return `${formatDay(toDay(c.start))} günü başlıyor`;
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  if (left <= 0) return n === 7 ? 'Haftanın her günü' : left < 0 ? `Kapandı, ${-left} gün fazla` : 'Halka kapandı';
  // Hafta ortasında başladıysa hedef, pazara kadar kalan gündür
  if (!n && left === daysIn(c, week) && left < 7) return `Pazara kadar ${left} gün`;
  return n ? `${n} gün oldu, ${left} kaldı` : c.quit ? `${left} gün kaldı` : `${left} gün yap, kapansın`;
};

const Tile = ({ width, children }: { width: number; children: ReactNode }) => <View style={{ width, alignItems: 'center', paddingBottom: 26 }}>{children}</View>;

type Props = { chain: Chain; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; onSeen: () => void; onMark: () => void; onOpen: () => void };

/** Ana ekranda bir zincir: bu haftanın güneşi. İçine basınca bugün işaretlenir, adına basınca zincir açılır. */
export function Sun({ chain, week, today, width, on, fresh, onSeen, onMark, onOpen }: Props) {
  const still = useReducedMotion();
  const done = !!chain.days[toISO(today)];
  const waiting = isWaiting(chain, today);
  const p = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    p.value = still ? (done ? 1 : 0) : withTiming(done ? 1 : 0, TIME.fast);
  }, [done, still, p]);
  const disk = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ scale: 1 - 0.35 * p.value }] }));
  const tick = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.6 + 0.4 * p.value }] }));
  // Sonradan eklenen zincir bir kez parlar
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(on ? 1 : 0, glow.value), [0, 1], [color.white, color.sand]) }), [on]);
  return (
    <Tile width={width}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 26, margin: 3, marginBottom: 14 }, back]} />
      <Press
        to={0.95}
        accessibilityRole="button"
        accessibilityLabel={waiting ? `${chain.name} henüz başlamadı, zincire gir` : `${chain.name}: ${done ? 'bugün tamam, ayrıntıyı aç' : doneToday(chain).toLocaleLowerCase('tr')}`}
        onPress={waiting ? onOpen : onMark}
        style={{ width, height: TALL }}
      >
        <Svg width={width} height={TALL}>
          <RingShape cx={width / 2} cy={CY} r={R} n={countIn(chain, week)} goal={goalOf(chain, week)} days={daysIn(chain, week)} seed={chain.id.charCodeAt(chain.id.length - 1)} templateWidth={3.2} dim={waiting} />
        </Svg>
        <View pointerEvents="none" style={[styles.middle, { left: width / 2 - R }]}>
          {waiting ? (
            <Txt kind="note">Yakında</Txt>
          ) : (
            <>
              <Animated.View style={[styles.disk, disk]}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.bold, fontSize: chain.quit ? 17 : 18, lineHeight: 20, color: color.white, textAlign: 'center' }}>{doneLabel(chain).replace(' ', '\n')}</Txt></Animated.View>
              <Animated.View style={[styles.tick, tick]}>
                <Svg width={62} height={62} viewBox="0 0 24 24"><Path d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Animated.View>
            </>
          )}
        </View>
      </Press>
      <Press accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={styles.name}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: width < 185 ? 16.5 : 18, lineHeight: 22, textAlign: 'center', flexShrink: 1 }}>{chain.name}</Txt>
          <Icon name="next" size={16} />
        </View>
        <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', marginTop: 1 }}>{sentence(chain, week, today)}</Txt>
      </Press>
    </Tile>
  );
}

/** Sıradaki güneşin yeri */
export function NewSun({ width, onPress }: { width: number; onPress: () => void }) {
  return (
    <Tile width={width}>
      <Press to={0.95} accessibilityRole="button" accessibilityLabel="Yeni zincir ekle" onPress={onPress} style={{ width, alignItems: 'center' }}>
        <Svg width={width} height={TALL}>
          <Path d={`M${width / 2} ${CY - 48}a48 48 0 1 1 -0.1 0`} fill="none" stroke={color.template} strokeWidth={2.8} strokeLinecap="round" strokeDasharray={[1, 9]} />
          <Path d={`M${width / 2 - 12} ${CY}h24M${width / 2} ${CY - 12}v24`} stroke={color.ink} strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
        <Txt style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 22, minHeight: 44, paddingTop: 4 }}>Yeni zincir</Txt>
      </Press>
    </Tile>
  );
}
const styles = StyleSheet.create({
  middle: { position: 'absolute', top: CY - R, width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  disk: { width: 84, height: 84, borderRadius: 42, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute' },
  name: { minHeight: 46, paddingHorizontal: 2, paddingTop: 4, alignSelf: 'stretch' },
});
