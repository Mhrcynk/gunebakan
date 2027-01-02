import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { MarkShape } from './Figure';
import { Press } from './motion';
import { RingShape } from './Ring';
import { fit, Txt } from './ui';
import { type AimState, aimLine } from '@/lib/aim';
import { dateOf, type Day, formatWeek } from '@/lib/calendar';
import { type Chain, countIn, goalOf, nextIn, livedIn } from '@/lib/chains';
import { BEHIND, type Stop, STRETCH, wayBetween } from '@/lib/lastStretch';
import { textScale } from '@/lib/look';
import { type Mark, markIn } from '@/lib/marks';
import { color, font } from '@/theme';
import { cogul, iki } from '../../ortak/dil';

const RAYS = 24;
/** Ucun ışınları: halkadan uzaklığı ve boyu */
const GAP = 9;
const RAY = 12;

type Props = { chain: Chain; stops: Stop[]; tip: AimState; scale: number; today: Day; selected: Day; /** Seçilebilen haftalar: yılın halkaları */ weeks: Day[]; onSelect: (w: Day) => void; onTip: () => void; note: string; shared?: Day[]; marks: Mark[] };
/** Zincirin ucuna az kalınca: yalnızca son halkalar, uca doğru büyüyerek. Sonda yapacağı şey durur, son haftada o yer bu haftanın halkasıdır */
export function LastStretch({ chain, stops, tip, scale: k, today, selected, weeks, onSelect, onTip, note, shared, marks }: Props) {
  const end = stops[stops.length - 1];
  const current = stops[BEHIND].week;
  const last = end.week === current;
  // Zincir başlamadan önceki haftalar yolda yoktur
  const way = stops.filter((s) => s.week >= current || livedIn(chain, s.week));
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const t = (i * 2 * Math.PI) / RAYS;
    const at = (r: number) => `${(end.x + r * Math.sin(t)).toFixed(1)} ${(end.y - r * Math.cos(t)).toFixed(1)}`;
    return `M${at(end.r + GAP)}L${at(end.r + GAP + RAY)}`;
  }).join('');
  const box = last ? { x: 195, y: 88, w: 330, h: 120 } : { x: end.x, y: end.y, w: end.r * 1.68, h: end.r * 1.6 };
  const name = tip.aim.ad;
  const size = last ? 27 : end.r * 0.31;
  const lines = last ? 2 : 3;
  const small = Math.max(11, 13.5 * Math.min(1.1, k));
  const under = aimLine(tip);
  const tiny = last ? small : Math.min(small, (box.w * k) / (under.length * 0.54 * textScale()));
  const rows = chain.name.length > (last ? 16 : 11) ? (chain.name.length > 20 && !last ? 3 : 2) : 1;
  return (
    <View style={{ width: STRETCH.width * k, height: STRETCH.height * k }}>
      <Svg aria-hidden width={STRETCH.width * k} height={STRETCH.height * k} viewBox={`0 0 ${STRETCH.width} ${STRETCH.height}`}>
        <Path d={rays} stroke={last && countIn(chain, current) ? color.own : color.template} strokeWidth={3.4} strokeLinecap="round" />
        <Path d={wayBetween(way, GAP + RAY + 7)} stroke={color.faint} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 8" />
        {way.map((s) => {
          if (s === end && !last) return <Circle key={s.week} cx={s.x} cy={s.y} r={s.r} fill={color.kutu} stroke={color.own} strokeWidth={3} strokeDasharray="7 9" strokeLinecap="round" />;
          const mark = marks.find((m) => m.week === s.week);
          return (
            <G key={s.week}>
              {s.week === selected && !last && <Circle cx={s.x} cy={s.y} r={s.r + 9} fill={color.kutu} />}
              <RingShape cx={s.x} cy={s.y} r={s.r} n={countIn(chain, s.week)} goal={goalOf(chain, s.week)} bare next={nextIn(chain, s.week, today)} past={s.week < current && countIn(chain, s.week) < goalOf(chain, s.week)} />
              <SvgText x={s.x} y={s.y + s.r * 0.27} textAnchor="middle" fontFamily={font.heavy} fontSize={s.r * 0.76} fill={s.week > current ? color.mute : color.ink}>{dateOf(s.week)}</SvgText>
              {shared?.includes(s.week) && <Circle cx={s.x + s.r * 0.86} cy={s.y - s.r * 0.86} r={6.5} fill={color.ingilizceBoya} stroke={color.white} strokeWidth={3} />}
              {mark && <MarkShape cx={s.x - s.r * 0.86} cy={s.y - s.r * 0.86} r={8} kind={mark.kind} />}
            </G>
          );
        })}
      </Svg>
      {way.filter((s) => (s !== end || last) && weeks.includes(s.week)).map((s) => {
        const hit = Math.max(s.r + 6, 22 / k);
        return (
          <Pressable
            key={s.week}
            onPress={() => onSelect(s.week)}
            accessibilityRole="button"
            accessibilityState={{ selected: s.week === selected }}
            accessibilityLabel={iki(`${formatWeek(s.week)}, ${countIn(chain, s.week)} gün${shared?.includes(s.week) ? ', birlikte kapandı' : ''}${markIn(marks, s.week) && `, ${markIn(marks, s.week)}`}`, `${formatWeek(s.week)}, ${cogul(countIn(chain, s.week), 'day')}${shared?.includes(s.week) ? ', closed together' : ''}${markIn(marks, s.week) && `, ${markIn(marks, s.week)}`}`)}
            style={{ position: 'absolute', left: (s.x - hit) * k, top: (s.y - hit) * k, width: hit * 2 * k, height: hit * 2 * k, borderRadius: hit * k }}
          />
        );
      })}
      <Press to={0.97} accessibilityRole="button" accessibilityLabel={iki(`Zincirin ucunda: ${name}, ${aimLine(tip)}`, `At the end of the chain: ${name}, ${aimLine(tip)}`)} onPress={onTip} style={{ position: 'absolute', left: (box.x - box.w / 2) * k, width: box.w * k, top: (box.y - box.h / 2) * k, height: box.h * k, alignItems: 'center', justifyContent: 'center' }}>
        <Txt kind="title" numberOfLines={lines} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(name, box.w * k, size * k, lines)]}>{name}</Txt>
        <Txt kind="note" numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', fontSize: tiny, lineHeight: tiny * 1.35 }}>{under}</Txt>
      </Press>
      {/* Zincirin adı boş kalan yanda: yolun solunda, son haftada sağ altta */}
      <View pointerEvents="none" style={last ? { position: 'absolute', left: 172 * k, right: 14 * k, bottom: 44, alignItems: 'flex-end' } : { position: 'absolute', left: 22 * k, width: 138 * k, top: 236 * k, height: 134 * k, justifyContent: 'center' }}>
        <Txt kind="title" numberOfLines={rows} style={[{ textAlign: last ? 'right' : 'left' }, fit(chain.name, (last ? 204 : 138) * k, 22 * Math.min(1, k), rows)]}>{chain.name}</Txt>
        <Txt kind="note" numberOfLines={2} style={{ textAlign: last ? 'right' : 'left', fontSize: small, lineHeight: small * 1.4 }}>{note}</Txt>
      </View>
    </View>
  );
}
