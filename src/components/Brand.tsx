import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { LOGO_HALKA, LOGO_ISIK, LOGO_KALIN, LOGO_KARE } from '../../ortak/logo';
import { color } from '@/theme';
import { Txt } from './ui';

export const APP_NAME = 'Günebakan';

/** Uygulamanın işareti: kapanmış halka ve ortasındaki ışık (ortak/logo.js) */
export const Logo = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox={`${LOGO_KARE.x} ${LOGO_KARE.y} ${LOGO_KARE.en} ${LOGO_KARE.boy}`}>
    <Defs><LinearGradient id="logo" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color.acik} /><Stop offset="1" stopColor={color.dolgu} /></LinearGradient></Defs>
    <Path d={LOGO_HALKA} fill="none" stroke={color.dolgu} strokeWidth={LOGO_KALIN} strokeLinecap="round" />
    <Circle {...LOGO_ISIK} fill="url(#logo)" />
  </Svg>
);

/** Logo ve hemen yanında uygulamanın adı, tek satır */
export const Brand = ({ size }: { size: number }) => (
  <View accessible accessibilityRole="header" accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.45) }}>
    <Logo size={Math.round(size * 1.45)} />
    <Txt kind="title" numberOfLines={1} maxFontSizeMultiplier={1} style={{ flexShrink: 1, fontSize: size, lineHeight: Math.round(size * 1.3) }}>{APP_NAME}</Txt>
  </View>
);
