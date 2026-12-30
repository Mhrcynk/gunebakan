import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DAY, Day, toISO } from '@/lib/calendar';
import { asOf, Chain, countIn, doneLabel, doneToday, daysIn, closesOn, endOf, goalOf, isWaiting, lineFor, slips, startsOn } from '@/lib/chains';
import { useLook, useShades } from '@/lib/look';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { friendLine, type Group, groupLine, partsOf, startsLine } from '@/lib/together';
import { Burst } from './Burst';
import { Avatar } from './Avatar';
import { EmptySeat, FriendBadge } from './Duo';
import { GroupShape } from './GroupRing';
import { Enter, Press, Swap } from './motion';
import { RingShape } from './Ring';
import { Txt } from './ui';

const sizes = (k: number) => ({ R: 62 * k, TALL: 164 * k, CY: 96 * k, DISK: 84 * k });

const sentence = (c: Chain, week: Day, today: Day) => {
  if (isWaiting(c, today)) return startsOn(c);
  const n = countIn(c, week);
  const left = goalOf(c, week) - n;
  if (left <= 0) return n === 7 ? 'Haftanın her günü' : left < 0 ? `Kapandı, ${-left} gün fazla` : 'Halka kapandı';
  // Kalan gün yetmiyorsa sayı söz vermez, bugünün yine de sayıldığı söylenir
  if (slips(c, week, today)) return c.days[toISO(today)] ? `Bu hafta ${n} gün` : n ? `${n} gün oldu, bugün de say` : 'Bugün de sayılır';
  // Hafta ortasında başladıysa hedef, pazara kadar kalan gündür
  if (!n && left === daysIn(c, week) && left < 7) return `Pazara kadar ${left} gün`;
  return n ? `${n} gün oldu, ${left} kaldı` : c.quit ? `${left} gün kaldı` : `${left} gün yap, kapansın`;
};

const Tile = ({ width, children }: { width: number; children: ReactNode }) => <View style={{ width, alignItems: 'center', paddingBottom: 26 }}>{children}</View>;

type Props = { chain: Chain; week: Day; today: Day; width: number; /** Bilgisayarda sağda açık olan */ on: boolean; fresh: boolean; /** Tek zincir büyük durur */ alone?: boolean; /** Geçmiş bir gün açık: today o gündür */ past?: boolean; /** Yanında yürüyenler */ group?: Group | null; /** Çağrı gitti, katılan yok */ invited?: boolean; onFriend?: () => void; onSeen: () => void; onMark: () => void; onOpen: () => void };

