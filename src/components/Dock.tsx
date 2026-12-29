import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';

import { ADLAR, dockHazirla, dockSakla, dockVerisi, gorunen, gunesSvg, halkalar, kucukSvg, SAG, SOL, sozle } from '../../ortak/dock';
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

/**
 * Ana ekranın altındaki dock. Kapalıyken yalnızca Günebakan'ın işareti durur; dokununca yan uygulamalar iki yanından açılır.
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
    p.value = still ? Number(to) : withTiming(Number(to), TIME.fast);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && turn(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const shade = useAnimatedStyle(() => ({ opacity: p.value }));
  const panel = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scaleX: 0.3 + 0.7 * p.value }] }));
  const tight = width <= 350;
  const small = tight ? 46 : 54;
  const big = tight ? 60 : 66;
  const low = Math.max(8, bottom);
  const label = { fontSize: tight ? 10 : 12, lineHeight: tight ? 14 : 16, color: color.mute, textAlign: 'center' } as const;
  const side = (ids: string[]) => (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {(gorunen(ids, state.dock) as SisterId[]).map((id) => (
        <Press key={id} to={0.93} accessibilityRole="link" accessibilityLabel={sozle(id, rings[id])} onPress={() => openSister(SISTERS.find((s) => s.id === id)!)} style={{ flex: 1, minHeight: 84, alignItems: 'center', justifyContent: 'center' }}>
          <SvgXml xml={kucukSvg(id, rings[id])} width={small} height={small} />
          <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[label, { marginTop: 3 }]}>{ADLAR[id]}</Txt>
        </Press>
      ))}
    </View>
  );
  return (
    <View pointerEvents="box-none" accessibilityRole={Platform.OS === 'web' ? ('navigation' as never) : undefined} accessibilityLabel="Uygulamalar" style={StyleSheet.absoluteFill}>
      {/* Kaydırılan içerik işaretin altında karışmasın */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Svg width={width} height={124 + bottom}>
          <Defs><LinearGradient id="dkSis" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.white} stopOpacity={0} /><Stop offset="0.36" stopColor={color.white} stopOpacity={1} /></LinearGradient></Defs>
          <Rect width={width} height={124 + bottom} fill="url(#dkSis)" />
        </Svg>
      </View>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,36,24,0.42)' }, shade]}>
        <Pressable accessibilityLabel="Kapat" onPress={() => turn(false)} style={{ flex: 1 }} />
      </Animated.View>
      {open && (
        <Animated.View style={[{ position: 'absolute', left: tight ? 4 : 8, right: tight ? 4 : 8, bottom: low, height: 116, borderRadius: 34, backgroundColor: color.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: tight ? 0 : 4 }, panel]}>
          {side(SOL)}
          <View style={{ width: tight ? 72 : 88 }} />
          {side(SAG)}
        </Animated.View>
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
        <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[label, { fontFamily: font.heavy, fontSize: tight ? 11.5 : 12.5, lineHeight: 17, color: color.ink }]}>{open ? ADLAR.gunebakan : 'Uygulamalar'}</Txt>
      </Press>
    </View>
  );
}
