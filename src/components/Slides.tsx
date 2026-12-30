import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { SvgXml } from 'react-native-svg';

import { gunesSvg, kapsulEni, OLCU, SIRA } from '../../ortak/dock';
import { SisterId } from '@/lib/sisters';
import { TIME } from '@/lib/motion';
import { color, font } from '@/theme';
import { Tip } from './Aim';
import { Capsule } from './Capsule';
import { Press } from './motion';
import { GroupRing } from './GroupRing';
import { Ring } from './Ring';
import { SketchRing } from './SketchRing';
import { Txt } from './ui';
import { YearSun } from './YearSun';

type Art = { w: number; h: number };
/** Üç hafta: kapandı, yarım kaldı, yenisi sürüyor. Çizgi hiç kopmaz */
const Weeks = ({ w, h, tip }: Art & { /** Üçü de kapandı, sonuncusu zincirin ucu */ tip?: boolean }) => {
  const s = Math.min(w * 0.3, h * 0.72);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: s * 0.5625 - 2, height: 4, borderRadius: 2, backgroundColor: color.ink }} />
      {/* Sarmalanmazsa çizgi halkaların üstüne çıkar */}
      {(tip ? [4, 4, 4] : [4, 2, 4]).map((n, i) => <View key={i}><Ring size={s} n={n} goal={4} seed={i + 3} bare />{tip && i === 2 && <Svg width={s} height={s} viewBox="0 0 80 80" style={{ position: 'absolute' }}><Tip cx={40} cy={45} r={33} width={4} /></Svg>}</View>)}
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
const Together = ({ h }: Art) => <GroupRing edged r={h * 0.27} face={Math.round(h * 0.17)} slices={[{ q: 1, pic: 'cizim:dag' }, { q: 1, pic: 'cizim:gunes' }, { q: 1, pic: 'cizim:dalga' }, { q: 1, pic: 'cizim:fincan' }]} />;
/** Dockun açık hâli: logonun üç ışınının gösterdiği üç uygulama */
const Apps = ({ w, h }: Art) => {
  const k = Math.min(1.1, w / kapsulEni(3), h / 200);
  return (
    <View style={{ alignItems: 'center' }}>
      <Capsule ids={SIRA as SisterId[]} k={k} />
      <SvgXml xml={gunesSvg(1)} width={OLCU.logoEn * 1.6 * k} height={OLCU.logoBoy * 1.6 * k} style={{ marginTop: 16 * k }} />
    </View>
  );
};
/** Uygulamanın yaptığı yedi iş, her biri bir cümlede. Yeni özellik eklenince buraya da bakılır */
export const SLIDES: { title: string; body: string; art: (a: Art) => ReactNode }[] = [
  { title: 'Her gün bir parça.', body: 'Haftada kaç gün, sen seç. Yaptığın ya da uzak durduğun her gün bir parça olur.', art: () => null },
  { title: 'Boş gün zinciri bozmaz.', body: 'Ceza yok, sıfırlanma yok. Pazartesi yeni halkayla başlarsın.', art: (a) => <Weeks {...a} /> },
  { title: '52 hafta, bir güneş.', body: 'Kapanan her halka, yılına bir ışın ekler.', art: ({ h }) => <YearSun size={h} n={31} total={52} /> },
  { title: 'Yarınki sana bir satır.', body: 'Kaldığın yeri yaz, yarın karşına çıksın. Haftadan aklında kalan defterinde birikir.', art: (a) => <Note {...a} /> },
  { title: 'Yan yana daha kolay.', body: 'Bir zinciri arkadaşlarınla yürüt. Herkes kendi haftasını kapatınca ortak halkanız da kapanır.', art: (a) => <Together {...a} /> },
  { title: 'Ucunda bir şey olsun.', body: 'Halkalar kapanınca ne yapacağını yaz, zamanı gelince gününü seç.', art: (a) => <Weeks {...a} tip /> },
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
export function Slides({ width, art, small = false }: { width: number; /** Çizimin boyu */ art: number; /** Üstünde bir şey açıldı: çizim yarıya iner */ small?: boolean }) {
  const [at, setAt] = useState(0);
  const [play] = useState({ key: 1, index: 3, closes: true });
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
      <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / width); if (i !== at && i >= 0 && i < SLIDES.length) setAt(i); }}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={{ width }}>
            <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={box}>
              <Animated.View style={[{ height: art, alignItems: 'center', justifyContent: 'center' }, pic]}>
              {i === 0 ? <SketchRing width={width} height={art} cx={width / 2} cy={art * 0.56} r={art * 0.33} n={4} goal={4} hot play={play} /> : s.art({ w: width - 32, h: art })}
              </Animated.View>
            </Animated.View>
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
