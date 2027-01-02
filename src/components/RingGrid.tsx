import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { penWidth, ringArt } from '@/lib/arcs';
import { dateOf, type Day, formatWeek, mondayOf, monthOf, months } from '@/lib/calendar';
import { type Chain, countIn, goalOf, livedIn, nextIn } from '@/lib/chains';
import { type Mark, markIn } from '@/lib/marks';
import { color, font } from '@/theme';
import { MarkShape } from './Figure';
import { Light } from './Light';
import { RingShape } from './Ring';
import { Txt } from './ui';
import { cogul, iki } from '../../ortak/dil';

/** Halkaların ölçüsü ekranın enine göre: telefonda dört, geniş ekranda daha çok sütun */
export const gridOf = (width: number, count: number) => {
  const cols = Math.min(Math.max(count, 1), width >= 560 ? 8 : 4);
  const cell = Math.min(96, width / cols);
  return { cols, cell, size: Math.round(cell * 0.835), tall: Math.round(cell * 0.985) };
};
type Props = { chain: Chain; weeks: Day[]; today: Day; /** Kenar çizgileri arasındaki en */ width: number; /** Kenar boşluğu: bağ ekranın ucuna kadar sürer */ edge: number; selected: Day; onSelect: (w: Day) => void; shared?: Day[]; tip?: Day | null; marks: Mark[]; /** Zincirin solunda ve sağında devamı var */ before?: boolean; after?: boolean };
/** Zincirin kendisi: her hafta bir halka, ortasında pazartesinin tarihi, satır satır birbirine bağlı. Dokununca o hafta altta açılır */
export function RingGrid({ chain, weeks, today, width, edge, selected, onSelect, shared, tip, marks, before, after }: Props) {
  const { cols, cell, size, tall } = gridOf(width, weeks.length);
  const current = mondayOf(today);
  const rows = Math.ceil(weeks.length / cols);
  const r = size / 2 / 1.1;
  const pen = penWidth(r);
  const left = edge + (width - cell * cols) / 2;
  const at = (i: number): [number, number] => [left + (i % cols) * cell + cell / 2, Math.floor(i / cols) * tall + tall / 2];
  const wide = width + edge * 2;
  const height = rows * tall;
  // Bağlar: halkadan halkaya, satırın ucunda ekranın kenarına
  const reach = r + pen / 2 + 3;
  const links = (only: (i: number) => boolean) => weeks.map((_, i) => {
    if (!only(i)) return '';
    const [x, y] = at(i);
    const first = i % cols === 0;
    const last = i % cols === cols - 1 || i === weeks.length - 1;
    const from = first && (i > 0 || before) ? `M${(x - reach).toFixed(1)} ${y}H0` : '';
    const next = i < weeks.length - 1 || after;
    return from + (last ? (next ? `M${(x + reach).toFixed(1)} ${y}H${wide}` : '') : `M${(x + reach).toFixed(1)} ${y}H${(x + cell - reach).toFixed(1)}`);
  }).join('');
  const line = { fill: 'none', strokeWidth: Math.max(3, pen * 0.6), strokeLinecap: 'round' as const };
  const lit = weeks.map((w, i) => (goalOf(chain, w) && countIn(chain, w) && (w === current || countIn(chain, w) >= goalOf(chain, w)) ? ringArt(...at(i), r, countIn(chain, w), goalOf(chain, w), false, true, 0, pen).lit : '')).join('');
  return (
    <View style={{ width: wide, height, marginLeft: -edge }}>
      {lit !== '' && <Light width={wide} height={height} blur={8} strength={0.5}><Path d={lit} stroke={color.dolgu} fill="none" strokeWidth={pen} strokeLinecap="round" /></Light>}
      <Svg aria-hidden width={wide} height={height} style={{ position: 'absolute' }}>
        <Path d={links((i) => weeks[i] < current && livedIn(chain, weeks[i]))} stroke={color.kor} {...line} />
        <Path d={links((i) => !(weeks[i] < current && livedIn(chain, weeks[i])))} stroke={color.template} {...line} />
        {weeks.map((w, i) => {
          const [x, y] = at(i);
          const [n, goal] = [countIn(chain, w), goalOf(chain, w)];
          return (
            <G key={w}>
              {w === selected && <Circle cx={x} cy={y} r={r - pen} fill={color.kutu} />}
              <RingShape bare cx={x} cy={y} r={r} n={n} goal={goal} next={nextIn(chain, w, today)} pen={pen} past={w < current && n < goal} />
            </G>
          );
        })}
      </Svg>
      {weeks.map((w, i) => {
        const [x, y] = at(i);
        const on = w === selected;
        const soon = w > current || !livedIn(chain, w);
        const tint = on ? color.ink : soon ? color.mute : color.soft;
        return (
          <Pressable
            key={w}
            onPress={() => onSelect(w)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={iki(`${formatWeek(w)}, ${countIn(chain, w)} gün${shared?.includes(w) ? ', birlikte kapandı' : ''}${w === tip ? ', zincirin ucu' : ''}${markIn(marks, w) && `, ${markIn(marks, w)}`}`, `${formatWeek(w)}, ${cogul(countIn(chain, w), 'day')}${shared?.includes(w) ? ', closed together' : ''}${w === tip ? ', the end of the chain' : ''}${markIn(marks, w) && `, ${markIn(marks, w)}`}`)}
            style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt allowFontScaling={false} maxFontSizeMultiplier={1} style={{ fontFamily: on ? font.bold : font.heavy, fontSize: size * 0.255, lineHeight: size * 0.27, color: tint }}>{dateOf(w)}</Txt>
            <Txt allowFontScaling={false} maxFontSizeMultiplier={1} style={{ fontFamily: on ? font.heavy : font.regular, fontSize: size * 0.178, lineHeight: size * 0.21, color: tint }}>{months()[monthOf(w)].slice(0, 3)}</Txt>
          </Pressable>
        );
      })}
      <Svg aria-hidden pointerEvents="none" width={wide} height={height} style={{ position: 'absolute' }}>
        {weeks.map((w, i) => {
          const [x, y] = at(i);
          const q = r * 0.72;
          const mark = marks.find((m) => m.week === w);
          return (
            <G key={w}>
              {shared?.includes(w) && <Circle cx={x + q} cy={y - q} r={6.5} fill={color.ingilizceBoya} stroke={color.white} strokeWidth={3} />}
              {mark && <MarkShape cx={x - q} cy={y - q} r={8.5} kind={mark.kind} />}
              {w === tip && <G><Circle cx={x + q} cy={y + q} r={11} fill={color.bas} stroke={color.white} strokeWidth={3} /><Path transform={`translate(${x + q - 7} ${y + q - 7.5}) scale(0.6)`} d="M7 21V4M7 5C11 3 14 7 19 5V14C14 16 11 12 7 14" fill={color.onBas} stroke={color.onBas} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></G>}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
