import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { color } from '@/theme';

/** Ufuk sabit kalır. Gün tamamlandıkça güneş tepelerin arkasından yükselir. */
export function Daybreak({ progress, width }: { progress: number; width: number }) {
  const y = 75 - 34 * progress;
  return (
    <View pointerEvents="none" aria-hidden style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 116, overflow: 'hidden', borderRadius: 20 }}>
      <Svg width="100%" height="100%" viewBox="0 0 360 116" preserveAspectRatio="none">
        <G transform={`translate(279 ${y}) scale(${360 / width} 1)`}>
          <Circle r={55} fill={color.sand} opacity={0.65} />
          <Circle r={38} fill={color.tint} opacity={0.48} />
          {Array.from({ length: 20 }, (_, i) => (
            <Path key={i} d={i % 2 ? 'M0 -33v-4' : 'M0 -33v-10'} transform={`rotate(${i * 18})`} stroke={color.sun} strokeLinecap="round" strokeWidth={1.6} />
          ))}
          <Circle r={28} fill={color.sun} />
          <Path d="M-23 -10Q-14 -28 6 -24" stroke={color.tint} strokeWidth={2.5} strokeLinecap="round" fill="none" />
        </G>
        <Path d="M201 39q4 -2 8 2q2 -6 7 -6M222 27q4 -2 7 2q1 -5 6 -6" stroke={color.mute} fill="none" strokeWidth={1.6} strokeLinecap="round" />
        <Path d="M76 116Q191 60 244 71T360 50V116Z" fill={color.tint} />
        <Path d="M0 111Q96 83 167 89T286 78T360 69V116H0Z" fill={color.es} />
        <Path d="M160 116Q234 106 274 92T360 76V116Z" fill={color.esKoyu} opacity={0.74} />
        <Path d="M0 100Q69 94 133 103T272 116H0Z" fill={color.esKoyu} opacity={0.5} />
        <G fill={color.gecerTara} stroke={color.gecerTara} strokeWidth={2} strokeLinecap="round">
          {[[306, 87, 25], [320, 84, 40], [335, 81, 29], [144, 105, 15], [134, 104, 21]].map(([x, base, h]) => (
            <Path key={x} d={`M${x} ${base}v-6c-10 0 -1 -${h} 0 -${h}s10 ${h} 0 ${h}`} />
          ))}
        </G>
        <Path d="M185 116Q255 92 294 100T360 93V116Z" fill={color.gecerTara} />
        <Path d="M236 110l6 -2m10 1l4 -1m13 -4l4 -1m53 6l7 -1M28 107l4 -1m12 2l5 -1" fill="none" stroke={color.es} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
