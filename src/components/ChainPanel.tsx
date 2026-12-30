import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

import { CROP, Figure, FIGURE, WIDE } from './Figure';
import { Enter, Press, Swap } from './motion';
import { Button, fit, IconButton, Txt } from './ui';
import { ChainLinks } from './ChainLinks';
import { EyeTip, LineTip, useChainTip } from './Tips';
import { WeekStrip } from './WeekStrip';
import { aimLine, aimState, aimWeek } from '@/lib/aim';
import { DAY, Day, formatDay, formatRangeShort, formatWeek, mondayOf, toDay, toISO, WEEK } from '@/lib/calendar';
import { aheadOf, Chain, closedCount, doneToday, durationName, endOf, isLive, isWaiting, lastDayOf, pagesOf, ringsOf, statusText, totalOf, totalText, warmWeek, yearAt } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { useLook } from '@/lib/look';
import { sharedWeeks } from '@/lib/together';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { COLUMN } from '@/lib/stage';
import { color } from '@/theme';

/** Haftanın adı, düğmesi ve günleri */
const WEEK_BOX = 142;

/** Zincirin içi. PDF'teki sayfa: yılın bütün halkaları, gözlerin içinde ne yaptığı ve yılın adı. Yan çevrilince sonsuzluk olur. Süreli zincirde çember. */
type Props = { chain: Chain; width: number; height: number; insets: EdgeInsets; /** Yan çevrilmiş telefon: yalnızca şekil */ bare?: boolean; onClose?: () => void };
export function ChainPanel({ chain, width, height, insets, bare, onClose }: Props) {
  const { today, dispatch, markDay, cloud, together } = useStore();
  const mark = useMark();
  const { scale } = useLook();
  const [year, setYear] = useState(() => {
    if (!chain.archived) return yearAt(chain, today);
    const last = Object.keys(chain.days).sort().pop();
    return yearAt(chain, last ? toDay(last) : today);
  });
  const [picked, setPicked] = useState<Day | null>(null);

  const weeks = useMemo(() => ringsOf(chain, year), [chain, year]);

  const current = mondayOf(today);
  // Yılın son haftasında başlayan zincirde bu haftanın halkası çizimde değildir, altta yine de o durur
  const warm = current === warmWeek(chain) && year === yearAt(chain, today);
  const selected = picked !== null && weeks.includes(picked) ? picked : warm || weeks.includes(current) ? current : weeks[weeks.length - 1] < current ? weeks[weeks.length - 1] : weeks[0];
  // Aynı halkaya ikinci dokunuş bu haftaya döner
  const pick = (w: Day) => setPicked(w === picked ? null : w);
  const total = totalOf(chain, year);
  const kind = layoutFor(weeks.length).kind;
  const rule = chain.goal === 7 ? 'Her gün' : `Haftada en az ${chain.goal} gün`;
  const days = `${total.days} gün${total.amount ? `, ${totalText(total)}` : ''}`;
  const range = formatRangeShort(weeks[0], weeks[weeks.length - 1] + WEEK - DAY);
  // Yılın adı yoksa emeğin toplamı öne çıkar
  const titled = !!chain.titles[String(year)];
  const label = chain.weeks ? durationName(chain.weeks) : titled ? chain.titles[String(year)] : total.days ? `${total.days} gün` : `${weeks.length} halka`;
  const under = titled || chain.weeks ? (total.days ? days : `${weeks.length} halka hazır`) : total.days ? (total.amount ? totalText(total) : 'bu yıl') : 'seni bekliyor';
  // Yıl sonu hesabı yalnızca süren yılda anlamlı
  const ahead = !chain.archived && endOf(chain) > current ? aheadOf(chain, today) : null;
  const goal = ahead && (chain.weeks || ahead.year === year) ? totalText(ahead.total) : null;
  // Yer enine genişse şekil yatar
  const infinity = !bare && kind === 'eight' && width > height;

  const group = together.withOthers(chain);
  const friend = group?.mates.length === 1 ? group.mates[0] : null;
  const shared = group ? sharedWeeks(chain, group, today) : undefined;
  const withWhom = friend ? `${friend.ad} ile` : group ? `${group.mates.length + 1} kişi birlikte` : '';

  // Zincirin ucundaki, boş duran alt gözde yazar. Eski yılın sayfasında görünmez
  const tip = chain.archived || year === yearAt(chain, today) || chain.weeks ? aimState(chain, together.groupOf(chain), today) : null;
  const tipWeek = tip ? aimWeek(tip.aim, chain, together.groupOf(chain), today) : null;
  const guide = useChainTip();
  const toTip = () => router.push({ pathname: '/aim/[id]', params: { id: chain.id } });

  /** Yatık sonsuzluk */
  const spread = (scale: number) => (
    <View>
      <Figure chain={chain} weeks={weeks} today={today} scale={scale} wide shared={shared} tip={tipWeek} {...(infinity ? { selected, onSelect: pick } : null)} />
      {!infinity && <Txt kind="title" style={{ position: 'absolute', top: 18 * scale, left: 0, right: 0, textAlign: 'center' }}>{chain.weeks ? durationName(chain.weeks) : year}</Txt>}
      <View pointerEvents="none" style={{ position: 'absolute', left: 95 * scale, width: 220 * scale, top: 150 * scale }}>
        <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(chain.name, 220 * scale, 29, 2)]}>{chain.name}</Txt>
        <Txt kind="note" style={{ textAlign: 'center' }}>{rule}</Txt>
        {!!withWhom && <Txt kind="note" style={{ textAlign: 'center' }}>{withWhom}</Txt>}
      </View>
      {guide.on && !bare ? (
        <View style={{ position: 'absolute', left: 519 * scale, width: 240 * scale, top: 138 * scale }}><EyeTip size={16} onClose={guide.close} /></View>
      ) : tip ? (
        <Press to={0.97} accessibilityRole="button" accessibilityLabel={`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`} onPress={toTip} style={{ position: 'absolute', left: 529 * scale, width: 220 * scale, top: 145 * scale }}>
          <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(tip.aim.ad, 220 * scale, 29, 2)]}>{tip.aim.ad}</Txt>
          <Txt kind="note" style={{ textAlign: 'center' }}>{aimLine(tip)}</Txt>
        </Press>
      ) : (
      <View pointerEvents="none" style={{ position: 'absolute', left: 529 * scale, width: 220 * scale, top: 150 * scale }}>
        {!chain.weeks && <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(label, 220 * scale, 29, 2)]}>{label}</Txt>}
        <Txt kind="note" style={{ textAlign: 'center' }}>{under}</Txt>
        {!!goal && <Txt kind="note" style={{ textAlign: 'center' }}>{`her halkayı kapatırsan\n${goal}`}</Txt>}
      </View>
      )}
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
  const pages = pagesOf(chain, year);
  const page = pages.find((p) => p.week === selected);
  const note = page && (page.line || page.old[page.old.length - 1]);
  const long = kind === 'eight';
  const column = Math.min(width, COLUMN);
  const top = long ? 52 : guide.on ? 176 : 118;
  // Haftanın paneli ve altındaki ilk satırın ucu görünür ki sayfanın aşağı kaydığı belli olsun
  const foot = WEEK_BOX + (infinity ? 72 : 44);
  const room = height - insets.top - Math.max(0, insets.bottom) - top - foot;
  const closed = closedCount(chain, year, current + WEEK);
  const years = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconButton icon="back" label="Önceki yıl" onPress={() => { setYear(year - 1); setPicked(null); }} style={{ width: width < 375 ? 36 : 44 }} />
      <Swap value={String(year)}>{(t) => <Txt kind="title" accessibilityRole="header" style={{ width: 74, textAlign: 'center', fontSize: 25, lineHeight: 34, color: color.own }}>{t}</Txt>}</Swap>
      <IconButton icon="next" label="Sonraki yıl" onPress={() => { setYear(year + 1); setPicked(null); }} style={{ width: width < 375 ? 36 : 44 }} />
    </View>
  );
  const edit = <Button small icon={width < 350 ? undefined : 'edit'} title="Düzenle" look="outline" accessibilityLabel="Zinciri düzenle" onPress={() => router.push({ pathname: '/edit/[id]', params: { id: chain.id } })} style={{ paddingHorizontal: 11 }} />;

  /** Yılın sekizi: halkaya dokununca o hafta altta açılır */
  const eight = () => {
    const scale = Math.min((width - 8) / FIGURE.width, room / FIGURE.height, 1.35);
    const at = (y: number) => ({ position: 'absolute' as const, left: 100 * scale, width: 190 * scale, top: y * scale });
    const f = Math.min(1, scale * 1.05);
    const words = (y: number, big: string, small: string) => (
      <View pointerEvents="none" style={at(y)}>
        <Txt kind="title" numberOfLines={2} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(big, 170 * scale, 23.5 * f, 2)]}>{big}</Txt>
        <Txt kind="note" style={{ textAlign: 'center', fontSize: 14 * f, lineHeight: 20 * f }}>{small}</Txt>
      </View>
    );
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={pick} shared={shared} tip={tipWeek} />
        {words(112, chain.name, total.days ? `${days} ${chain.quit ? 'uzak durdun' : 'oldu'}${withWhom && `\n${withWhom}`}` : withWhom || rule)}
        {guide.on ? (
          <View style={{ position: 'absolute', left: (scale < 0.76 ? 74 : 98) * scale, width: (scale < 0.76 ? 242 : 194) * scale, top: 443 * scale }}><EyeTip size={scale < 0.76 ? 12 : 14.5} tight={scale < 0.86} onClose={guide.close} /></View>
        ) : tip ? (
          <Press to={0.97} accessibilityRole="button" accessibilityLabel={`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`} onPress={toTip} style={[at(440), { minHeight: 64 }]}>
            <Txt kind="title" numberOfLines={3} style={[{ textAlign: 'center' }, tipFit(tip.aim.ad, 178 * scale, 23.5 * f)]}>{tip.aim.ad}</Txt>
            <Txt kind="note" style={{ textAlign: 'center', fontSize: 14 * f, lineHeight: 20 * f }}>{aimLine(tip)}</Txt>
          </Press>
        ) : goal ? words(452, titled ? chain.titles[String(year)] : goal, titled ? `her halkayı kapatırsan\n${goal}` : 'her halkayı kapatırsan') : words(452, titled ? chain.titles[String(year)] : `${closed} halka`, titled ? `${closed} halka kapandı` : 'kapandı')}
      </View>
    );
  };
  /** Süreli zincirin çemberi */
  const circle = () => {
    const scale = Math.min((width - 16) / FIGURE.width, room / CROP.height, 1.35);
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={pick} crop shared={shared} tip={tipWeek} />
        {kind === 'circle' && tip && (
          <Press to={0.97} accessibilityRole="button" accessibilityLabel={`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`} onPress={toTip} style={{ position: 'absolute', left: 128 * scale, width: 134 * scale, top: (290 - CROP.top) * scale, minHeight: 92 * scale, justifyContent: 'center' }}>
            <Txt kind="title" numberOfLines={3} style={[{ textAlign: 'center' }, tipFit(tip.aim.ad, 134 * scale, 21)]}>{tip.aim.ad}</Txt>
            <Txt kind="note" style={{ textAlign: 'center' }}>{aimLine(tip)}</Txt>
          </Press>
        )}
        {kind === 'circle' && !tip && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 133 * scale, width: 124 * scale, top: (294 - CROP.top) * scale }}>
            <Txt kind="title" numberOfLines={1} style={[{ textAlign: 'center' }, fit(`${total.days} gün`, 124 * scale, 29)]}>{total.days} gün</Txt>
            {total.amount && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', fontSize: Math.min(14, 16 * scale), lineHeight: Math.min(20, 23 * scale) }}>{totalText(total)}</Txt>}
            {!!goal && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', fontSize: Math.min(14, 16 * scale), lineHeight: Math.min(20, 23 * scale) }}>hedef {goal}</Txt>}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ backgroundColor: color.white, paddingTop: insets.top, paddingBottom: Math.max(16, insets.bottom) }}>
      <View style={{ height: top, width: '100%', maxWidth: infinity ? undefined : COLUMN, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingLeft: 8, paddingRight: 16, gap: 8 }}>
          <View style={{ width: long ? Math.min(104, Math.max(44, width - 316)) : 44 }}>{onClose && <IconButton icon="back" label="Bugüne dön" onPress={onClose} />}</View>
          {long ? years : <Txt style={{ flex: 1, color: color.mute }}>{range}</Txt>}
          {edit}
        </View>
        {!long && (
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 60, paddingLeft: 24, paddingRight: 8 }}>
            <View style={{ flex: 1 }}>
              <Txt kind="title" accessibilityRole="header" numberOfLines={1} style={fit(chain.name, column - 40, 27)}>{chain.name}</Txt>
              <Txt kind="note" numberOfLines={1}>{`${withWhom ? `${withWhom}, ` : ''}${rule}, ${formatDay(lastDayOf(chain))} ${endOf(chain) <= current ? 'bitti' : 'bitiyor'}`}</Txt>
            </View>
          </View>
        )}
        {!long && guide.on && <View style={{ height: 58, justifyContent: 'center', paddingHorizontal: 24 }}><LineTip tight={width < 350} onClose={guide.close} /></View>}
      </View>
      <View style={{ height: room, alignItems: 'center', justifyContent: 'center' }}>
        <Enter key={`${chain.id}-${year}`} y={8}>
          {infinity ? (
            spread(Math.min((width - 48) / WIDE.width, room / WIDE.height, 1.9))
          ) : long ? (
            eight()
          ) : (
            circle()
          )}
        </Enter>
      </View>
      <View style={{ borderTopWidth: infinity ? 0 : 3, borderColor: color.ink, width: '100%', maxWidth: infinity ? COLUMN : undefined, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: 24, paddingTop: 10, width: '100%', maxWidth: COLUMN, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 6, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Swap value={formatWeek(selected)}>{(t) => <Txt kind="label" style={{ fontSize: 15.5, lineHeight: 22 }}>{t}</Txt>}</Swap>
              <Swap value={note || statusText(chain, selected, today)}>{(t) => <Txt kind="note" numberOfLines={scale > 1 ? 2 : 1}>{t}</Txt>}</Swap>
            </View>
            {can && <Button small icon={done ? 'check' : undefined} title={width < 350 ? (done ? 'Tamam' : chain.quit ? 'Uzak durdum' : 'Yaptım') : done ? 'Bugün tamam' : doneToday(chain)} look={done ? 'outline' : 'solid'} onPress={() => mark(chain)} style={width < 360 && { paddingHorizontal: 10 }} />}
          </View>
          <WeekStrip
            chain={chain}
            week={selected}
            today={today}
            size={36}
            onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
          />
          <View style={{ marginTop: 8 }}><ChainLinks chain={chain} year={year} week={selected} /></View>
        </View>
      </View>
    </View>
  );
}

/** İki satıra sığmayan uzun ad küçülmek yerine üçüncü satıra iner */
const tipFit = (text: string, width: number, size: number) => {
  const two = fit(text, width, size, 2);
  return (two.fontSize as number) >= 14 ? two : { fontSize: 14, lineHeight: 17 };
};
