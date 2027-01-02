import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { chainYear, DAY, daysShort, formatDay, localToday, weeksOfYear } from '@/lib/calendar';
import { TIME } from '@/lib/motion';
import { scribbled } from '@/lib/pencil';
import { color, font } from '@/theme';
import { Press } from './motion';
import { RingShape } from './Ring';
import { SketchRing } from './SketchRing';
import { Txt } from './ui';
import { iki } from '../../ortak/dil';

type Art = { w: number; h: number };
const PLAY = { key: 1, index: 2, closes: false };
/** Yapılan günler ve onlardan oluşan halka: haftanın yedi günü altta, üçü dolu, sıradaki dördüncüsü turuncu */
function Week({ w, h }: Art) {
  // Kısa ekranda çizim küçülür, okunmayacak kadar küçülen günler çizilmez
  const days = h >= 170;
  const cell = Math.min(40, w / 7);
  const sky = days ? h - 58 : h;
  const r = sky * (days ? 0.44 : 0.4);
  return (
    <View style={{ alignItems: 'center' }}>
      <SketchRing bare width={w} height={sky} cx={w / 2} cy={sky / 2} r={r} n={3} goal={4} next play={PLAY} />
      {days && (
        <View style={{ flexDirection: 'row', height: 58 }}>
          {daysShort().map((name, i) => {
            const on = i === 0 || i === 2 || i === 4;
            return (
              <View key={name} style={{ width: cell }}>
                <Txt maxFontSizeMultiplier={1} style={{ textAlign: 'center', fontSize: 12.5, lineHeight: 20, ...(on ? { fontFamily: font.heavy } : { color: color.mute }) }}>{name}</Txt>
                <Svg width={cell} height={34}>
                  <Circle cx={cell / 2} cy={17} r={14} fill={on ? color.dolgu : color.kutu} stroke={on ? color.ink : color.faint} strokeWidth={on ? 2.2 : 1.8} />
                  {on && <Path d={scribbled(cell / 2, 17, 11.5, i + 2).d} fill="none" stroke={color.hatch} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
                </Svg>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
/** Yılın ilk dört haftası yan yana: üçüncüsü yarım kalmış, zincir sürüyor */
function Links({ w, h }: Art) {
  const today = localToday();
  const weeks = weeksOfYear(chainYear(today + 7 * DAY)).slice(0, 4);
  const cell = Math.min(84, w / 4);
  const r = Math.min(cell * 0.4, h * 0.3);
  return (
    <View>
      <Svg width={cell * 4} height={r * 2.4}>
        {[1, 2, 3].map((i) => <Line key={i} x1={cell * (i - 0.5) + r + 3} x2={cell * (i + 0.5) - r - 3} y1={r * 1.2} y2={r * 1.2} stroke={color.template} strokeWidth={2.4} strokeLinecap="round" />)}
        {weeks.map((week, i) => <RingShape key={week} bare cx={cell * (i + 0.5)} cy={r * 1.2} r={r} n={i === 2 ? 2 : 4} goal={4} seed={i + 3} />)}
      </Svg>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        {weeks.map((week) => <Txt key={week} maxFontSizeMultiplier={1} style={{ width: cell, textAlign: 'center', fontSize: 13.5, lineHeight: 19, color: color.mute }}>{formatDay(week)}</Txt>)}
      </View>
    </View>
  );
}
/** Uygulamanın ne işe yaradığını anlatan iki sayfa: bir hafta, sonra bütün yıl. Birlikte ve Uygulamalar kendi ekranlarında anlatılır */
export const slides = (): { title: string; body: string; art: (a: Art) => ReactNode }[] => [
  { title: iki('Bir alışkanlık seç, her hafta bir halka kapat.', 'Pick a habit and close one ring every week.'), body: iki('Haftada kaç gün yapacağını sen belirle. Yaptığın her gün halkaya bir parça ekler, hedefin dolunca o haftanın halkası kapanır.', 'You decide how many days a week. Every day you do it adds a piece to the ring, and when you reach your goal, that week’s ring closes.'), art: (a) => <Week {...a} /> },
  { title: iki('Halkalar birleşir, yıl boyu bir zincir olur.', 'The rings link up into a chain that runs all year.'), body: iki('Boş gün zinciri bozmaz. Yetişemediğin hafta yarım kalır, pazartesi yeni halka başlar.', 'An empty day doesn’t break the chain. A week you can’t finish stays as it is, and a new ring starts on Monday.'), art: (a) => <Links {...a} /> },
];
function Dot({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const look = useAnimatedStyle(() => ({ width: withTiming(on ? 26 : 9, TIME.fast), backgroundColor: on ? color.ink : color.template }));
  return (
    <Press to={0.9} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={{ height: 44, paddingHorizontal: 5, justifyContent: 'center' }}>
      <Animated.View style={[{ height: 9, borderRadius: 5 }, look]} />
    </Press>
  );
}
/** Karşılamada yana kayan anlatım. Kendi kendine ilerlemez */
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
    <View>
      <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / width); if (i !== at && i >= 0 && i < pages.length) setAt(i); }}>
        {pages.map((s, i) => (
          <View key={s.title} style={{ width }}>
            <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={box}>
              <Animated.View style={[{ height: art, alignItems: 'center', justifyContent: 'center' }, pic]}>
              {s.art({ w: width - 32, h: art })}
              </Animated.View>
            </Animated.View>
            <View style={{ paddingHorizontal: 24, paddingTop: 10, minHeight: 158 }}>
              <Txt accessibilityRole="header" style={{ fontFamily: font.heavy, fontSize: width < 350 ? 22 : 27, lineHeight: width < 350 ? 28 : 34, textAlign: 'center' }}>{s.title}</Txt>
              <Txt style={{ marginTop: 6, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>{s.body}</Txt>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {pages.map((s, i) => <Dot key={s.title} on={i === at} label={`${i + 1}. ${s.title}`} onPress={() => go(i)} />)}
      </View>
    </View>
  );
}
