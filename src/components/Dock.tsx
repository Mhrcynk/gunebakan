import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';

import { ADLAR, dockHazirla, dockSakla, dockVerisi, gorunen, gunesSvg, halkalar, isinSvg, kucukSvg, SIRA, sozle, yelpaze } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { openSister } from '@/lib/openSister';
import { SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Ana ekranın altında kapladığı yer. Ekranın kendi alt boşluğu ayrıca eklenir */
export const DOCK_SPACE = 106;

/** Işının ucundaki uygulama: güneşin ortasından yerine gider */
function Tip({ p, i, x, y, children }: { p: SharedValue<number>; i: number; x: number; y: number; children: ReactNode }) {
  const look = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, (p.value - i * 0.1) / 0.8));
    return { opacity: t, transform: [{ translateX: -x * (1 - t) }, { translateY: y * (1 - t) }, { scale: 0.3 + 0.7 * t }] };
  });
  return <Animated.View style={look}>{children}</Animated.View>;
}

/**
 * Ana ekranın altındaki dock. Kapalıyken yalnızca Günebakan'ın işareti durur; dokununca arkasından gün doğar, üç ışının ucunda yan uygulamalar açılır.
 * Çizim ve hesap ortak/dock.js içinde, yan uygulamalar da onu kullanır: ölçü değişirse ikisi birlikte değişir.
 */
export function Dock({ width, bottom, onHome }: { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Açıkken güneşe dokunulunca: zaten buradasın, başa dön */ onHome: () => void }) {
  const { state, today, cloud } = useStore();
  const day = toISO(today);
  const data = useMemo(() => dockVerisi(state.chains, cloud.sisters, day), [state.chains, cloud.sisters, day]);
  const waiting = cloud.status === 'loading' || cloud.fetching;
  // Yan uygulamalar aynı kaydı okur, açılır açılmaz doğru halkayla çizilirler
  useEffect(() => {
    if (Platform.OS === 'web' && !waiting) dockSakla({ veri: data, ayar: state.dock });
  }, [data, state.dock, waiting]);
  useEffect(() => {
    if (Platform.OS === 'web') dockHazirla('gunebakan', state.dock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rings = useMemo(() => halkalar(data, day), [data, day]);
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const p = useSharedValue(0);
  const turn = (to: boolean) => {
    setOpen(to);
    p.value = still ? Number(to) : withTiming(Number(to), TIME.open);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && turn(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const shade = useAnimatedStyle(() => ({ opacity: p.value }));
  const grow = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.24 + 0.76 * p.value }] }));
  const rays = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.6 + 0.4 * p.value }] }));
  const tight = width <= 350;
  const big = tight ? 60 : 66;
  const low = Math.max(8, bottom);
  /** Güneşin ortasının ekranın altına uzaklığı */
  const mid = low + 68;
  const ids = gorunen(SIRA, state.dock) as SisterId[];
  const { R, simge, yerler } = yelpaze(ids.length, width);
  return (
    <View pointerEvents="box-none" accessibilityRole={Platform.OS === 'web' ? ('navigation' as never) : undefined} accessibilityLabel="Uygulamalar" style={StyleSheet.absoluteFill}>
      {/* Kaydırılan içerik işaretin altında karışmasın */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Svg width="100%" height={124 + bottom}>
          <Defs><LinearGradient id="dkSis" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.white} stopOpacity={0} /><Stop offset="0.36" stopColor={color.white} stopOpacity={1} /></LinearGradient></Defs>
          <Rect width="100%" height={124 + bottom} fill="url(#dkSis)" />
        </Svg>
      </View>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,36,24,0.42)' }, shade]}>
        <Pressable accessibilityLabel="Kapat" onPress={() => turn(false)} style={{ flex: 1 }} />
      </Animated.View>
      {open && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: width / 2 - R, bottom: 0, width: R * 2, height: mid + R }}>
          {/* Doğan güneş: ölçeği güneşin ortasından büyür */}
          <Animated.View style={[{ position: 'absolute', left: 0, bottom: mid - R, width: R * 2, height: R * 2 }, grow]}>
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: R + mid, borderTopLeftRadius: R, borderTopRightRadius: R, backgroundColor: color.sand }} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: R - 80, bottom: mid - 80 }, rays]}><SvgXml xml={isinSvg(yerler, ids, rings)} width={160} height={160} /></Animated.View>
          {ids.map((id, i) => (
            <View key={id} style={{ position: 'absolute', left: R + yerler[i].x - 46, bottom: mid + yerler[i].y - simge / 2 - 20, width: 92 }}>
              <Tip p={p} i={i} x={yerler[i].x} y={yerler[i].y}>
                <Press to={0.93} accessibilityRole="link" accessibilityLabel={sozle(id, rings[id])} onPress={() => openSister(SISTERS.find((s) => s.id === id)!)} style={{ alignItems: 'center' }}>
                  <View style={{ borderRadius: simge / 2, backgroundColor: color.white }}><SvgXml xml={kucukSvg(id, rings[id])} width={simge} height={simge} /></View>
                  <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 3, fontFamily: font.heavy, fontSize: tight ? 12 : 13, lineHeight: 17, textAlign: 'center' }}>{ADLAR[id]}</Txt>
                </Press>
              </Tip>
            </View>
          ))}
        </View>
      )}
      <Press
        to={0.94}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? sozle('gunebakan', rings.gunebakan) : 'Uygulamalar'}
        onPress={() => {
          turn(!open);
          if (open) onHome();
        }}
        style={{ position: 'absolute', left: width / 2 - 46, bottom: low + 9, width: 92, alignItems: 'center' }}
      >
        <View style={{ padding: 4, borderRadius: 45, backgroundColor: color.white, borderWidth: 2, borderColor: open ? color.white : color.line, marginBottom: 3 }}>
          <SvgXml xml={gunesSvg()} width={big} height={big} />
        </View>
        <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: font.heavy, fontSize: tight ? 11.5 : 12.5, lineHeight: 17, textAlign: 'center' }}>{open ? ADLAR.gunebakan : 'Uygulamalar'}</Txt>
      </Press>
    </View>
  );
}
