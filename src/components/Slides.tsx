import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { ADLAR, gunesSvg, isinSvg, kucukSvg, SIRA, yelpaze } from '../../ortak/dock';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Ring } from './Ring';
import { SketchRing } from './SketchRing';
import { Txt } from './ui';
import { YearSun } from './YearSun';

type Art = { w: number; h: number };
/** Üç hafta: kapandı, yarım kaldı, yenisi sürüyor. Çizgi hiç kopmaz */
const Weeks = ({ w, h }: Art) => {
  const s = Math.min(w * 0.3, h * 0.72);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: s * 0.5625 - 2, height: 4, borderRadius: 2, backgroundColor: color.ink }} />
      {/* Sarmalanmazsa çizgi halkaların üstüne çıkar */}
      {[4, 2, 4].map((n, i) => <View key={i}><Ring size={s} n={n} goal={4} seed={i + 3} bare /></View>)}
    </View>
  );
};
/** Dünden kalan satır, güneşin altında */
const Note = ({ h }: Art) => (
  <View style={{ alignItems: 'center' }}>
    <Ring size={h * 0.62} n={2} goal={4} seed={4} hot />
    <View style={{ marginTop: 6, backgroundColor: color.white, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 18 }}>
      <Txt kind="note">Dünden kalan satır</Txt>
      <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>42. sayfadan devam</Txt>
    </View>
  </View>
);
/** İç içe geçen iki halka */
const Pair = ({ h }: Art) => {
  const s = h * 0.82;
  return (
    <View style={{ flexDirection: 'row' }}>
      <Ring size={s} n={4} goal={4} seed={3} bare />
      <View style={{ marginLeft: -s * 0.42 }}><Ring size={s} n={3} goal={3} seed={6} bare /></View>
    </View>
  );
};
/** Dockun açık hâli: güneşin üç ışını, uçlarında üç uygulama */
const Apps = ({ w, h }: Art) => {
  const { simge, yerler } = yelpaze(3, 390);
  const k = Math.min(1, h / 222, w / 330);
  const names = k > 0.8;
  const state = { hedef: 5, n: 3, bugun: true };
  return (
    <View style={{ width: 330 * k, height: 222 * k }}>
      <SvgXml xml={gunesSvg()} width={78 * k} height={78 * k} style={{ position: 'absolute', left: 126 * k, bottom: 6 * k }} />
      <SvgXml xml={isinSvg(yerler, SIRA, { ingilizce: state })} width={160 * k} height={160 * k} style={{ position: 'absolute', left: 85 * k, bottom: -35 * k }} />
      {SIRA.map((id, i) => (
        <View key={id} style={{ position: 'absolute', left: (165 + yerler[i].x - 46) * k, bottom: (45 + yerler[i].y - simge / 2) * k - 20, width: 92 * k, alignItems: 'center' }}>
          <View style={{ borderRadius: 40, backgroundColor: color.white }}><SvgXml xml={kucukSvg(id, { ...state, bugun: id === 'ingilizce' })} width={simge * k} height={simge * k} /></View>
          <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontFamily: font.heavy, fontSize: 13, lineHeight: 20, opacity: names ? 1 : 0 }}>{ADLAR[id as keyof typeof ADLAR]}</Txt>
        </View>
      ))}
    </View>
  );
};
/** Uygulamanın yaptığı altı iş, her biri bir cümlede. Yeni özellik eklenince buraya da bakılır */
export const SLIDES: { title: string; body: string; art: (a: Art) => ReactNode }[] = [
  { title: 'Her gün bir parça.', body: 'Haftada kaç gün, sen seç. Yaptığın ya da uzak durduğun her gün bir parça olur.', art: () => null },
  { title: 'Boş gün zinciri bozmaz.', body: 'Ceza yok, sıfırlanma yok. Pazartesi yeni halkayla başlarsın.', art: (a) => <Weeks {...a} /> },
  { title: '52 hafta, bir güneş.', body: 'Kapanan her halka, yılına bir ışın ekler.', art: ({ h }) => <YearSun size={h} n={31} total={52} /> },
  { title: 'Yarınki sana bir satır.', body: 'Kaldığın yeri yaz, yarın karşına çıksın. Haftadan aklında kalan defterinde birikir.', art: (a) => <Note {...a} /> },
  { title: 'Yan yana daha kolay.', body: 'Bir zinciri arkadaşınla yürüt. Aynı hafta kapatırsanız halkalarınız birbirine geçer.', art: (a) => <Pair {...a} /> },
  { title: 'Bir güneş, üç uygulama.', body: 'Sigarayı bırak, İngilizce konuş, kitabını oku. Hepsi zincirine işlenir.', art: (a) => <Apps {...a} /> },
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
export function Slides({ width, art }: { width: number; /** Çizimin boyu */ art: number }) {
  const [at, setAt] = useState(0);
  const [play] = useState({ key: 1, index: 3, closes: true });
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const go = (i: number) => {
    setAt(i);
    list.current?.scrollTo({ x: i * width, animated: true });
  };
  return (
    <View>
      <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / width); if (i !== at && i >= 0 && i < SLIDES.length) setAt(i); }}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={{ width }}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: art, alignItems: 'center', justifyContent: 'center' }}>
              {i === 0 ? <SketchRing width={width} height={art} cx={width / 2} cy={art * 0.56} r={art * 0.33} n={4} goal={4} hot play={play} /> : s.art({ w: width - 32, h: art })}
            </View>
            <View style={{ paddingHorizontal: 24, paddingTop: 10, minHeight: 142 }}>
              <Txt accessibilityRole="header" style={{ fontFamily: font.heavy, fontSize: width < 350 ? 22 : 27, lineHeight: width < 350 ? 28 : 34, textAlign: 'center' }}>{s.title}</Txt>
              <Txt style={{ marginTop: 6, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>{s.body}</Txt>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {SLIDES.map((s, i) => <Dot key={s.title} on={i === at} label={`${i + 1}. ${s.title}`} onPress={() => go(i)} />)}
      </View>
    </View>
  );
}
