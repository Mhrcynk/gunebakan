import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

import { Box } from './Box';
import { CROP, Figure, FIGURE, WIDE } from './Figure';
import { DoneButton, useDoneWidth, workOf } from './DoneButton';
import { Enter, Press, Swap } from './motion';
import { Back, BAR, Corner, EDGE, topRoom } from './Head';
import { Button, fit, IconButton, sized, Txt } from './ui';
import { ChainLinks } from './ChainLinks';
import { EyeTip, LineTip, useChainTip } from './Tips';
import { LastStretch } from './LastStretch';
import { OffWord } from './OffBand';
import { WeekStrip } from './WeekStrip';
import { aimLine, aimState, aimWeek } from '@/lib/aim';
import { chainYear, DAY, Day, formatDayIn, formatRangeShort, formatWeek, mondayOf, toISO, WEEK } from '@/lib/calendar';
import { aheadOf, askedIn, Chain, closedCount, durationName, endOf, goalText, isLive, isWaiting, lastDayOf, livedIn, pagesOf, ringsOf, statusText, totalOf, totalText, warmWeek, yearAt, yearNameOf, yearsOf } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { STRETCH, stretchOf } from '@/lib/lastStretch';
import { useLook } from '@/lib/look';
import { hueOf } from '@/lib/hue';
import { markIn, marksOf } from '@/lib/marks';
import { sisterOf } from '@/lib/sisters';
import { isWork, offOf, worksIn } from '@/lib/workdays';
import { rayLine, sharedWeeks, weeksWith } from '@/lib/together';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { COLUMN } from '@/lib/stage';
import { color } from '@/theme';
import { cogul, iki } from '../../ortak/dil';

/** Haftanın kutusu: adı, düğmesi ve günleri */
const WEEK_BOX = 154;

