import { Fragment } from 'react';
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { LOGO_CIZGI, LOGO_DAIRE } from '../../ortak/logo';
import { LOGO_ICI } from '../../ortak/renk';
import type { Day } from '@/lib/calendar';
import type { Chain } from '@/lib/chains';
import { cellsOf, PAPER, sumOf, titleOf } from '@/lib/yearPage';
import { color, font } from '@/theme';
import { APP_NAME } from './Brand';
import { FigureArt } from './Figure';
import { Paper } from './Paper';

type Props = { chains: Chain[]; year: number; today: Day; width: number; /** Birden çok kâğıt varsa: "2/3" */ page?: string };
/** Yılın kâğıdı: ekranda, görselde ve yazıcıda aynı çizim. Not ve arkadaş yazmaz */
export function YearPaper({ chains, year, today, width, page }: Props) {
  const title = titleOf(chains, year);
  const cells = cellsOf(chains, year, !!title);
  const mid = PAPER.width / 2;
  const height = (width * PAPER.height) / PAPER.width;
  return (
    <Paper width={width} height={height} label={`${year} sayfası${page ? ` ${page}` : ''}. ${chains.map((c) => `${c.name}: ${sumOf(c, year)}`).join('. ')}`}>
      <Svg width={width} height={height} viewBox={`0 0 ${PAPER.width} ${PAPER.height}`}>
        <Rect x={0} y={0} width={PAPER.width} height={PAPER.height} fill={color.white} />
        <SvgText x={mid} y={82} textAnchor="middle" fontFamily={font.heavy} fontSize={46} fill={color.own}>{year}</SvgText>
        {!!title && <SvgText x={mid} y={108} textAnchor="middle" fontFamily={font.heavy} fontSize={17} fill={color.ink}>{title}</SvgText>}
        {cells.map((c) => (
          <Fragment key={c.chain.id}>
            <G transform={`translate(${c.x - 195 * c.scale} ${c.y - 324 * c.scale}) scale(${c.scale})`}>
              <FigureArt chain={c.chain} weeks={c.weeks} today={today} paper={{ nums: c.nums, month: c.month }} />
            </G>
            {c.name.lines.map((line, i) => (
              <SvgText key={i} x={c.textX} y={c.textY + i * c.name.size * 1.2} textAnchor="middle" fontFamily={font.heavy} fontSize={c.name.size} fill={color.ink}>{line}</SvgText>
            ))}
            <SvgText x={c.textX} y={c.textY + (c.name.lines.length - 1) * c.name.size * 1.2 + c.note * 1.6} textAnchor="middle" fontFamily={font.regular} fontSize={c.note} fill={color.mute}>{sumOf(c.chain, year)}</SvgText>
          </Fragment>
        ))}
        <G transform={`translate(${mid - 51} 791) scale(0.062)`}>
          <Path d={LOGO_DAIRE} fill={LOGO_ICI} />
          {LOGO_CIZGI.map((p) => <Path key={p.kalin} d={p.d} fill="none" stroke={p.renk === '#2A2418' ? color.ink : p.renk} strokeWidth={p.kalin} strokeLinecap="round" strokeLinejoin="round" />)}
        </G>
        <SvgText x={mid - 18} y={812} fontFamily={font.heavy} fontSize={14} fill={color.ink}>{APP_NAME}</SvgText>
        {!!page && <SvgText x={PAPER.width - 34} y={812} textAnchor="end" fontFamily={font.regular} fontSize={10.5} fill={color.mute}>{page}</SvgText>}
      </Svg>
    </Paper>
  );
}
