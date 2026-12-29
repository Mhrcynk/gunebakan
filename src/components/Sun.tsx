import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DAY, Day, formatDay, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, doneLabel, doneToday, daysIn, closesOn, endOf, goalOf, isVowed, isWaiting, lineFor } from '@/lib/chains';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Burst } from './Burst';
import { Enter, Press, Swap } from './motion';
import { RingShape } from './Ring';
import { Txt } from './ui';

const sizes = (k: number) => ({ R: 62 * k, TALL: 164 * k, CY: 96 * k, DISK: 84 * k });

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

type Props = { chain: Chain; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Tek zincir büyük durur */ alone?: boolean; /** Geçmiş bir gün açık: today o gündür */ past?: boolean; /** Söz seçiliyor. off: bu zincire söz verilemez */ vow?: 'off' | 'no' | 'yes'; onSeen: () => void; onMark: () => void; onOpen: () => void };

/** Ana ekranda bir zincir: bu haftanın güneşi. İçine basınca bugün işaretlenir, adına basınca zincir açılır. */
export function Sun({ chain, week, today, width, on, fresh, alone, past, vow, onSeen, onMark, onOpen }: Props) {
  const still = useReducedMotion();
  const k = alone ? 1.55 : 1;
  const { R, TALL, CY, DISK } = sizes(k);
  const done = !!chain.days[toISO(today)];
  const waiting = isWaiting(chain, today);
  const p = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    p.value = still ? (done ? 1 : 0) : withTiming(done ? 1 : 0, TIME.fast);
  }, [done, still, p]);
  // İşaretlenince ışıklar fırlar, alttaki yazı kısa süre sevinir. Halka kapanıyorsa kutlama kendi ekranındadır.
  const n = countIn(chain, week);
  const goal = goalOf(chain, week);
  const [was, setWas] = useState(done);
  const [cheer, setCheer] = useState({ key: 0, on: false });
  if (done !== was) {
    setWas(done);
    setCheer((c) => (done && n !== goal ? { key: c.key + 1, on: true } : { ...c, on: false }));
  }
  const bump = useSharedValue(1);
  useEffect(() => {
    if (!cheer.on) return;
    if (!still) bump.value = withDelay(560, withSequence(withTiming(1.07, TIME.quick), withTiming(1, TIME.fast)));
    const t = setTimeout(() => setCheer((c) => ({ ...c, on: false })), 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cheer.key, cheer.on]);
  const jump = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  // Kendine bıraktığın satır bugün yapılana kadar güneşin altında durur
  const own = done || past ? '' : lineFor(chain, today);
  const vowed = vow ? vow === 'yes' : isVowed(chain, today);
  // Az önce işaretlendiyse yarına satır bırakılabilir. Sorulan yalnızca o an, sürekli durmaz.
  const ask = !past && done && cheer.key > 0 && !cheer.on && !chain.next[toISO(today)] && !closesOn(chain, today) && endOf(chain) > today + DAY;
  const line = cheer.on ? `Oldu! ${n < goal ? `${goal - n} gün kaldı` : 'Bir ışın daha'}` : vow === 'yes' ? 'Söz' : past && !waiting ? (done ? (chain.quit ? 'O gün uzak durdun' : 'O gün yaptın') : 'O gün boş') : own || (vowed ? 'Bugün söz verdin' : sentence(chain, week, today));
  const mine = (!!own && line === own) || line === 'Söz' || line === 'Bugün söz verdin';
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
        accessibilityLabel={waiting ? `${chain.name} henüz başlamadı, zincire gir` : `${chain.name}: ${vow ? (vow === 'yes' ? 'söz verildi, vazgeç' : 'bugün için söz ver') : done ? (past ? 'o gün tamam, işareti kaldır' : 'bugün tamam, ayrıntıyı aç') : past ? 'o gün için işaretle' : doneToday(chain).toLocaleLowerCase('tr')}`}
        disabled={vow === 'off'}
        onPress={waiting && !vow ? onOpen : onMark}
        style={{ width, height: TALL, ...(vow === 'off' && { opacity: 0.3 }) }}
      >
        {cheer.key > 0 && <Burst key={cheer.key} cx={width / 2} cy={CY} r={R} delay={560} />}
        <Animated.View style={[{ transformOrigin: [width / 2, CY, 0] }, jump]}><Svg width={width} height={TALL}>
          <RingShape cx={width / 2} cy={CY} r={R} n={n} goal={goal} days={daysIn(chain, week)} seed={chain.id.charCodeAt(chain.id.length - 1)} templateWidth={3.6} dim={waiting} hot={done} vow={vowed} />
        </Svg></Animated.View>
        <View pointerEvents="none" style={[styles.middle, { left: width / 2 - R, top: CY - R, width: R * 2, height: R * 2 }]}>
          {waiting ? (
            <Txt kind="note">Yakında</Txt>
          ) : (
            <>
              <Animated.View style={[styles.disk, { width: DISK, height: DISK, borderRadius: DISK / 2 }, disk]}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: (chain.quit ? 15.5 : 17) * (alone ? 1.3 : 1), lineHeight: alone ? 28 : 21, color: color.ink, textAlign: 'center' }}>{vow && vow !== 'off' ? 'Söz\nver' : doneLabel(chain).replace(' ', '\n')}</Txt></Animated.View>
              {vow === 'yes' && (
                <View style={[styles.disk, { position: 'absolute', width: DISK, height: DISK, borderRadius: DISK / 2 }]}>
                  <Svg width={50 * k} height={50 * k} viewBox="0 0 24 24"><Path d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
                </View>
              )}
              <Animated.View style={[styles.tick, tick]}>
                <Svg width={62 * k} height={62 * k} viewBox="0 0 24 24"><Path d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Animated.View>
            </>
          )}
        </View>
      </Press>
      <Press accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={[styles.name, ask && { minHeight: 0 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: alone ? 20 : width < 160 ? 14 : 15.5, lineHeight: alone ? 28 : 23, textAlign: 'center', flexShrink: 1 }}>{chain.name}{'\u00A0›'}</Txt>
        </View>
        {!ask && <Swap value={line}>{(t) => <Txt kind="note" numberOfLines={t === own ? 3 : 1} style={{ textAlign: 'center', marginTop: 1, ...(t.startsWith('Oldu') && { fontFamily: font.heavy, color: color.ink }), ...(mine && t === line && { fontFamily: font.heavy, fontSize: alone ? 16.5 : 14, lineHeight: alone ? 23 : 20, color: color.own }) }}>{t}</Txt>}</Swap>}
      </Press>
      {ask && (
        <Press accessibilityRole="button" accessibilityLabel={`${chain.name}: yarına bir satır bırak`} onPress={onMark} hitSlop={{ top: 4, bottom: 16, left: 12, right: 12 }}>
          <Enter y={6}><Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: alone ? 16.5 : width < 160 ? 13 : 14, lineHeight: alone ? 23 : 20, textAlign: 'center', color: color.own }}>Yarına bir satır bırak</Txt></Enter>
        </Press>
      )}
    </Tile>
  );
}

const styles = StyleSheet.create({
  middle: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  disk: { backgroundColor: color.tint, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute' },
  name: { minHeight: 46, paddingHorizontal: 2, paddingTop: 4, alignSelf: 'stretch' },
});
