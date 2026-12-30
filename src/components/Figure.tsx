import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { dateOf, Day, formatWeek, mondayOf, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf } from '@/lib/chains';
import { arrowOf, layoutFor, linksOf, monthLabels } from '@/lib/layout';
import { color, font } from '@/theme';
import { Tip } from './Aim';
import { RingShape } from './Ring';

type Props = { chain: Chain; weeks: Day[]; today: Day; scale: number; wide?: boolean; selected?: Day | null; onSelect?: (w: Day) => void; crop?: boolean; /** Arkadaşla birlikte kapanan haftalar: halkaya takılı küçük bir halka */ shared?: Day[]; /** Zincirin ucu: ucundakinin haftası üç ışınla durur */ tip?: Day | null };
export const FIGURE = { width: 390, height: 648 };
export const WIDE = { width: 844, height: 390 };
/** Süreli zincirin çemberi için daha alçak kadraj */
export const CROP = { top: 122, height: 404 };

/** Zincirin tamamı: kum saati, sonsuzluk ya da çember */
export function Figure({ chain, weeks, today, scale, wide = false, selected, onSelect, crop, shared, tip }: Props) {
  const box = wide ? WIDE : FIGURE;
  const cx = wide ? 422 : 195;
  const cy = wide ? 200 : 324;
  const l = layoutFor(weeks.length, wide);
  const fixed = useMemo(() => ({ links: linksOf(l, cx, cy), arrow: arrowOf(l, cx, cy), months: monthLabels(l, weeks, cx, cy, wide) }), [l, weeks, cx, cy, wide]);
  const current = mondayOf(today);
  const k = Math.min(1.7, l.radius / 12.5);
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
              n={countIn(chain, w)}
              goal={goalOf(chain, w)} days={daysIn(chain, w)}
              num={dateOf(w)}
              dir={(Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90}
              seed={i + 11}
              dim={w > current}
              hot={w === current && !!chain.days[toISO(today)]}
              halo={weeks.length > 1 && w === (selected ?? (wide ? current : null))}
              templateWidth={1.5 * k}
            />
          );
        })}
        {shared?.map((w) => {
          const s = l.spots[weeks.indexOf(w)];
          if (!s) return null;
          const q = Math.min(16, Math.max(5, l.radius * 0.46));
          const x = cx + s.x + s.nx * (l.radius + q * 0.62);
          const y = cy + s.y + s.ny * (l.radius + q * 0.62);
          return (
            <G key={`b${w}`}>
              <Circle cx={x} cy={y} r={q} fill={color.white} stroke={color.white} strokeWidth={q * 0.95} />
              <Circle cx={x} cy={y} r={q} fill="none" stroke={color.sun} strokeWidth={q * 0.42} />
            </G>
          );
        })}
        {tip != null && weeks.includes(tip) && (() => {
          const s = l.spots[weeks.indexOf(tip)];
          const big = l.kind === 'eight' ? 1.55 : 1.28;
          return <Tip cx={cx + s.x} cy={cy + s.y} r={l.radius * big} dir={(Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90} width={2.6 * k} />;
        })()}
        {fixed.months.map((m) => (
          <SvgText key={m.label} x={m.x} y={m.y} textAnchor="middle" fontFamily={font.heavy} fontSize={12} fill={color.ink}>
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
              accessibilityLabel={`${formatWeek(w)}, ${countIn(chain, w)} gün${shared?.includes(w) ? ', birlikte kapandı' : ''}${w === tip ? ', zincirin ucu' : ''}`}
              style={{ position: 'absolute', left: (cx + s.x - hit) * scale, top: (cy + s.y - hit - top) * scale, width: hit * 2 * scale, height: hit * 2 * scale, borderRadius: hit }}
            />
          );
        })}
    </View>
  );
}
