import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from '@/theme';
import { Txt } from './ui';

export const APP_NAME = 'Güneşi Kaçırma';

/** Uygulama simgesinin zeminsiz hâli. Kaynağı assets/logo.svg: simge değişirse burası da değişir. */
const PIECES = [
  { d: 'M287 111L300 113L312 116L324 122L335 128L345 136L355 144L365 153L373 163L380 174L386 186L390 198L393 210L397 222L398 226', stroke: color.ink },
  { d: 'M404 287L400 300L395 312L388 323L380 333L373 343L365 353L356 362L347 371L337 378L326 384L314 390L303 396L291 401L287 402', stroke: color.ink },
  { d: 'M225 400L214 396L202 390L191 385L179 380L168 374L157 367L147 359L139 349L131 338L125 327L119 316L113 304L110 292L109 287', stroke: color.ink },
  { d: 'M112 225L115 213L119 201L123 189L128 177L135 165L143 155L153 147L164 140L175 133L186 127L197 121L209 117L221 114L226 113', stroke: color.sun },
];
export const Logo = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="86 88 340 338">
    {PIECES.map((p) => <Path key={p.d} d={p.d} fill="none" stroke={p.stroke} strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />)}
  </Svg>
);

/** Logo ve hemen yanında uygulamanın adı, tek satır */
export const Brand = ({ size }: { size: number }) => (
  <View accessible accessibilityRole="header" accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.38) }}>
    <Logo size={Math.round(size * 1.42)} />
    <Txt kind="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ flexShrink: 1, fontSize: size, lineHeight: Math.round(size * 1.32) }}>{APP_NAME}</Txt>
  </View>
);