/** Ana ekranda bir zincir: bu haftanın güneşi. İçine basınca bugün işaretlenir, adına basınca zincir açılır. */
export function Sun({ chain, week, today, width, on, fresh, alone, past, group, invited, onFriend, onSeen, onMark, onOpen }: Props) {
  const still = useReducedMotion();
  const shades = useShades();
  const { scale } = useLook();
  // Küçük telefonda ışınlar kenarda kesilmesin
  const k = alone ? 1.55 : Math.min(1, width / 174);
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
  // Az önce işaretlendiyse yarına satır bırakılabilir. Sorulan yalnızca o an, sürekli durmaz.
  const ask = !past && done && cheer.key > 0 && !cheer.on && !chain.next[toISO(today)] && !closesOn(chain, today) && endOf(chain) > today + DAY;
  const line = cheer.on ? `Oldu! ${n >= goal ? 'Bir ışın daha' : slips(chain, week, today) ? `Bu hafta ${n} gün` : `${goal - n} gün kaldı`}` : past && !waiting ? (done ? (chain.quit ? 'O gün uzak durdun' : 'O gün yaptın') : 'O gün boş') : own || sentence(chain, week, today);
  const mine = !!own && line === own;
  const SEAT = alone ? 88 : width < 160 ? 52 : 58;
  // Köşedeki küçük halka grubundur: kişi sayısı kadar pay. Tek arkadaşsa ortasında resmi durur
  const seenBy = group && (past ? { ...group, mates: group.mates.map((m) => ({ ...m, chain: asOf(m.chain, today) })) } : group);
  const parts = seenBy ? partsOf(chain, { ad: '', resim: '' }, seenBy, week, today) : [];
  const single = group?.mates.length === 1 ? group.mates[0] : null;
  const who = !group ? '' : single ? single.ad : `${group.mates.length + 1} kişi birlikte`;
  const mate = !group || waiting ? '' : single ? friendLine(single.chain, week, today, past) : startsLine(chain, group, week) || groupLine(parts, today, past);
  const FACE = Math.round(SEAT * 0.56);
  const disk = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ scale: 1 - 0.35 * p.value }] }));
  const tick = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.6 + 0.4 * p.value }] }));
  // Sonradan eklenen zincir bir kez parlar
  const glow = useSharedValue(fresh ? 1 : 0);
  useEffect(() => {
    onSeen();
    glow.value = withDelay(300, withTiming(0, { duration: 1400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(on ? 1 : 0, glow.value), [0, 1], [shades.white, shades.sand]) }), [on, shades]);
  return (
    <Tile width={width}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 26, margin: 3, marginBottom: 14 }, back]} />
      <Press
        to={0.95}
        accessibilityRole="button"
        accessibilityLabel={waiting ? `${chain.name} henüz başlamadı, zincire gir` : `${chain.name}: ${done ? (past ? 'o gün tamam, işareti kaldır' : 'bugün tamam, ayrıntıyı aç') : past ? 'o gün için işaretle' : doneToday(chain).toLocaleLowerCase('tr')}`}
        onPress={waiting ? onOpen : onMark}
        style={{ width, height: TALL }}
      >
        {cheer.key > 0 && <Burst key={cheer.key} cx={width / 2} cy={CY} r={R} delay={560} />}
        <Animated.View style={[{ transformOrigin: [width / 2, CY, 0] }, jump]}><Svg width={width} height={TALL}>
          <RingShape cx={width / 2} cy={CY} r={R} n={n} goal={goal} days={daysIn(chain, week)} seed={chain.id.charCodeAt(chain.id.length - 1)} templateWidth={3.6} dim={waiting} hot={done} />
        </Svg></Animated.View>
        <View pointerEvents="none" style={[styles.middle, { left: width / 2 - R, top: CY - R, width: R * 2, height: R * 2 }]}>
          {waiting ? (
            <Txt kind="note">Yakında</Txt>
          ) : (
            <>
              <Animated.View style={[styles.disk, { width: DISK, height: DISK, borderRadius: DISK / 2 }, disk]}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: (chain.quit ? 15.5 : 17) * (alone ? 1.3 : 1), lineHeight: alone ? 28 : 21, color: color.ink, textAlign: 'center' }}>{doneLabel(chain).replace(' ', '\n')}</Txt></Animated.View>
              <Animated.View style={[styles.tick, tick]}>
                <Svg width={62 * k} height={62 * k} viewBox="0 0 24 24"><Path d="M5.5 12.5l4.2 4.2L18.5 7.5" fill="none" stroke={color.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Animated.View>
            </>
          )}
        </View>
      </Press>
      {(group || invited) && (
        <FriendBadge size={SEAT} onPress={() => onFriend?.()} label={group ? `${who}: ${mate}. Birlikte ekranını aç` : 'Arkadaşın bekleniyor. Çağrıyı aç'} style={{ position: 'absolute', left: Math.min(width / 2 + R * 0.62, width - SEAT + (alone ? 0 : 4)), top: CY + R * 0.38 }}>
          {group ? (
            <>
              <Svg width={SEAT} height={SEAT}><GroupShape cx={SEAT / 2} cy={SEAT / 2} r={SEAT * 0.4} slices={parts} /></Svg>
              {single && <View pointerEvents="none" style={{ position: 'absolute', left: (SEAT - FACE) / 2, top: (SEAT - FACE) / 2 }}><Avatar pic={single.resim} size={FACE} /></View>}
            </>
          ) : (
            <EmptySeat size={SEAT} />
          )}
        </FriendBadge>
      )}
      <Press accessibilityRole="button" accessibilityLabel={`${chain.name} zincirine gir`} onPress={onOpen} style={[styles.name, ask && { minHeight: 0 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Txt numberOfLines={scale > 1 ? 3 : 2} style={{ fontFamily: font.heavy, fontSize: alone ? 20 : width < 160 ? 14 : 15.5, lineHeight: alone ? 28 : 23, textAlign: 'center', flexShrink: 1 }}>{chain.name}{'\u00A0›'}</Txt>
        </View>
        {!ask && <Swap value={line}>{(t) => <Txt kind="note" numberOfLines={t === own ? 3 : 1} style={{ textAlign: 'center', marginTop: 1, ...(t.startsWith('Oldu') && { fontFamily: font.heavy, color: color.ink }), ...(mine && t === line && { fontFamily: font.heavy, fontSize: alone ? 16.5 : 14, lineHeight: alone ? 23 : 20, color: color.own }) }}>{t}</Txt>}</Swap>}
      </Press>
      {ask && (
        <Press accessibilityRole="button" accessibilityLabel={`${chain.name}: yarına bir satır bırak`} onPress={onMark} hitSlop={{ top: 4, bottom: 16, left: 12, right: 12 }}>
          <Enter y={6}><Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: alone ? 16.5 : width < 160 ? 13 : 14, lineHeight: alone ? 23 : 20, textAlign: 'center', color: color.own }}>Yarına bir satır bırak</Txt></Enter>
        </Press>
      )}
      {group && (
        <View style={{ marginTop: alone ? 8 : 4, paddingHorizontal: 4, alignSelf: 'stretch' }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: alone ? 16 : 14, lineHeight: alone ? 23 : 20, textAlign: 'center' }}>{who}</Txt>
          <Txt numberOfLines={2} style={{ fontSize: alone ? 16 : 14, lineHeight: alone ? 23 : 20, textAlign: 'center' }}>{mate}</Txt>
        </View>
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
