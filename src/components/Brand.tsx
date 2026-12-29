import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from '@/theme';
import { Txt } from './ui';

export const APP_NAME = 'Günebakan';

/** Uygulama simgesinin zeminsiz hâli: uygulamadaki kapanmış halka. Kaynağı assets/logo.svg: simge değişirse burası da değişir. */
const DISK = 'M256 118C289 118 331 136 354 159C377 182 393 224 393 257C393 290 376 331 353 354C330 377 288 396 256 396C224 396 181 378 158 355C135 332 118 290 118 257C118 224 136 183 159 160C182 137 223 118 256 118Z';
const LINES = [
  { d: 'M135 242L256 137M141 298L307 145M165 339L349 178M203 367L369 213M258 379L379 274', stroke: color.sun, width: 24 },
  { d: 'M287 111L300 113L312 116L324 122L335 128L345 136L355 144L365 153L373 163L380 174L386 186L390 198L393 210L397 222L398 226M404 287L400 300L395 312L388 323L380 333L373 343L365 353L356 362L347 371L337 378L326 384L314 390L303 396L291 401L287 402M225 400L214 396L202 390L191 385L179 380L168 374L157 367L147 359L139 349L131 338L125 327L119 316L113 304L110 292L109 287M112 225L115 213L119 201L123 189L128 177L135 165L143 155L153 147L164 140L175 133L186 127L197 121L209 117L221 114L226 113', stroke: color.ink, width: 48 },
  { d: 'M133 100L109 69M256 58L256 18M379 100L403 69', stroke: color.ink, width: 30 },
];
export const Logo = ({ size }: { size: number }) => (
  <Svg width={size * 0.82} height={size} viewBox="82 2 348 424">
    <Path d={DISK} fill={color.tint} />
    {LINES.map((p) => <Path key={p.width} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />)}
  </Svg>
);

/** Logo ve hemen yanında uygulamanın adı, tek satır */
export const Brand = ({ size }: { size: number }) => (
  <View accessible accessibilityRole="header" accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.38) }}>
    <Logo size={Math.round(size * 1.66)} />
    <Txt kind="display" numberOfLines={1} maxFontSizeMultiplier={1} style={{ flexShrink: 1, fontSize: size, lineHeight: Math.round(size * 1.32) }}>{APP_NAME}</Txt>
  </View>
);