/** Zincirin içi. PDF'teki sayfa: yılın bütün halkaları, gözlerin içinde ne yaptığı ve yılın adı. Yan çevrilince sonsuzluk olur. Süreli zincirde çember. */
type Props = { chain: Chain; width: number; height: number; insets: EdgeInsets; /** Yan çevrilmiş telefon: yalnızca şekil */ bare?: boolean; onClose?: () => void };
export function ChainPanel({ chain, width, height, insets, bare, onClose }: Props) {
  const { state, today, dispatch, markDay, cloud, together } = useStore();
  const mark = useMark();
  const { scale } = useLook();
  const doneWidth = useDoneWidth();
  /** Bağlı yan uygulama: haftanın kutusu onun renginde durur, düğme oradaki işi açar */
  const sister = chain.archived ? undefined : sisterOf(cloud.sisters, chain.id)?.sister;
  const g = together.groupOf(chain);
  const aim = aimState(chain, g, today);
  const aimAt = aim ? aimWeek(aim.aim, chain, g, today) : null;
  // Ucundaki seçilen günün, seçilmediyse son halkanın yılındadır
  const aimYear = aim ? chainYear(aim.day ?? aimAt!) : null;
  // Zincirin yaşamadığı yıla geçilmez. Ucu gelecek yıla düşüyorsa o yıl da açılır
  const lived = yearsOf(chain, today);
  const now = chain.archived ? lived[lived.length - 1] : yearAt(chain, today);
  const years = Array.from({ length: Math.max(now, chain.archived || chain.weeks ? 0 : (aimYear ?? 0)) - lived[0] + 1 }, (_, i) => lived[0] + i);
  const [turned, setTurned] = useState<number | null>(null);
  const year = turned !== null && years.includes(turned) ? turned : now;
  const [picked, setPicked] = useState<Day | null>(null);
  const turn = (to: number | null) => { setTurned(to); setPicked(null); };

  const weeks = useMemo(() => ringsOf(chain, year), [chain, year]);
  const marks = marksOf(cloud.sisters, chain);

  const current = mondayOf(today);
  // Yılın son haftasında başlayan zincirde bu haftanın halkası çizimde değildir, altta yine de o durur
  const warm = current === warmWeek(chain) && year === now;
  // Seçilmediyse bu hafta, o yılda yoksa zincirin o yıl yaşadığı son hafta, daha başlamadıysa ilk haftası
  const own = weeks.filter((w) => livedIn(chain, w));
  const still = !chain.archived && !isWaiting(chain, today);
  const home = still && (warm || weeks.includes(current)) ? current : (own.filter((w) => w <= current).pop() ?? own[0] ?? weeks[0]);
  const selected = picked !== null && weeks.includes(picked) ? picked : home;
  // Aynı halkaya ikinci dokunuş bu haftaya döner
  const pick = (w: Day) => setPicked(w === picked ? null : w);
  const total = totalOf(chain, year);
  const kind = layoutFor(weeks.length).kind;
  // Gün sayısı sonradan değiştiyse eski yılın sayfasında o yılınki yazar
  const asked = year === now ? chain.goal : askedIn(chain, own[own.length - 1] ?? weeks[0]);
  const rule = goalText(asked, year === now ? isWork(chain, today) : worksIn(chain, own[own.length - 1] ?? weeks[0]));
  const off = offOf(chain, today);
  const days = iki(`${total.days} gün${total.amount ? `, ${totalText(total)}` : ''}`, `${cogul(total.days, 'day')}${total.amount ? `, ${totalText(total)}` : ''}`);
  const range = formatRangeShort(weeks[0], weeks[weeks.length - 1] + WEEK - DAY);
  const closed = closedCount(chain, year, current + WEEK);
  const name = chain.weeks ? '' : yearNameOf(state.chains, year);
  const titled = !!name;
  // Yıl sonu hesabı yalnızca süren yılda anlamlı
  const ahead = !chain.archived && endOf(chain) > current ? aheadOf(chain, today) : null;
  const goal = ahead && (chain.weeks || ahead.year === year) ? totalText(ahead.total) : null;
  // Süren yılda bu hafta da sayılır
  const left = !chain.archived && weeks.includes(current) ? weeks.length - weeks.indexOf(current) : 0;
  const more = left ? iki(`${left} hafta daha var`, `${cogul(left, 'week')} to go`) : '';
  /** Alt gözün yazısı: yılın adı varsa o, yoksa süren yılda varılacak yer. Altında kapanan halkalar ve kalan haftalar */
  const plain = weeks[0] > current
    ? { big: titled ? name : iki(`${weeks.length} halka`, cogul(weeks.length, 'ring')), small: iki(`Her halka bir hafta,\nilki ${formatDayIn(weeks[0])}`, `One ring, one week,\nstarting ${formatDayIn(weeks[0])}`) }
    : { big: titled ? name : iki(`${closed} halka`, cogul(closed, 'ring')), small: [titled ? iki(`${closed} halka kapandı`, `${cogul(closed, 'ring')} closed`) : iki('kapandı', 'closed'), more].filter(Boolean).join('\n') };
  const low = goal && !titled ? { big: goal, small: iki('her halkayı kapatırsan', 'if you close every ring') } : plain;
  // Yer enine genişse şekil yatar
  const infinity = !bare && kind === 'eight' && width > height;

  // Arkadaşlar, birlikte yürünen ilk haftanın yılından başlayarak yazar
  const group = weeksWith(chain, together.withOthers(chain), weeks);
  const friend = group?.mates.length === 1 ? group.mates[0] : null;
  const shared = group ? sharedWeeks(chain, group, today) : undefined;
  const withWhom = friend ? iki(`${friend.ad} ile`, `With ${friend.ad}`) : group ? iki(`${group.mates.length + 1} kişi birlikte`, `${group.mates.length + 1} people together`) : '';

  // Zincirin ucundaki, boş duran alt gözde yazar: süren yılda ve ucun düştüğü yılda
  const tip = chain.weeks || (!chain.archived && year === now) || year === aimYear ? aim : null;
  const tipWeek = tip ? aimAt : null;
  const guide = useChainTip();
  // Uca az kalınca sekizin yerine son halkalar. "Bütün yıl" sekizi geri açar
  const near = still && !guide.on && year === now ? stretchOf(tip, tipWeek, current) : null;
  const [whole, setWhole] = useState(false);
  const toTip = () => router.push({ pathname: '/aim/[id]', params: { id: chain.id } });

  /** Yatık sonsuzluk */
  const spread = (scale: number) => (
    <View>
      <Figure chain={chain} weeks={weeks} today={today} scale={scale} wide shared={shared} tip={tipWeek} marks={marks} {...(infinity ? { selected, onSelect: pick } : null)} />
      {!infinity && <Txt kind="title" style={{ position: 'absolute', top: 18 * scale, left: 0, right: 0, textAlign: 'center' }}>{chain.weeks ? durationName(chain.weeks) : year}</Txt>}
      <View pointerEvents="none" style={{ position: 'absolute', left: 95 * scale, width: 220 * scale, top: 150 * scale }}>
        <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(chain.name, 220 * scale, 29, 2)]}>{chain.name}</Txt>
        <Txt kind="note" style={{ textAlign: 'center' }}>{total.days ? `${days} ${chain.quit ? iki('direndin', 'resisted') : iki('oldu', 'done')}` : rule}</Txt>
        {!!withWhom && <Txt kind="note" style={{ textAlign: 'center' }}>{withWhom}</Txt>}
      </View>
      {guide.on && !bare ? (
        <View style={{ position: 'absolute', left: 519 * scale, width: 240 * scale, top: 138 * scale }}><EyeTip size={16} onClose={guide.close} /></View>
      ) : tip ? (
        <Press to={0.97} accessibilityRole="button" accessibilityLabel={iki(`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`, `At the end of the chain: ${tip.aim.ad}, ${aimLine(tip)}`)} onPress={toTip} style={{ position: 'absolute', left: 529 * scale, width: 220 * scale, top: 145 * scale }}>
          <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(tip.aim.ad, 220 * scale, 29, 2)]}>{tip.aim.ad}</Txt>
          <Txt kind="note" style={{ textAlign: 'center' }}>{aimLine(tip)}</Txt>
        </Press>
      ) : (
      <View pointerEvents="none" style={{ position: 'absolute', left: 529 * scale, width: 220 * scale, top: 150 * scale }}>
        <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(low.big, 220 * scale, 29, 2)]}>{low.big}</Txt>
        <Txt kind="note" style={{ textAlign: 'center' }}>{low.small}</Txt>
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
  // Yan uygulamada biten kitap ya da ders o haftanın sözüdür; bu haftada kalan gün de yazar
  const iz = markIn(marks, selected);
  // Arkadaştan gelen ışın, haftanın durumunun yerine geçer
  const ray = rayLine(chain, g, selected, today);
  const say = iz && !note && selected !== current ? iz : note || ray || sized((short) => statusText(chain, selected, today, short), Math.min(width, COLUMN) - 48 - (width < 350 ? 18 : 32) - 12 - doneWidth);
  const long = kind === 'eight';
  const column = Math.min(width, COLUMN);
  // Üst satır öteki ekranlarla aynı yerde ve boydadır
  const sky = topRoom(insets.top);
  const top = BAR + (long ? 0 : guide.on ? 124 : 66);
  // Haftanın paneli ve altındaki ilk satırın ucu görünür ki sayfanın aşağı kaydığı belli olsun. Kısa ekranda yer zincirindir
  const foot = WEEK_BOX + (infinity ? 72 : height < 620 ? 14 : 44);
  const room = height - sky - Math.max(0, insets.bottom) - top - foot;
  const at = years.indexOf(year);
  // Tek yılı olan zincirde ok durmaz
  const turner = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {years.length > 1 && <IconButton icon="back" label={iki('Önceki yıl', 'Previous year')} disabled={at <= 0} onPress={() => turn(year - 1)} style={{ width: width < 375 ? 36 : 44 }} />}
      <Swap value={String(year)}>{(t) => <Txt kind="title" accessibilityRole="header" style={{ width: 74, textAlign: 'center', fontSize: 25, lineHeight: 34, color: color.own }}>{t}</Txt>}</Swap>
      {years.length > 1 && <IconButton icon="next" label={iki('Sonraki yıl', 'Next year')} disabled={at >= years.length - 1} onPress={() => turn(year + 1)} style={{ width: width < 375 ? 36 : 44 }} />}
    </View>
  );
  // Yıl ortada durur; yanına yazı sığmazsa düğme yalnızca simgedir
  const word = 62 * Math.min(scale, 1.12) + 24;
  const mid = long ? 74 + (years.length > 1 ? 2 * (width < 375 ? 36 : 44) : 0) : 150;
  const toEdit = () => router.push({ pathname: '/edit/[id]', params: { id: chain.id } });
  const edit =
    (width + mid) / 2 > width - EDGE - word ? (
      <Corner><IconButton icon="duzenle" label={iki('Zinciri düzenle', 'Edit the chain')} onPress={toEdit} /></Corner>
    ) : (
      <Button small title={iki('Düzenle', 'Edit')} look="outline" accessibilityLabel={iki('Zinciri düzenle', 'Edit the chain')} onPress={toEdit} style={{ paddingHorizontal: 11 }} />
    );

  /** Yılın sekizi: halkaya dokununca o hafta altta açılır */
  const eight = () => {
    if (near && !whole)
      return <LastStretch chain={chain} stops={near} tip={tip!} scale={Math.min(width / STRETCH.width, room / STRETCH.height, 1.35)} today={today} selected={selected} weeks={weeks} onSelect={pick} onTip={toTip} note={total.days ? `${days} ${chain.quit ? iki('direndin', 'resisted') : iki('oldu', 'done')}` : rule} shared={shared} marks={marks} />;
    const scale = Math.min((width - 8) / FIGURE.width, room / FIGURE.height, 1.35);
    const at = (y: number) => ({ position: 'absolute' as const, left: 100 * scale, width: 190 * scale, top: y * scale });
    const f = Math.min(1, scale * 1.05);
    const words = (y: number, big: string, small: string) => (
      <View pointerEvents="none" style={at(y)}>
        <Txt kind="title" numberOfLines={big.length > 26 ? 3 : 2} adjustsFontSizeToFit style={[{ textAlign: 'center' }, fit(big, 170 * scale, 23.5 * f, big.length > 26 ? 3 : 2)]}>{big}</Txt>
        <Txt kind="note" style={{ textAlign: 'center', fontSize: 14 * f, lineHeight: 20 * f }}>{small}</Txt>
      </View>
    );
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={pick} shared={shared} tip={tipWeek} marks={marks} />
        {words(112, chain.name, total.days ? `${days} ${chain.quit ? iki('direndin', 'resisted') : iki('oldu', 'done')}${withWhom && `\n${withWhom}`}` : withWhom || rule)}
        {guide.on ? (
          <View style={{ position: 'absolute', left: (scale < 0.76 ? 74 : 98) * scale, width: (scale < 0.76 ? 242 : 194) * scale, top: 443 * scale }}><EyeTip size={scale < 0.76 ? 12 : 14.5} tight={scale < 0.86} onClose={guide.close} /></View>
        ) : tip ? (
          <Press to={0.97} accessibilityRole="button" accessibilityLabel={iki(`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`, `At the end of the chain: ${tip.aim.ad}, ${aimLine(tip)}`)} onPress={toTip} style={[at(453), { minHeight: 64 }]}>
            <Txt kind="title" numberOfLines={3} style={[{ textAlign: 'center' }, tipFit(tip.aim.ad, 178 * scale, 23.5 * f)]}>{tip.aim.ad}</Txt>
            <Txt kind="note" style={{ textAlign: 'center', fontSize: 14 * f, lineHeight: 20 * f }}>{aimLine(tip)}</Txt>
          </Press>
        ) : words(452, low.big, low.small)}
      </View>
    );
  };
  /** Süreli zincirin çemberi */
  const circle = () => {
    const scale = Math.min((width - 16) / FIGURE.width, room / CROP.height, 1.35);
    return (
      <View>
        <Figure chain={chain} weeks={weeks} today={today} scale={scale} selected={selected} onSelect={pick} crop shared={shared} tip={tipWeek} marks={marks} />
        {kind === 'circle' && tip && (
          <Press to={0.97} accessibilityRole="button" accessibilityLabel={iki(`Zincirin ucunda: ${tip.aim.ad}, ${aimLine(tip)}`, `At the end of the chain: ${tip.aim.ad}, ${aimLine(tip)}`)} onPress={toTip} style={{ position: 'absolute', left: 138 * scale, width: 114 * scale, top: (290 - CROP.top) * scale, minHeight: 92 * scale, justifyContent: 'center' }}>
            <Txt kind="title" numberOfLines={3} style={[{ textAlign: 'center' }, tipFit(tip.aim.ad, 114 * scale, 21)]}>{tip.aim.ad}</Txt>
            <Txt kind="note" style={{ textAlign: 'center' }}>{aimLine(tip)}</Txt>
          </Press>
        )}
        {kind === 'circle' && !tip && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 133 * scale, width: 124 * scale, top: (294 - CROP.top) * scale }}>
            <Txt kind="title" numberOfLines={1} style={[{ textAlign: 'center' }, fit(iki(`${total.days} gün`, cogul(total.days, 'day')), 124 * scale, 29)]}>{iki(`${total.days} gün`, cogul(total.days, 'day'))}</Txt>
            {total.amount && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', fontSize: Math.min(14, 16 * scale), lineHeight: Math.min(20, 23 * scale) }}>{totalText(total)}</Txt>}
            {!!goal && <Txt kind="note" numberOfLines={1} style={{ textAlign: 'center', fontSize: Math.min(14, 16 * scale), lineHeight: Math.min(20, 23 * scale) }}>{iki(`hedef ${goal}`, `goal ${goal}`)}</Txt>}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ backgroundColor: color.white, paddingTop: sky, paddingBottom: Math.max(16, insets.bottom) }}>
      <View style={{ height: top, width: '100%', maxWidth: infinity ? undefined : COLUMN, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: BAR, paddingHorizontal: EDGE }}>
          <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }}>{long ? turner : <Txt kind="label">{range}</Txt>}</View>
          {onClose ? <Back label={iki('Bugüne dön', 'Back to today')} onPress={onClose} /> : <View />}
          {edit}
        </View>
        {!long && (
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 60, paddingHorizontal: EDGE }}>
            <View style={{ flex: 1 }}>
              <Txt kind="title" accessibilityRole="header" numberOfLines={1} style={fit(chain.name, column - EDGE * 2, 27)}>{chain.name}</Txt>
              <Txt kind="note" numberOfLines={1}>{`${withWhom ? `${withWhom}, ` : ''}${rule}, ${endOf(chain) <= current ? iki(`${formatDayIn(lastDayOf(chain))} bitti`, `ended ${formatDayIn(lastDayOf(chain))}`) : iki(`${formatDayIn(lastDayOf(chain))} bitiyor`, `ends ${formatDayIn(lastDayOf(chain))}`)}`}</Txt>
            </View>
          </View>
        )}
        {!long && guide.on && <View style={{ height: 58, justifyContent: 'center', paddingHorizontal: 24 }}><LineTip tight={width < 350} onClose={guide.close} /></View>}
      </View>
      <View style={{ height: room, alignItems: 'center', justifyContent: 'center' }}>
        <Enter key={`${chain.id}-${year}${near && !whole ? '-son' : ''}`} y={8}>
          {infinity ? (
            spread(Math.min((width - 48) / WIDE.width, room / WIDE.height, 1.9))
          ) : long ? (
            eight()
          ) : (
            circle()
          )}
        </Enter>
        {/* Son düzlük ile sekiz arasında gidip gelen düğme, ikisinde de aynı yerde */}
        {near && long && !infinity && <Button small look="text" title={whole ? iki('Yakından', 'Close up') : iki('Bütün yıl', 'Whole year')} onPress={() => { setPicked(null); setWhole(!whole); }} style={{ position: 'absolute', right: (width - column) / 2 + 16, bottom: 0 }} />}
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 8, width: '100%', maxWidth: COLUMN, alignSelf: 'center' }}>
        {/* Dar ekranda yedi gün kutuya küçülmeden sığsın */}
        <View style={hueOf(sister?.id)}>
        <Box style={{ paddingTop: 10, paddingBottom: 14, paddingHorizontal: width < 350 ? 7 : 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 6, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Swap value={selected === current ? iki('Bu hafta', 'This week') : formatWeek(selected)}>{(t) => <Txt kind="strong">{t}</Txt>}</Swap>
              <Swap value={say}>{(t) => <Txt kind="note" numberOfLines={scale > 1 || say === iz ? 2 : 1}>{t}</Txt>}</Swap>
              {!!iz && say !== iz && <Txt kind="note" numberOfLines={2}>{iz}</Txt>}
            </View>
            {can && selected !== current && <Button small look="outline" title={iki('Bu hafta', 'This week')} accessibilityLabel={iki('Bu haftaya dön', 'Back to this week')} onPress={() => turn(null)} />}
            {(can || (!chain.archived && isWaiting(chain, today))) && selected === current && off && !done && <OffWord kind={off} />}
            {can && selected === current && (!off || done) && <DoneButton chain={chain} done={done} work={workOf(sister)} onPress={() => mark(chain)} />}
          </View>
          <WeekStrip
            chain={chain}
            week={selected}
            today={today}
            size={36}
            onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
            onOff={chain.archived ? undefined : (day) => router.push({ pathname: '/off/[day]', params: { day: toISO(day) } })}
          />
        </Box>
        </View>
        <View style={{ marginTop: 4 }}><ChainLinks chain={chain} year={year} past={year !== now} week={selected} /></View>
      </View>
    </View>
  );
}

/** İki satıra sığmayan uzun ad küçülmek yerine üçüncü satıra iner */
const tipFit = (text: string, width: number, size: number) => {
  const two = fit(text, width, size, 2);
  return (two.fontSize as number) >= 14 ? two : { fontSize: 14, lineHeight: 17 };
};
