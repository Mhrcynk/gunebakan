import { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { dateOf, Day, formatWeek, mondayOf, monthOf } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf, nextIn, livedIn } from '@/lib/chains';
import { arrowOf, layoutFor, linksOf, monthLabels, PICKED, PICKED_HALO, screenMonths } from '@/lib/layout';
import { type Mark, markIn } from '@/lib/marks';
import { color, font } from '@/theme';
import { Tip } from './Aim';
import { RingShape } from './Ring';
import { cogul, iki } from '../../ortak/dil';

type Props = { chain: Chain; weeks: Day[]; today: Day; scale: number; wide?: boolean; selected?: Day | null; onSelect?: (w: Day) => void; crop?: boolean; /** Arkadaşla birlikte kapanan haftalar: halkaya takılı küçük bir halka */ shared?: Day[]; /** Zincirin ucu: ucundakinin haftası üç ışınla durur */ tip?: Day | null; /** Yan uygulamada biten kitap ve dersler: halkaya takılı küçük bir kitap ya da konuşma balonu */ marks?: Mark[] };
export const FIGURE = { width: 390, height: 648 };
export const WIDE = { width: 844, height: 390 };
/** Süreli zincirin çemberi için daha alçak kadraj */
export const CROP = { top: 122, height: 404 };

type ArtProps = Omit<Props, 'scale' | 'onSelect' | 'crop'> & { /** Kâğıtta: bu hafta öne çıkmaz, çok küçükse tarih yazmaz, ay adları okunacak boyda kalır */ paper?: { nums: boolean; month: number } };
const centre = (wide: boolean) => (wide ? { cx: 422, cy: 200 } : { cx: 195, cy: 324 });

/** Yaşanmamış hafta: tarihi içinde, ince bir daire */
export const Later = memo(function Later({ cx, cy, r, date }: { cx: number; cy: number; r: number; date: number }) {
  const size = r < 20 ? r * 0.95 : r * 0.8;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={color.white} stroke={color.faint} strokeWidth={r < 20 ? 1 : 1.4} />
      <SvgText x={cx} y={cy + size * 0.353} textAnchor="middle" fontFamily={font.regular} fontSize={size} fill={color.mute}>{date}</SvgText>
    </G>
  );
});

