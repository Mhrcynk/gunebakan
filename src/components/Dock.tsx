import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';

import { ADLAR, dockHazirla, dockSakla, dockVerisi, gorunen, gunesSvg, halkalar, kapsulEni, kucukSvg, OLCU, SIRA, sozle, yananlar } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { openSister } from '@/lib/openSister';
import { SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Ekranın altında kapladığı yer. dockRoom ekranın kendi alt boşluğunu da ekler */
export const DOCK_SPACE = 92;
export const dockRoom = (bottom: number) => DOCK_SPACE + Math.max(10, bottom);

/** İçinde yan uygulamaların durduğu ince kapsül. Tanıtım sayfası da bunu çizer */
export function Capsule({ ids, k = 1, spoken, onPick }: { ids: SisterId[]; /** Ölçek */ k?: number; spoken?: (id: SisterId) => string; onPick?: (id: SisterId) => void }) {
  return (
    <View style={[styles.capsule, { width: kapsulEni(ids.length) * k, height: OLCU.boy * k, borderRadius: (OLCU.boy * k) / 2, paddingHorizontal: OLCU.yan * k }]}>
      {ids.map((id) => {
        const inside = (
          <>
            <SvgXml xml={kucukSvg(id)} width={OLCU.simge * k} height={OLCU.simge * k} />
            <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 4 * k, fontFamily: font.regular, fontSize: 13 * k, lineHeight: 17 * k, textAlign: 'center' }}>{ADLAR[id]}</Txt>
          </>
        );
        if (!onPick) return <View key={id} style={styles.cell}>{inside}</View>;
        return <Press key={id} to={0.93} accessibilityRole="link" accessibilityLabel={spoken?.(id)} onPress={() => onPick(id)} style={[styles.cell, { height: '100%' }]}>{inside}</Press>;
      })}
    </View>
  );
}

/**
 * Ekranın altındaki dock. Kapalıyken yalnızca Günebakan'ın küçük işareti durur; dokununca üstünde ince bir kapsül belirir, logonun üç ışını içindekileri gösterir.
 * Çizim ve ölçüler ortak/dock.js içinde, yan uygulamalar da onu kullanır.
 */
export function Dock({ width, bottom, ground = color.white, onHome }: { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Zemin rengi */ ground?: string; /** Açıkken güneşe dokunulunca */ onHome: () => void }) {
  const { state, today, cloud } = useStore();
  const day = toISO(today);
  const data = useMemo(() => dockVerisi(state.chains, cloud.sisters, day), [state.chains, cloud.sisters, day]);
  const waiting = cloud.status === 'loading' || cloud.fetching;
  // Yan uygulamalar aynı kaydı okur, açılır açılmaz doğru hâliyle çizilirler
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
  const rise = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ translateY: 16 * (1 - p.value) }, { scale: 0.82 + 0.18 * p.value }] }));
  const sun = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (OLCU.acikken - 1) * p.value }] }));
  /** Halkanın ortasının ekranın altına uzaklığı */
  const mid = Math.max(10, bottom) + OLCU.orta;
  const fog = mid + 74;
  const ids = gorunen(SIRA, state.dock) as SisterId[];
  return (
    <View pointerEvents="box-none" accessibilityRole={Platform.OS === 'web' ? ('navigation' as never) : undefined} accessibilityLabel="Uygulamalar" style={StyleSheet.absoluteFill}>
      {/* Kaydırılan içerik işaretin altında karışmasın */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Svg width="100%" height={fog}>
          <Defs><LinearGradient id="dkSis" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={ground} stopOpacity={0} /><Stop offset="0.36" stopColor={ground} stopOpacity={1} /></LinearGradient></Defs>
          <Rect width="100%" height={fog} fill="url(#dkSis)" />
        </Svg>
      </View>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.8)' }, shade]}>
        <Pressable accessibilityLabel="Kapat" onPress={() => turn(false)} style={{ flex: 1 }} />
      </Animated.View>
      {open && ids.length > 0 && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: mid + OLCU.ust, alignItems: 'center' }}>
          <Animated.View style={rise}>
            <Capsule ids={ids} spoken={(id) => sozle(id, rings[id])} onPick={(id) => openSister(SISTERS.find((s) => s.id === id)!)} />
          </Animated.View>
        </View>
      )}
      <Press
        to={0.92}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? sozle('gunebakan', rings.gunebakan) : 'Uygulamalar'}
        onPress={() => {
          turn(!open);
          if (open) onHome();
        }}
        style={{ position: 'absolute', left: width / 2 - 38, bottom: mid - 32, width: 76, height: 76, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 }}
      >
        <Animated.View style={[{ transformOrigin: '50% 60%' }, sun]}>
          <SvgXml xml={gunesSvg(open ? yananlar(ids, rings) : undefined)} width={OLCU.logoEn} height={OLCU.logoBoy} />
        </Animated.View>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.white, borderWidth: 1.5, borderColor: color.line, boxShadow: '0 8px 28px rgba(42,36,24,0.08)' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
