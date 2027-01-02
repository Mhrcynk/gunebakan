import { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { dateOf, Day, formatWeek, mondayOf, monthOf } from '@/lib/calendar';
import { Chain, countIn, goalOf, nextIn, livedIn } from '@/lib/chains';
import { penWidth } from '@/lib/arcs';
import { arrowOf, layoutFor, linksOf, monthLabels, PICKED, PICKED_HALO, screenMonths } from '@/lib/layout';
import { type Mark, markIn } from '@/lib/marks';
import { color, font } from '@/theme';
import { Tip } from './Aim';
import { Light } from './Light';
import { RingShape } from './Ring';
import { cogul, iki } from '../../ortak/dil';

type Props = { chain: Chain; weeks: Day[]; today: Day; scale: number; wide?: boolean; selected?: Day | null; onSelect?: (w: Day) => void; crop?: boolean; /** Arkadaşla birlikte kapanan haftalar: halkaya takılı küçük bir halka */ shared?: Day[]; /** Zincirin ucu: ucundakinin haftası üç ışınla durur */ tip?: Day | null; /** Yan uygulamada biten kitap ve dersler: halkaya takılı küçük bir kitap ya da konuşma balonu */ marks?: Mark[] };
export const FIGURE = { width: 390, height: 648 };
export const WIDE = { width: 844, height: 390 };
/** Süreli zincirin çemberi için daha alçak kadraj */
export const CROP = { top: 122, height: 404 };

type ArtProps = Omit<Props, 'scale' | 'onSelect' | 'crop'> & { /** Yalnızca yananlar: ışık katmanı */ glow?: boolean; /** Kâğıtta: bu hafta öne çıkmaz, çok küçükse tarih yazmaz, ay adları okunacak boyda kalır */ paper?: { nums: boolean; month: number } };
const centre = (wide: boolean) => (wide ? { cx: 422, cy: 200 } : { cx: 195, cy: 324 });

/** Ekranda bir hafta tek ışıktır: kapanan yanar, kapanmayan kor bir halkadır, gelmeyen sönük durur. now: bu hafta, sel: seçili hafta */
export function WeekLight({ cx, cy, r, state, now, sel, glow }: { cx: number; cy: number; r: number; state: 'lit' | 'part' | 'ahead' | 'rest'; now?: boolean; sel?: boolean; glow?: boolean }) {
  const big = now || sel;
  const lit = state === 'lit';
  if (glow) return lit ? <Circle cx={cx} cy={cy} r={r * (big ? 1.15 : 0.92)} fill={color.dolgu} /> : null;
  return (
    <G>
      {big && <Circle cx={cx} cy={cy} r={r * 1.42} fill={color.white} stroke={color.ink} strokeWidth={r * (sel ? 0.3 : 0.2)} strokeOpacity={sel ? 1 : 0.55} />}
      {lit ? <Circle cx={cx} cy={cy} r={r * (big ? 1.05 : 0.92)} fill={color.dolgu} />
        : state === 'rest' ? <Circle cx={cx} cy={cy} r={r * 0.62} fill={color.template} />
          : <Circle cx={cx} cy={cy} r={r * 0.66} fill={color.white} stroke={state === 'part' ? color.kor : color.faint} strokeOpacity={state === 'part' ? 1 : 0.75} strokeWidth={r * (state === 'part' ? 0.26 : 0.19)} />}
    </G>
  );
}
/** Kâğıtta ve süreli zincirin çemberinde halka parçalarıyla durur, pazartesinin tarihi ortasındadır */
const Dated = ({ cx, cy, r, num, dim, ...ring }: { cx: number; cy: number; r: number; n: number; goal: number; next?: boolean; num?: number; dim?: boolean; dir?: number; bare?: boolean; past?: boolean }) => {
  const pen = penWidth(r) * 0.82;
  const size = r * (r < 16 ? 0.9 : 0.72);
  return (
    <G>
      <RingShape cx={cx} cy={cy} r={r} pen={pen} {...ring} />
      {num !== undefined && <SvgText x={cx} y={cy + size * 0.35} textAnchor="middle" fontFamily={font.heavy} fontSize={size} fill={dim ? color.mute : color.ink}>{num}</SvgText>}
    </G>
  );
};

/** Halkaya takılan iz. r: yarı boyu */
export const MarkShape = memo(function MarkShape({ cx, cy, r, kind }: { cx: number; cy: number; r: number; kind: Mark['kind'] }) {
  const line = { stroke: color.white, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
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
export function FigureArt({ chain, weeks, today, wide = false, selected, shared, tip, marks, paper, glow }: ArtProps) {
  const { cx, cy } = centre(wide);
  const l = layoutFor(weeks.length, wide);
  const month = paper?.month ?? 13;
  const current = mondayOf(today);
  const at = weeks.indexOf(current);
  // Ekrandaki sekizde her hafta tek ışıktır (WeekLight). Kâğıtta ve kısa zincirde halkalar parçalarıyla durur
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
  const lived = (w: Day) => w <= current && livedIn(chain, w);
  const R = calm ? l.radius * 0.9 : l.radius * (l.kind === 'eight' ? 0.94 : 0.92);
  const big = R * 1.42;
  const at2 = (i: number): [number, number] => [Math.round((cx + l.spots[i].x) * 10) / 10, Math.round((cy + l.spots[i].y) * 10) / 10];
  if (calm) {
    const order = weeks.map((_, i) => i);
    // Bu hafta ve seçili hafta komşularının üstüne biner, en son çizilir
    for (const i of [at, sel]) if (i >= 0) order.push(...order.splice(order.indexOf(i), 1));
    const dots = order.map((i) => {
      const w = weeks[i];
      const [x, y] = at2(i);
      const goal = goalOf(chain, w);
      const state = !lived(w) ? 'ahead' : goal === 0 ? 'rest' : countIn(chain, w) >= goal ? 'lit' : w === current ? 'part' : 'part';
      return <WeekLight key={w} cx={x} cy={y} r={R} state={state} now={w === current && livedIn(chain, w)} sel={selected != null && i === sel && w !== current} glow={glow} />;
    });
    if (glow) return <G>{dots}</G>;
    return (
      <G>
        {fixed.later !== '' && <Path d={fixed.later} stroke={color.template} strokeWidth={2} strokeLinecap="round" />}
        {fixed.links !== '' && <Path d={fixed.links} stroke={color.kor} strokeWidth={2} strokeLinecap="round" />}
        {dots}
        {extras()}
      </G>
    );
  }
  if (glow) return null;
  return (
    <G>
      {fixed.links !== '' && <Path d={fixed.links} stroke={color.template} strokeWidth={l.kind === 'eight' ? 1.8 : 3} strokeLinecap="round" />}
      {fixed.arrow !== '' && !!paper && <Path d={fixed.arrow} fill={color.ink} />}
      {weeks.map((w, i) => {
        const [x, y] = at2(i);
        const s = l.spots[i];
        const on = !paper && weeks.length > 1 && i === sel;
        return (
          <G key={w}>
            {on && <Circle cx={x} cy={y} r={R + penWidth(R) + 5} fill={color.kutu} />}
            <Dated cx={x} cy={y} r={R} n={countIn(chain, w)} goal={goalOf(chain, w)} num={paper && !paper.nums ? undefined : dateOf(w)} dir={(Math.atan2(s.ny, s.nx) * 180) / Math.PI + 90} bare={!paper && l.kind !== 'one'} dim={!on && !lived(w)} next={!paper && nextIn(chain, w, today)} past={w < current && countIn(chain, w) < goalOf(chain, w) && !paper} />
          </G>
        );
      })}
      {extras()}
    </G>
  );
  /** Arkadaş, kitap ve ders izleri, zincirin ucu ve ay adları */
  function extras() {
    return <>
      {shared?.map((w) => {
        const s = l.spots[weeks.indexOf(w)];
        if (!s) return null;
        const q = Math.min(16, Math.max(5, l.radius * 0.46));
        const r = calm && weeks.indexOf(w) === sel ? big : R;
        const x = cx + s.x + s.nx * (r + q * 0.62);
        const y = cy + s.y + s.ny * (r + q * 0.62);
        return (
          <G key={`b${w}`}>
            <Circle cx={x} cy={y} r={q * 0.9} fill={color.ingilizceBoya} stroke={color.white} strokeWidth={q * 0.5} />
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
        // İçinde olunan ayın adı belirgindir
        const now = calm && at >= 0 && monthOf(weeks[m.i]) === monthOf(current);
        return (
          <SvgText key={m.label} x={m.x} y={m.y + (month - 13) * 0.36} textAnchor="middle" fontFamily={now ? font.bold : font.regular} fontSize={calm ? 14 : month} fill={now || paper ? color.ink : color.mute}>
            {m.label}
          </SvgText>
        );
      })}
    </>;
  }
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
      {l.kind === 'eight' && <Light width={box.width * scale} height={height * scale} blur={7 * scale} strength={0.7}><G scale={scale}><FigureArt {...art} glow /></G></Light>}
      <Svg aria-hidden width={box.width * scale} height={height * scale} viewBox={`0 ${top} ${box.width} ${height}`}>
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
