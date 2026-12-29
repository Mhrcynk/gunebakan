import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';

import { dockVerisi, gorunen, gunesSvg, halkalar, isini, OLCU, SIRA, sozle } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { openSister } from '@/lib/openSister';
import { SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import { Capsule } from './Capsule';
import { Press } from './motion';

export { DOCK_SPACE, dockRoom } from './Capsule';
export type DockProps = { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Zemin rengi */ ground?: string; /** Tarayıcıda dockun ortası, verilmezse ekranın ortası */ middle?: number; /** Açıkken güneşe dokunulunca */ onHome: () => void };

/**
 * Ekranın altındaki dock, telefon uygulamasında. Tarayıcıdaki karşılığı Dock.web.tsx, davranışları aynıdır.
 * Kapalıyken yalnızca Günebakan'ın küçük işareti durur; dokununca üstünde ince bir kapsül belirir. Seçilen uygulamanın yönündeki ışın turuncudur.
 */
export function Dock({ width, bottom, ground = color.white, onHome }: DockProps) {
  const { state, today, cloud } = useStore();
  const day = toISO(today);
  const rings = useMemo(() => halkalar(dockVerisi(state.chains, cloud.sisters, day), day), [state.chains, cloud.sisters, day]);
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  /** Kapanırken de çizilir, hareketi bitince kalkar */
  const [shown, setShown] = useState(false);
  const [picked, setPicked] = useState<SisterId | null>(null);
  const p = useSharedValue(0);
  const turn = (to: boolean) => {
    setOpen(to);
    if (to) setShown(true);
    if (to) setPicked(null);
    if (still) {
      p.value = Number(to);
      return setShown(to);
    }
    p.value = withTiming(Number(to), to ? TIME.open : TIME.close, (done) => {
      if (done && !to) runOnJS(setShown)(false);
    });
  };
  const shade = useAnimatedStyle(() => ({ opacity: p.value }));
  const rise = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ translateY: 18 * (1 - p.value) }, { scale: 0.84 + 0.16 * p.value }] }));
  const sun = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (OLCU.acikken - 1) * p.value }] }));
  /** Halkanın ortasının ekranın altına uzaklığı */
  const mid = Math.max(10, bottom) + OLCU.orta;
  const fog = mid + 74;
  const ids = gorunen(SIRA, state.dock) as SisterId[];
  return (
    <View pointerEvents="box-none" accessibilityLabel="Uygulamalar" style={StyleSheet.absoluteFill}>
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
      {shown && ids.length > 0 && (
        <View pointerEvents={open ? 'box-none' : 'none'} style={{ position: 'absolute', left: 0, right: 0, bottom: mid + OLCU.ust, alignItems: 'center' }}>
          <Animated.View style={rise}>
            <Capsule
              ids={ids}
              spoken={(id) => sozle(id, rings[id])}
              onPick={(id) => {
                turn(false);
                setPicked(id);
                openSister(SISTERS.find((s) => s.id === id)!);
              }}
            />
          </Animated.View>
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
        style={{ position: 'absolute', left: width / 2 - 38, bottom: mid - 32, width: 76, height: 76, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 }}
      >
        <Animated.View style={[{ transformOrigin: '50% 60%' }, sun]}>
          <SvgXml xml={gunesSvg(picked ? isini(ids, picked) : -1)} width={OLCU.logoEn} height={OLCU.logoBoy} />
        </Animated.View>
      </Press>
    </View>
  );
}
