import { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { dateOf, Day, formatWeek, mondayOf } from '@/lib/calendar';
import { Chain, countIn, firstWeek, goalOf } from '@/lib/chains';
import { COLUMNS, monthRows, rowOf } from '@/lib/months';
import { color } from '@/theme';
import { RingShape } from './Ring';
import { Txt } from './ui';

type Props = { chain: Chain; weeks: Day[]; today: Day; width: number; height: number; selected: Day; onSelect: (w: Day) => void };
const LABEL = 34;

/** Zincirin yakından hâli: her ay bir satır. Halkaları bağlayan çizgi satır sonunda ekrandan çıkar, alttaki satırda soldan girer. */
export function Months({ chain, weeks, today, width, height, selected, onSelect }: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  const rows = useMemo(() => monthRows(weeks), [weeks]);
  const current = mondayOf(today);
  const begun = firstWeek(chain);
  // Zincirin yaşadığı haftalar koyu, öncesi ve sonrası soluk
  const lived = (w: Day) => w <= current && w >= begun;
  const cell = (width - 32) / COLUMNS;
  const r = Math.min(27, cell * 0.36);
  const lane = r * 2 + 40;
  const tall = LABEL + lane + 6;
  const x = (i: number) => 16 + cell * (i + 0.5);
  const cy = lane / 2 + 2;
  // Seçili ayın üstünde bir önceki ay da tam görünür
  const start = Math.max(0, rowOf(rows, selected) - (height > tall * 1.9 ? 1 : 0)) * tall;

  useEffect(() => {
    const timer = setTimeout(() => scroll.current?.scrollTo({ y: start, animated: false }), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weeks]);

  return (
    <ScrollView ref={scroll} style={{ width, height }} contentOffset={{ x: 0, y: start }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
      {rows.map((row, j) => {
        const first = j === 0;
        const last = j === rows.length - 1;
        // Çizginin yapılmış kısmı koyu, gelecek kısmı soluk
        const links: { d: string; past: boolean }[] = row.weeks.map((w, i) => ({
          d: i || !first ? `M${i ? x(i - 1) + r + 5 : 0} ${cy}H${x(i) - r - 5}` : '',
          past: lived(w) && (i > 0 || w > begun),
        }));
        if (!last) links.push({ d: `M${x(row.weeks.length - 1) + r + 5} ${cy}H${width}`, past: lived(rows[j + 1].weeks[0]) && rows[j + 1].weeks[0] > begun });
        return (
          <View key={row.key} style={{ height: tall }}>
            <Txt kind="title" accessibilityRole="header" style={{ height: LABEL, lineHeight: LABEL, fontSize: 27, paddingLeft: x(0) - r, color: row.weeks.some(lived) ? color.ink : color.mute }}>{row.label}</Txt>
            <Svg width={width} height={lane}>
              {links.map((l, i) => !!l.d && <Path key={i} d={l.d} stroke={l.past ? color.ink : color.faint} strokeWidth={l.past ? 2.8 : 2} strokeLinecap="round" />)}
              {row.weeks.map((w, i) => (
                <RingShape key={w} clean cx={x(i)} cy={cy} r={r} n={countIn(chain, w)} goal={goalOf(chain, w)} num={dateOf(w)} seed={weeks.indexOf(w) + 11} dim={!lived(w)} halo={w === selected} />
              ))}
            </Svg>
            {row.weeks.map((w, i) => (
              <Pressable
                key={w}
                onPress={() => onSelect(w)}
                accessibilityRole="button"
                accessibilityState={{ selected: w === selected }}
                accessibilityLabel={`${formatWeek(w)}, ${countIn(chain, w)} gün`}
                style={{ position: 'absolute', left: x(i) - cell / 2, width: cell, top: LABEL, height: lane }}
              />
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}
