import Svg, { Circle } from 'react-native-svg';

import { layoutFor } from '@/lib/layout';
import { color } from '@/theme';

/** Seçilen sürenin zincirde nasıl görüneceği */
export function MiniShape({ count }: { count: number }) {
  const l = layoutFor(count);
  const k = l.kind === 'eight' ? 0.27 : l.kind === 'one' ? 0.38 : 0.31;
  return (
    <Svg width={130} height={184} viewBox="0 0 130 184">
      {l.spots.map((s, i) => (
        <Circle key={i} cx={65 + s.x * k} cy={92 + s.y * k} r={l.radius * k} fill={i ? color.white : color.sun} stroke={color.ink} strokeWidth={1.6} />
      ))}
    </Svg>
  );
}