/** Halkaya takılan iz. r: yarı boyu */
export const MarkShape = memo(function MarkShape({ cx, cy, r, kind }: { cx: number; cy: number; r: number; kind: Mark['kind'] }) {
  const line = { stroke: color.ink, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
  return (
    <G transform={`translate(${cx} ${cy}) scale(${r / 7})`}>
      {kind === 'kitap' ? (
        <Path d="M-4.6 -6.6H4a1.9 1.9 0 0 1 1.9 1.9V6.4H-4.2A1.8 1.8 0 0 1 -5.9 4.6V-5.4A1.2 1.2 0 0 1 -4.6 -6.6ZM-5.9 4.6Q-5.9 2.9 -4.2 2.9H5.9" fill={color.kitapBoya} {...line} />
      ) : (
        <Path d="M-6.4 -6H6.4V3H0L-3.8 6.6V3H-6.4Z" fill={color.ingilizceBoya} {...line} />
      )}
    </G>
  );
});

/** Çizimin kendisi. Ekranda Figure, yıl sayfasında YearPaper kullanır */
export function FigureArt({ chain, weeks, today, wide = false, selected, shared, tip, marks, paper }: ArtProps) {
  const { cx, cy } = centre(wide);
  const l = layoutFor(weeks.length, wide);
  const month = paper?.month ?? 12;
  const current = mondayOf(today);
  const at = weeks.indexOf(current);
  // Ekrandaki sekiz sadedir: yaşanmamış hafta ince bir daire, büyüyüp boyanan tek halka seçili olandır (kullanıcı seçti, 31 Aralık 2026). Kâğıtta parçalar durur, orada kalemle doldurulur
  const calm = l.kind === 'eight' && !paper;
  // Seçilmediyse yatık şekilde bu hafta. Yıl daha başlamadıysa ilk halka
  const first = at < 0 && weeks[0] > current ? 0 : at;
  const sel = selected != null && weeks.includes(selected) ? weeks.indexOf(selected) : wide || selected != null ? first : -1;
  const busy = [weeks[0], weeks[l.upper + 1]].some((w) => shared?.includes(w) || marks?.some((m) => m.week === w));
  const fixed = useMemo(
    () => ({
      links: linksOf(l, cx, cy, calm ? (i) => i <= at : undefined, calm ? 3.7 : 3),
      later: calm ? linksOf(l, cx, cy, (i) => i > at, 3.7) : '',
      arrow: calm ? '' : arrowOf(l, cx, cy),
      months: calm ? screenMonths(l, weeks, cx, cy, wide, sel, busy) : monthLabels(l, weeks, cx, cy, wide, month),
    }),
    [l, weeks, cx, cy, wide, month, calm, at, sel, busy],
  );
  const k = Math.min(1.7, l.radius / 12.5);
  const clean = l.kind !== 'one';
  const lived = (w: Day) => w <= current && livedIn(chain, w);
  const R = calm ? l.radius * 1.09 : l.radius * (l.kind === 'eight' ? 0.96 : 1);
  const big = l.radius + PICKED;
  // Seçili halka komşularının üstüne biner, en son çizilir
  const order = weeks.map((_, i) => i);
  if (calm && sel >= 0) order.push(...order.splice(sel, 1));
  return (
    <G>
      {fixed.later !== '' && <Path d={fixed.later} stroke={color.faint} strokeWidth={1.6} strokeLinecap="round" />}
      {fixed.links !== '' && <Path d={fixed.links} stroke={calm ? color.template : clean ? color.faint : color.template} strokeWidth={l.kind === 'eight' ? 1.8 : 2.4} strokeLinecap="round" />}
      {fixed.arrow !== '' && <Path d={fixed.arrow} fill={color.ink} />}
      {order.map((i) => {
        const w = weeks[i];
        const s = l.spots[i];
        const x = Math.round((cx + s.x) * 10) / 10;
        const y = Math.round((cy + s.y) * 10) / 10;
        const on = calm && i === sel;
        if (!paper && l.kind !== 'one' && i !== sel && !lived(w)) return <Later key={w} cx={x} cy={y} r={R - 1.6 * k} date={dateOf(w)} />;
        return (
          <G key={w}>
            {!paper && !on && w === current && weeks.length > 1 && <Circle cx={x} cy={y} r={R * 1.17} fill={color.sand} stroke={color.sun} strokeWidth={1.5} />}
            {on && <Circle cx={x} cy={y} r={big + PICKED_HALO} fill={color.white} />}
            {on && <Circle cx={x} cy={y} r={big + PICKED_HALO - 2} fill={color.tint} />}
            <RingShape
              cx={x}
              cy={y}
              r={on ? big : R * (calm && w === current ? 1.1 : 1)}
              n={countIn(chain, w)}
              goal={goalOf(chain, w)} days={daysIn(chain, w)}
              num={paper && !paper.nums ? undefined : dateOf(w)}
              dir={(Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90}
              seed={i + 11}
              bare={!paper && l.kind !== 'one'}
              dim={!on && !lived(w)}
              next={!paper && nextIn(chain, w, today)}
              halo={!paper && !calm && weeks.length > 1 && i === sel}
              templateWidth={(on ? 1.8 : 1.5) * k}
            />
          </G>
        );
      })}
      {shared?.map((w) => {
        const s = l.spots[weeks.indexOf(w)];
        if (!s) return null;
        const q = Math.min(16, Math.max(5, l.radius * 0.46));
        const r = calm && weeks.indexOf(w) === sel ? big : R;
        const x = cx + s.x + s.nx * (r + q * 0.62);
        const y = cy + s.y + s.ny * (r + q * 0.62);
        return (
          <G key={`b${w}`}>
            <Circle cx={x} cy={y} r={q} fill={color.white} stroke={color.white} strokeWidth={q * 0.95} />
            <Circle cx={x} cy={y} r={q} fill="none" stroke={color.sun} strokeWidth={q * 0.42} />
          </G>
        );
      })}
      {marks?.map((m) => {
        const i = weeks.indexOf(m.week);
        const s = l.spots[i];
        if (!s) return null;
        const eight = l.kind === 'eight';
        const crowd = !!shared?.includes(m.week) || m.week === tip;
        // Sekizde halkanın dışında durur: arkadaşın küçük halkası ya da ucun ışınları varsa onların da dışında, ortadaki halkada komşularından uzakta.
        // Çemberde halkalar kenara dayanır, iz halkanın üstüne biner; yeri doluysa yana kayar
        const q = eight ? Math.max(7, l.radius * 0.62) : 12;
        const out = eight ? (calm && i === sel ? big + PICKED_HALO : R) + (crowd ? l.radius * 0.9 : 0) + (i ? 0 : l.radius * 0.8) + q + 2 : l.radius + 2;
        const turn = Math.atan2(s.ny, s.nx) + (!eight && crowd ? 0.8 : 0);
        const box = wide ? WIDE : FIGURE;
        const keep = (v: number, max: number) => Math.min(max - q - 1, Math.max(q + 1, v));
        const y = keep(cy + s.y + Math.sin(turn) * out, box.height);
        // En üstteki halka seçiliyken üstünde yer kalmaz: iz halkanın omzuna kayar, sayıya binmez
        const side = Math.sqrt(Math.max(0, out * out - (y - cy - s.y) ** 2)) * (Math.cos(turn) < 0 ? -1 : 1);
        return <MarkShape key={`iz${m.week}`} cx={keep(cx + s.x + side, box.width)} cy={y} r={q} kind={m.kind} />;
      })}
      {tip != null && weeks.includes(tip) && (() => {
        const s = l.spots[weeks.indexOf(tip)];
        const out = calm && weeks.indexOf(tip) === sel ? big + PICKED_HALO + 2 : l.radius * (l.kind === 'eight' ? 1.55 : 1.28);
        return <Tip cx={cx + s.x} cy={cy + s.y} r={out} dir={(Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90} width={2.6 * k} />;
      })()}
      {fixed.months.map((m) => {
        // Gelecek ayın adı ince, içinde olunan ayınki renkli
        const ahead = calm && weeks[m.i] > current;
        const now = calm && at >= 0 && monthOf(weeks[m.i]) === monthOf(current);
        return (
          <SvgText key={m.label} x={m.x} y={m.y + (month - 12) * 0.36} textAnchor="middle" fontFamily={ahead ? font.regular : font.heavy} fontSize={calm ? 12.5 : month} fill={now ? color.own : color.ink}>
            {m.label}
          </SvgText>
        );
      })}
    </G>
  );
}

/** Zincirin tamamı: kum saati, sonsuzluk ya da çember */
export function Figure({ scale, onSelect, crop, ...art }: Props) {
  const { chain, weeks, wide = false, selected, shared, tip, marks = [] } = art;
  const box = wide ? WIDE : FIGURE;
  const { cx, cy } = centre(wide);
  const l = layoutFor(weeks.length, wide);
  const top = crop ? CROP.top : 0;
  const height = crop ? CROP.height : box.height;
  const hit = Math.max(17, l.radius);
  return (
    <View style={{ width: box.width * scale, height: height * scale }}>
      <Svg width={box.width * scale} height={height * scale} viewBox={`0 ${top} ${box.width} ${height}`}>
        <FigureArt {...art} />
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
              accessibilityLabel={iki(`${formatWeek(w)}, ${countIn(chain, w)} gün${shared?.includes(w) ? ', birlikte kapandı' : ''}${w === tip ? ', zincirin ucu' : ''}${markIn(marks, w) && `, ${markIn(marks, w)}`}`, `${formatWeek(w)}, ${cogul(countIn(chain, w), 'day')}${shared?.includes(w) ? ', closed together' : ''}${w === tip ? ', the end of the chain' : ''}${markIn(marks, w) && `, ${markIn(marks, w)}`}`)}
              style={{ position: 'absolute', left: (cx + s.x - hit) * scale, top: (cy + s.y - hit - top) * scale, width: hit * 2 * scale, height: hit * 2 * scale, borderRadius: hit }}
            />
          );
        })}
    </View>
  );
}
