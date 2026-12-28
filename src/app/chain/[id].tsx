import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Figure, FIGURE, WIDE } from '@/components/Figure';
import { fit, IconButton, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { chainYear, DAY, Day, DAYS_SHORT, formatDayLong, formatRangeShort, formatWeek, mondayOf, toDay, toISO, WEEK } from '@/lib/calendar';
import { durationName, endOf, lastDayOf, ringsOf, statusText, titleOf, totalOf, totalText } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { useChain, useStore } from '@/state/store';
import { COLUMN, useStage } from '@/lib/stage';
import { color } from '@/theme';

/** Zincirin yılı. Telefon dikken kum saati, yan çevrilince sonsuzluk. Süreli zincirde çember. */
export default function ChainYear() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch, markDay } = useStore();
  const chain = useChain(id);
  const insets = useSafeAreaInsets();
  const { width, height, desk, full } = useStage();
  const [year, setYear] = useState(() => {
    if (!chain?.archived) return chainYear(Math.max(today, chain ? toDay(chain.start) : 0));
    const last = Object.keys(chain.days).sort().pop();
    return chainYear(last ? toDay(last) : today);
  });
  const [picked, setPicked] = useState<Day | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      ScreenOrientation.unlockAsync().catch(() => {});
      return () => {
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      };
    }, []),
  );
  const weeks = useMemo(() => (chain ? ringsOf(chain, year) : []), [chain, year]);
  if (!chain) return null;

  const current = mondayOf(today);
  const selected = picked !== null && weeks.includes(picked) ? picked : weeks.includes(current) ? current : weeks[weeks.length - 1] < current ? weeks[weeks.length - 1] : weeks[0];
  const total = totalOf(chain, year);
  const kind = layoutFor(weeks.length).kind;
  const rule = chain.goal === 7 ? 'Her gün' : 'Haftada en az 4 gün';
  const days = `${total.days} gün${total.amount ? `, ${totalText(total)}` : ''}`;
  const range = formatRangeShort(weeks[0], weeks[weeks.length - 1] + WEEK - DAY);
  const label = chain.weeks ? durationName(chain.weeks) : titleOf(chain, year);
  const landscape = !desk && width > height;
  const infinity = desk && kind === 'eight' && full > height;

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
        {!chain.weeks && <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(titleOf(chain, year), 220 * scale, 40, 2)]}>{titleOf(chain, year)}</Txt>}
        <Txt kind="note" style={{ textAlign: 'center' }}>{total.days ? days : `${weeks.length} halka hazır`}</Txt>
      </View>
    </View>
  );

  if (landscape && kind === 'eight') {
    const scale = Math.min((width - insets.left - insets.right) / WIDE.width, height / WIDE.height);
    return (
      <View style={{ flex: 1, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' }}>
        {spread(scale)}
      </View>
    );
  }

  let note = '';
  for (let i = 6; i >= 0 && !note; i--) {
    const text = chain.notes[toISO(selected + i * DAY)];
    if (text) note = `${DAYS_SHORT[i]}: ${text}`;
  }
  const scale = Math.min(width / FIGURE.width, Math.max(0.6, (height - insets.top - insets.bottom - 48 - 126) / FIGURE.height));
  const f = Math.min(1, scale * 1.05); // küçük ekranda yazılar da şekille küçülür
  const at = (left: number, w: number, top: number) => ({ position: 'absolute' as const, left: left * scale, width: w * scale, top: top * scale });
  return (
    <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top, paddingBottom: Math.max(8, insets.bottom) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 48, paddingHorizontal: 12 }}>
        <IconButton icon="close" label="Kapat" onPress={() => router.back()} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          {chain.weeks ? (
            <Txt kind="title" accessibilityRole="header" numberOfLines={1} style={fit(range, width - 128, 40)}>{range}</Txt>
          ) : (
            <>
              <IconButton icon="back" label="Önceki yıl" onPress={() => { setYear(year - 1); setPicked(null); }} />
              <Txt kind="title" accessibilityRole="header" style={{ width: 92, textAlign: 'center' }}>{year}</Txt>
              <IconButton icon="next" label="Sonraki yıl" onPress={() => { setYear(year + 1); setPicked(null); }} />
            </>
          )}
        </View>
        <IconButton icon="edit" label="Zinciri düzenle" onPress={() => router.push({ pathname: '/edit/[id]', params: { id: chain.id } })} />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {infinity ? spread(Math.min((full - 48) / WIDE.width, (height - 48 - 140) / WIDE.height, 1.9)) : <View>
          <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={setPicked} />
          {kind === 'eight' ? (
            <>
              <View pointerEvents="none" style={at(105, 180, 112)}>
                <Txt kind="title" numberOfLines={2} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(chain.name, 180 * scale, 32 * f, 2)]}>{chain.name}</Txt>
                <Txt kind="note" style={{ textAlign: 'center', fontSize: 15 * f, lineHeight: 20 * f }}>{rule}</Txt>
              </View>
              <View pointerEvents="none" style={at(105, 180, 462)}>
                <Txt kind="title" numberOfLines={2} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(label, 180 * scale, 32 * f, 2)]}>{label}</Txt>
                <Txt kind="note" style={{ textAlign: 'center', fontSize: 15 * f, lineHeight: 20 * f }}>{total.days ? days : `${weeks.length} halka hazır`}</Txt>
              </View>
            </>
          ) : (
            <>
              <View pointerEvents="none" style={at(24, 342, 20)}>
                <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(chain.name, 342 * scale, 40, 2)]}>{chain.name}</Txt>
                <Txt kind="note" style={{ textAlign: 'center' }}>{rule}, {durationName(chain.weeks).toLocaleLowerCase('tr')}</Txt>
              </View>
              {kind === 'circle' && (
                <View pointerEvents="none" style={at(133, 124, 294)}>
                  <Txt kind="title" style={{ textAlign: 'center' }}>{total.days} gün</Txt>
                  {total.amount && <Txt kind="note" style={{ textAlign: 'center' }}>{totalText(total)}</Txt>}
                </View>
              )}
              <View pointerEvents="none" style={at(24, 342, 560)}>
                <Txt kind="strong" style={{ textAlign: 'center' }}>{formatDayLong(lastDayOf(chain))} {endOf(chain) <= current ? 'bitti' : 'bitiyor'}</Txt>
              </View>
            </>
          )}
        </View>}
      </View>
      <View style={{ paddingHorizontal: 24, height: 118, width: '100%', maxWidth: COLUMN, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
          <Txt kind="label" style={{ fontSize: 16 }}>{formatWeek(selected)}</Txt>
          <Txt kind="note" style={{ fontSize: 16 }}>{statusText(chain, selected, today)}</Txt>
        </View>
        <WeekStrip
          chain={chain}
          week={selected}
          today={today}
          size={34}
          onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
        />
        <Txt kind="note" numberOfLines={1} style={{ marginTop: 4 }}>{note}</Txt>
      </View>
    </View>
  );
}
