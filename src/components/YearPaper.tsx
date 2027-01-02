import { Fragment } from 'react';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { LOGO_HALKA, LOGO_ISIK, LOGO_KALIN } from '../../ortak/logo';
import type { Day } from '@/lib/calendar';
import { type Chain, wholeSun } from '@/lib/chains';
import { marksOf } from '@/lib/marks';
import type { SisterNotes } from '@/lib/sisters';
import { cellsOf, PAPER, sumOf } from '@/lib/yearPage';
import { color, font } from '@/theme';
import { APP_NAME } from './Brand';
import { FigureArt } from './Figure';
import { Paper } from './Paper';
import { YearDots } from './YearLights';
import { iki } from '../../ortak/dil';

type Props = { chains: Chain[]; year: number; today: Day; width: number; /** Yılın bütün zincirleri: yıl çemberi hepsinindir, bu kâğıttakilerin değil */ every: Chain[]; /** Halkalara takılan kitap ve dersler */ sisters: SisterNotes; /** Yılın adı */ title: string; /** Birden çok kâğıt varsa: "2/3" */ page?: string };
/** Yılın kâğıdı: ekranda, görselde ve yazıcıda aynı çizim. Not ve arkadaş yazmaz */
export function YearPaper({ chains, every, year, today, width, sisters, title, page }: Props) {
  const cells = cellsOf(chains, year, !!title);
  const mid = PAPER.width / 2;
  // Tek zincirin kâğıdında yıl çemberi, sekizin söylediğini yineler
  const sun = every.length > 1 ? wholeSun(every, year) : null;
  const height = (width * PAPER.height) / PAPER.width;
  return (
    <Paper width={width} height={height} label={iki(`${year} sayfası${page ? ` ${page}` : ''}. ${chains.map((c) => `${c.name}: ${sumOf(c, year)}`).join('. ')}`, `${year} page${page ? ` ${page}` : ''}. ${chains.map((c) => `${c.name}: ${sumOf(c, year)}`).join('. ')}`)}>
      <Svg aria-hidden width={width} height={height} viewBox={`0 0 ${PAPER.width} ${PAPER.height}`}>
        <Rect x={0} y={0} width={PAPER.width} height={PAPER.height} fill={color.white} />
        <SvgText x={sun ? mid - 44 : mid} y={82} textAnchor="middle" fontFamily={font.heavy} fontSize={46} fill={color.own}>{year}</SvgText>
        {sun && <YearDots cx={mid + 62} cy={66} r={31} weeks={sun} />}
        {!!title && <SvgText x={mid} y={108} textAnchor="middle" fontFamily={font.heavy} fontSize={17} fill={color.ink}>{title}</SvgText>}
        {cells.map((c) => (
          <Fragment key={c.chain.id}>
            <G transform={`translate(${c.x - 195 * c.scale} ${c.y - 324 * c.scale}) scale(${c.scale})`}>
              <FigureArt chain={c.chain} weeks={c.weeks} today={today} marks={marksOf(sisters, c.chain)} paper={{ nums: c.nums, month: c.month }} />
            </G>
            {c.name.lines.map((line, i) => (
              <SvgText key={i} x={c.textX} y={c.textY + i * c.name.size * 1.2} textAnchor="middle" fontFamily={font.heavy} fontSize={c.name.size} fill={color.ink}>{line}</SvgText>
            ))}
            <SvgText x={c.textX} y={c.textY + (c.name.lines.length - 1) * c.name.size * 1.2 + c.note * 1.6} textAnchor="middle" fontFamily={font.regular} fontSize={c.note} fill={color.mute}>{sumOf(c.chain, year)}</SvgText>
          </Fragment>
        ))}
        <G transform={`translate(${mid - 51} 791) scale(0.062)`}>
          <Path d={LOGO_HALKA} fill="none" stroke={color.dolgu} strokeWidth={LOGO_KALIN} strokeLinecap="round" />
          <Circle {...LOGO_ISIK} fill={color.acik} />
        </G>
        <SvgText x={mid - 18} y={812} fontFamily={font.heavy} fontSize={14} fill={color.ink}>{APP_NAME}</SvgText>
        {!!page && <SvgText x={PAPER.width - 34} y={812} textAnchor="end" fontFamily={font.regular} fontSize={10.5} fill={color.mute}>{page}</SvgText>}
      </Svg>
    </Paper>
  );
}
