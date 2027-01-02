import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { chainYear, DAY, formatDay, localToday, weeksOfYear } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { Txt } from './ui';
import { iki } from '../../ortak/dil';

type Art = { w: number; h: number };
/** Bir hafta: üç parçası yanmış, sıradakinin yeri kor duran halka */
const Week = ({ h }: Art) => <Ring size={Math.round(h * 0.96)} n={3} goal={4} next />;
/** Yılın ilk dört haftası yan yana: üçüncüsü yarım kalmış, zincir sürüyor */
function Links({ w, h }: Art) {
  const today = localToday();
  const weeks = weeksOfYear(chainYear(today + 7 * DAY)).slice(0, 4);
  const cell = Math.min(92, w / 4);
  const size = Math.min(cell * 0.84, h * 0.7);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {weeks.map((week, i) => (
          <View key={week} style={{ width: cell, alignItems: 'center' }}>
            {i > 0 && <View style={{ position: 'absolute', left: -(cell - size) / 2 + 2, top: size / 2 - 3, width: cell - size - 4, height: 6, borderRadius: 3, backgroundColor: color.kor }} />}
            <Ring size={size} n={i === 2 ? 2 : 4} goal={4} past={i === 2} />
            <Txt maxFontSizeMultiplier={1} style={{ textAlign: 'center', fontSize: 14, lineHeight: 20, marginTop: 8, color: color.mute }}>{formatDay(week)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
/** Uygulamanın ne işe yaradığını anlatan iki sayfa: bir hafta, sonra bütün yıl. Birlikte ve Uygulamalar kendi ekranlarında anlatılır */
export const slides = (): { title: string; body: string; art: (a: Art) => ReactNode }[] => [
  { title: iki('Bir alışkanlık seç, her hafta bir halka yak.', 'Pick a habit and light one ring every week.'), body: iki('Haftada kaç gün olacağına sen karar ver. Yaptığın her gün halkanın bir parçası yanar, hepsi yanınca o haftanın halkası kapanır.', 'You decide how many days a week. Every day you do it lights a piece of the ring, and when all of them are lit, that week’s ring closes.'), art: (a) => <Week {...a} /> },
  { title: iki('Halkalar birleşir, yıl boyu bir zincir olur.', 'The rings link up into a chain that runs all year.'), body: iki('Boş gün zinciri bozmaz. Yetişemediğin hafta yarım kalır, pazartesi yeni halka başlar.', 'An empty day doesn’t break the chain. A week you can’t finish stays as it is, and a new ring starts on Monday.'), art: (a) => <Links {...a} /> },
];
function Dot({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const look = useAnimatedStyle(() => ({ width: withTiming(on ? 26 : 9, TIME.fast), backgroundColor: on ? color.ink : color.faint }));
  return (
    <Press to={0.9} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={{ height: 44, paddingHorizontal: 5, justifyContent: 'center' }}>
      <Animated.View style={[{ height: 9, borderRadius: 5 }, look]} />
    </Press>
  );
}
/** Karşılamada yana kayan anlatım. Kendi kendine ilerlemez */
/** Halkanın ışığı kaydırılan alanın üst kenarında kesilmesin diye bırakılan yer */
const ROOM = 60;
export function Slides({ width, art, small = false }: { width: number; /** Çizimin boyu */ art: number; /** Üstünde bir şey açıldı: çizim yarıya iner */ small?: boolean }) {
  const [at, setAt] = useState(0);
  const pages = slides();
  const p = useSharedValue(small ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(small ? 1 : 0, TIME.fast);
  }, [small, p]);
  const box = useAnimatedStyle(() => ({ height: art * (1 - 0.5 * p.value) }));
  const pic = useAnimatedStyle(() => ({ transform: [{ translateY: -0.25 * art * p.value }, { scale: 1 - 0.5 * p.value }] }));
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const go = (i: number) => {
    setAt(i);
    list.current?.scrollTo({ x: i * width, animated: true });
  };
  return (
    <View style={{ marginTop: -ROOM }}>
      <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / width); if (i !== at && i >= 0 && i < pages.length) setAt(i); }}>
        {pages.map((s, i) => (
          <View key={s.title} style={{ width, paddingTop: ROOM }}>
            <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={box}>
              <Animated.View style={[{ height: art, alignItems: 'center', justifyContent: 'center' }, pic]}>
              {s.art({ w: width - 32, h: art })}
              </Animated.View>
            </Animated.View>
            <View style={{ paddingHorizontal: 24, paddingTop: 18, minHeight: 196 }}>
              <Txt accessibilityRole="header" style={{ fontFamily: font.heavy, fontSize: width < 350 ? 25 : 31, lineHeight: width < 350 ? 31 : 39, letterSpacing: -0.4 }}>{s.title}</Txt>
              <Txt style={{ marginTop: 10, color: color.mute }}>{s.body}</Txt>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', paddingHorizontal: 19 }}>
        {pages.map((s, i) => <Dot key={s.title} on={i === at} label={`${i + 1}. ${s.title}`} onPress={() => go(i)} />)}
      </View>
    </View>
  );
}
