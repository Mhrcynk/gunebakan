import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';

import { dateOf, Day, formatWeek, mondayOf } from '@/lib/calendar';
import { Chain, countIn, goalOf } from '@/lib/chains';
import { arrowOf, layoutFor, linksOf, monthLabels } from '@/lib/layout';
import { color, font } from '@/theme';
import { RingShape } from './Ring';

type Props = { chain: Chain; weeks: Day[]; today: Day; scale: number; wide?: boolean; selected?: Day | null; onSelect?: (w: Day) => void; crop?: boolean };
export const FIGURE = { width: 390, height: 648 };
export const WIDE = { width: 844, height: 390 };
/** Süreli zincirin çemberi için daha alçak kadraj */
export const CROP = { top: 122, height: 404 };

/** Zincirin tamamı: kum saati, sonsuzluk ya da çember */
export function Figure({ chain, weeks, today, scale, wide = false, selected, onSelect, crop }: Props) {
  const box = wide ? WIDE : FIGURE;
  const cx = wide ? 422 : 195;
  const cy = wide ? 200 : 324;
  const l = layoutFor(weeks.length, wide);
  const fixed = useMemo(() => ({ links: linksOf(l, cx, cy), arrow: arrowOf(l, cx, cy), months: monthLabels(l, weeks, cx, cy, wide) }), [l, weeks, cx, cy, wide]);
  const current = mondayOf(today);
  const k = Math.min(1.7, l.radius / 12.5);
  // Halkalar üst üste binmesin diye boş olanlar ince çember, dar yerde boş noktalar yazılmaz
  const clean = l.kind !== 'one';
  const top = crop ? CROP.top : 0;
  const height = crop ? CROP.height : box.height;
  const hit = Math.max(17, l.radius);
  return (
    <View style={{ width: box.width * scale, height: height * scale }}>
      <Svg width={box.width * scale} height={height * scale} viewBox={`0 ${top} ${box.width} ${height}`}>
        {fixed.links !== '' && <Path d={fixed.links} stroke={clean ? color.faint : color.template} strokeWidth={l.kind === 'eight' ? 1.8 : 2.4} strokeLinecap="round" />}
        {fixed.arrow !== '' && <Path d={fixed.arrow} fill={color.ink} />}
        {weeks.map((w, i) => {
          const s = l.spots[i];
          return (
            <RingShape
              key={w}
              cx={Math.round((cx + s.x) * 10) / 10}
              cy={Math.round((cy + s.y) * 10) / 10}
              r={l.kind === 'eight' ? l.radius * (w === (selected ?? current) ? 1.2 : 0.96) : l.radius}
              dots={l.radius < 20 ? 'done' : 'all'}
              n={countIn(chain, w)}
              goal={goalOf(chain, w)}
              num={dateOf(w)}
              // İlk halkanın dışında ok var, noktaları alta gelir
              dir={l.kind === 'eight' && i === 0 ? 180 : (Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90}
              seed={i + 11}
              dim={w > current}
              halo={weeks.length > 1 && w === (selected ?? (wide ? current : null))}
              templateWidth={1.5 * k}
            />
          );
        })}
        {fixed.months.map((m) => (
          <SvgText key={m.label} x={m.x} y={m.y} textAnchor="middle" fontFamily={font.display} fontSize={16} fill={color.ink}>
            {m.label}
          </SvgText>
        ))}
      </Svg>
      {onSelect &&
        weeks.map((w, i) => {
          const s = l.spots[i];
          return (
            <Pressable
              key={w}
              onPress={() => onSelect(w)}
              accessibilityRole="button"
              accessibilityState={{ selected: w === selected }}
              accessibilityLabel={`${formatWeek(w)}, ${countIn(chain, w)} gün`}
              style={{ position: 'absolute', left: (cx + s.x - hit) * scale, top: (cy + s.y - hit - top) * scale, width: hit * 2 * scale, height: hit * 2 * scale, borderRadius: hit }}
            />
          );
        })}
    </View>
  );
}
