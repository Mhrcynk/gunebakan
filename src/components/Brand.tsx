import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { LOGO_CIZGI, LOGO_DAIRE, LOGO_KARE } from '../../ortak/logo';
import { LOGO_ICI } from '../../ortak/renk';
import { color } from '@/theme';
import { Txt } from './ui';

export const APP_NAME = 'Günebakan';

/** Uygulama simgesinin zeminsiz hâli. Çizimi ortak/logo.js içinde, dock da onu kullanır */
export const Logo = ({ size }: { size: number }) => (
  <Svg width={size * 0.82} height={size} viewBox={`${LOGO_KARE.x} ${LOGO_KARE.y} ${LOGO_KARE.en} ${LOGO_KARE.boy}`}>
    <Path d={LOGO_DAIRE} fill={LOGO_ICI} />
    {LOGO_CIZGI.map((p) => <Path key={p.kalin} d={p.d} fill="none" stroke={p.renk === '#2A2418' ? color.ink : p.renk} strokeWidth={p.kalin} strokeLinecap="round" strokeLinejoin="round" />)}
  </Svg>
);

/** Işınlar yalnızca yukarıda olduğu için halkanın ortası çizimin ortasından aşağıda kalır; o kadar yukarı alınır ki halka ile ad aynı hizada dursun */
export const HALKA_PAYI = (257 - (LOGO_KARE.y + LOGO_KARE.boy / 2)) / LOGO_KARE.boy;

/** Logo ve hemen yanında uygulamanın adı, tek satır */
export const Brand = ({ size }: { size: number }) => (
  <View accessible accessibilityRole="header" accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.38) }}>
    <View style={{ top: -HALKA_PAYI * Math.round(size * 1.66) }}><Logo size={Math.round(size * 1.66)} /></View>
    <Txt kind="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ flexShrink: 1, fontSize: size, lineHeight: Math.round(size * 1.32) }}>{APP_NAME}</Txt>
  </View>
);
