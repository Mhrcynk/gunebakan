import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

import { CROP, Figure, FIGURE, WIDE } from './Figure';
import { Enter, Press, Swap } from './motion';
import { Button, fit, IconButton, Txt } from './ui';
import { Months } from './Months';
import { Tabs } from './Tabs';
import { WeekStrip } from './WeekStrip';
import { chainYear, DAY, Day, DAYS_SHORT, formatDay, formatRangeShort, formatWeek, mondayOf, toDay, toISO, WEEK } from '@/lib/calendar';
import { Chain, closedCount, durationName, endOf, firstWeek, isLive, isWaiting, lastDayOf, ringsOf, statusText, totalOf, totalText } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { COLUMN } from '@/lib/stage';
import { color, font } from '@/theme';

const VIEWS = [
  { value: 'months' as const, label: 'Aylar' },
  { value: 'year' as const, label: 'Bütün yıl' },
];
/** Zincirin içi. Dik telefonda aylar ya da bütün yılın sekizi, yan çevrilince sonsuzluk. Süreli zincirde çember. */
type Props = { chain: Chain; width: number; height: number; insets: EdgeInsets; /** Yan çevrilmiş telefon: yalnızca şekil */ bare?: boolean; onClose?: () => void };
export function ChainPanel({ chain, width, height, insets, bare, onClose }: Props) {
  const { today, dispatch, markDay } = useStore();
  const mark = useMark();
  const [year, setYear] = useState(() => {
    if (!chain.archived) return chainYear(Math.max(today, toDay(chain.start)));
    const last = Object.keys(chain.days).sort().pop();
    return chainYear(last ? toDay(last) : today);
  });
  const [picked, setPicked] = useState<Day | null>(null);
  const [view, setView] = useState<'months' | 'year'>('months');

  const weeks = useMemo(() => ringsOf(chain, year), [chain, year]);

  const current = mondayOf(today);
  const selected = picked !== null && weeks.includes(picked) ? picked : weeks.includes(current) ? current : weeks[weeks.length - 1] < current ? weeks[weeks.length - 1] : weeks[0];
  const total = totalOf(chain, year);
  const kind = layoutFor(weeks.length).kind;
  const rule = chain.goal === 7 ? 'Her gün' : `Haftada en az ${chain.goal} gün`;
  const days = `${total.days} gün${total.amount ? `, ${totalText(total)}` : ''}`;
  const range = formatRangeShort(weeks[0], weeks[weeks.length - 1] + WEEK - DAY);
  // Yılın adı yoksa emeğin toplamı öne çıkar
  const titled = !!chain.titles[String(year)];
  const label = chain.weeks ? durationName(chain.weeks) : titled ? chain.titles[String(year)] : total.days ? `${total.days} gün` : `${weeks.length} halka`;
  const under = titled || chain.weeks ? (total.days ? days : `${weeks.length} halka hazır`) : total.days ? (total.amount ? totalText(total) : 'bu yıl') : 'seni bekliyor';
  // Yer enine genişse şekil yatar
  const infinity = !bare && kind === 'eight' && width > height;

  /** Yatık sonsuzluk */
  const spread = (scale: number) => (
    <View>
      <Figure chain={chain} weeks={weeks} today={today} scale={scale} wide {...(infinity ? { selected, onSelect: setPicked } : null)} />
      {!infinity && <Txt kind="title" style={{ position: 'absolute', top: 18 * scale, left: 0, right: 0, textAlign: 'center' }}>{chain.weeks ? durationName(chain.weeks) : year}</Txt>}
      <View pointerEvents="none" style={{ position: 'absolute', left: 95 * scale, width: 220 * scale, top: 150 * scale }}>
        <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(chain.name, 220 * scale, 40, 2)]}>{chain.name}</Txt>
        <Txt kind="note" style={{ textAlign: 'center' }}>{rule}</Txt>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 529 * scale, width: 220 * scale, top: 150 * scale }}>
        {!chain.weeks && <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(label, 220 * scale, 40, 2)]}>{label}</Txt>}
        <Txt kind="note" style={{ textAlign: 'center' }}>{under}</Txt>
      </View>
    </View>
  );

  if (bare && kind === 'eight') {
    const scale = Math.min((width - insets.left - insets.right) / WIDE.width, height / WIDE.height);
    return (
      <View style={{ flex: 1, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' }}>
        {spread(scale)}
      </View>
    );
  }

  const done = !!chain.days[toISO(today)];
  const can = isLive(chain, today) && !isWaiting(chain, today);
  const note = Array.from({ length: 7 }, (_, i) => selected + i * DAY)
    .map((d, i) => (chain.notes[toISO(d)] ? `${DAYS_SHORT[i]}: ${chain.notes[toISO(d)]}` : ''))
    .filter(Boolean)
    .pop();
  const long = kind === 'eight';
  const whole = long && !infinity && view === 'year';
  const column = Math.min(width, COLUMN);
  const top = infinity ? 52 : 118;
  const foot = whole ? 44 : 206;
  const room = height - insets.top - Math.max(8, insets.bottom) - top - foot;
  const closed = closedCount(chain, year, current + WEEK);
  const years = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconButton icon="back" label="Önceki yıl" onPress={() => { setYear(year - 1); setPicked(null); }} style={{ width: 36 }} />
      <Swap value={String(year)}>{(t) => <Txt kind="title" accessibilityRole="header" style={{ width: 66, textAlign: 'center', fontSize: 28, lineHeight: 34 }}>{t}</Txt>}</Swap>
      <IconButton icon="next" label="Sonraki yıl" onPress={() => { setYear(year + 1); setPicked(null); }} style={{ width: 36 }} />
    </View>
  );
  const edit = <Button small icon="edit" title="Düzenle" look="outline" accessibilityLabel="Zinciri düzenle" onPress={() => router.push({ pathname: '/edit/[id]', params: { id: chain.id } })} style={{ paddingHorizontal: 11 }} />;

  /** Yılın sekizi: halkaya dokununca o ay yakından açılır */
  const eight = () => {
    const scale = Math.min((width - 8) / FIGURE.width, room / FIGURE.height, 1.35);
    const at = (y: number) => ({ position: 'absolute' as const, left: 100 * scale, width: 190 * scale, top: y * scale });
    const f = Math.min(1, scale * 1.05);
    const words = (y: number, big: string, small: string) => (
      <View pointerEvents="none" style={at(y)}>
        <Txt kind="title" numberOfLines={2} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(big, 190 * scale, 32 * f, 2)]}>{big}</Txt>
        <Txt kind="note" style={{ textAlign: 'center', fontSize: 15 * f, lineHeight: 20 * f }}>{small}</Txt>
      </View>
    );
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={(w) => { setPicked(w); setView('months'); }} />
        {words(116, total.days ? `${total.days} gün` : `${weeks.length} halka`, total.days ? (total.amount ? totalText(total) : 'bu yıl') : 'seni bekliyor')}
        {words(462, titled ? chain.titles[String(year)] : `${closed} halka`, titled ? `${closed} halka kapandı` : 'kapandı')}
      </View>
    );
  };
  /** Süreli zincirin çemberi */
  const circle = () => {
    const scale = Math.min((width - 16) / FIGURE.width, room / CROP.height, 1.35);
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={setPicked} crop />
        {kind === 'circle' && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 133 * scale, width: 124 * scale, top: (294 - CROP.top) * scale }}>
            <Txt kind="title" style={{ textAlign: 'center' }}>{total.days} gün</Txt>
            {total.amount && <Txt kind="note" style={{ textAlign: 'center' }}>{totalText(total)}</Txt>}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top, paddingBottom: Math.max(8, insets.bottom) }}>
      <View style={{ height: top, width: '100%', maxWidth: infinity ? undefined : COLUMN, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingLeft: 8, paddingRight: 16, gap: 8 }}>
          <View style={{ width: infinity ? 104 : 44 }}>{onClose && <IconButton icon="back" label="Bugüne dön" onPress={onClose} />}</View>
          {infinity ? years : long ? <Tabs options={VIEWS} value={view} onChange={setView} /> : <Txt style={{ flex: 1, color: color.mute }}>{range}</Txt>}
          {edit}
        </View>
        {!infinity && (
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 60, paddingLeft: 24, paddingRight: 8 }}>
            <View style={{ flex: 1 }}>
              <Txt kind="title" accessibilityRole="header" numberOfLines={1} style={fit(chain.name, column - (long ? 180 : 40), 36)}>{chain.name}</Txt>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Txt kind="note" numberOfLines={1} style={{ flexShrink: 1 }}>{long ? rule : `${rule}, ${formatDay(lastDayOf(chain))} ${endOf(chain) <= current ? 'bitti' : 'bitiyor'}`}</Txt>
                <Press accessibilityRole="button" hitSlop={12} onPress={() => router.push({ pathname: '/tips/[id]', params: { id: chain.id } })}>
                  <Txt kind="note" style={{ fontFamily: font.bold, color: color.ink, textDecorationLine: 'underline' }}>Öneriler</Txt>
                </Press>
              </View>
            </View>
            {long && years}
          </View>
        )}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Enter key={`${chain.id}-${year}-${view}`} y={8}>
          {infinity ? (
            spread(Math.min((width - 48) / WIDE.width, room / WIDE.height, 1.9))
          ) : whole ? (
            eight()
          ) : long ? (
            <Months chain={chain} weeks={weeks} today={today} width={column} height={room} selected={selected} onSelect={setPicked} />
          ) : (
            circle()
          )}
        </Enter>
      </View>
      {whole ? (
        <Txt kind="note" style={{ height: foot, lineHeight: foot, textAlign: 'center' }}>Bir halkaya dokun, o ay yakından açılsın.</Txt>
      ) : (
        <View style={{ height: foot, borderTopWidth: infinity ? 0 : 3, borderColor: color.ink, width: '100%', maxWidth: infinity ? COLUMN : undefined, alignSelf: 'center' }}>
          <View style={{ paddingHorizontal: 24, paddingTop: 12, width: '100%', maxWidth: COLUMN, alignSelf: 'center' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Swap value={formatWeek(selected)}>{(t) => <Txt kind="label" style={{ fontSize: 16 }}>{t}</Txt>}</Swap>
              <Swap value={statusText(chain, selected, today)}>{(t) => <Txt kind="note" style={{ fontSize: 16 }}>{t}</Txt>}</Swap>
            </View>
            <WeekStrip
              chain={chain}
              week={selected}
              today={today}
              size={36}
              onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
            />
            <Txt kind="note" numberOfLines={1} style={{ marginTop: 6, marginBottom: 8 }}>{note || (chain.archived || selected > current || selected < firstWeek(chain) ? '' : 'Unuttuğun bir gün varsa üstüne dokun.')}</Txt>
            {can && <Button icon={done ? 'check' : undefined} title={done ? 'Bugün tamam' : 'Bugün yaptım'} look={done ? 'outline' : 'solid'} onPress={() => mark(chain)} />}
          </View>
        </View>
      )}
    </View>
  );
}
