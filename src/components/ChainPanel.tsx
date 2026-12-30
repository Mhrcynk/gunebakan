import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

import { CROP, Figure, FIGURE, WIDE } from './Figure';
import { Enter, Press, Swap } from './motion';
import { Button, fit, IconButton, Line, LineName, Txt } from './ui';
import { Avatar } from './Avatar';
import { EmptySeat } from './Duo';
import { GroupRing } from './GroupRing';
import { EyeTip, LineTip, useChainTip } from './Tips';
import { WeekStrip } from './WeekStrip';
import { aimLine, aimState, aimWeek } from '@/lib/aim';
import { DAY, Day, formatDay, formatRangeShort, formatWeek, mondayOf, toDay, toISO, WEEK } from '@/lib/calendar';
import { aheadOf, Chain, closedCount, doneToday, durationName, endOf, isLive, isWaiting, lastDayOf, pagesOf, ringsOf, statusText, totalOf, totalText, warmWeek, yearAt } from '@/lib/chains';
import { layoutFor } from '@/lib/layout';
import { openSister } from '@/lib/openSister';
import { sisterOf } from '@/lib/sisters';
import { freeChains, friendLine, groupLine, partsOf, seatsOf, sharedWeeks, startsLine } from '@/lib/together';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { COLUMN } from '@/lib/stage';
import { color, font } from '@/theme';

/** Zincirin içi. PDF'teki sayfa: yılın bütün halkaları, gözlerin içinde ne yaptığı ve yılın adı. Yan çevrilince sonsuzluk olur. Süreli zincirde çember. */
type Props = { chain: Chain; width: number; height: number; insets: EdgeInsets; /** Yan çevrilmiş telefon: yalnızca şekil */ bare?: boolean; onClose?: () => void };
export function ChainPanel({ chain, width, height, insets, bare, onClose }: Props) {
  const { today, dispatch, markDay, cloud, together } = useStore();
  const mark = useMark();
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
  // Tek arkadaşın haftası açık yazılır, kalabalık grubun halkası tek satırda durur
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
  // Yan uygulamaya bağlıysa halkaya dokununca o hafta orada ne yapıldığı yazar
  const link = sisterOf(cloud.sisters, chain.id, toISO(selected));
  const long = kind === 'eight';
  const column = Math.min(width, COLUMN);
  const top = long ? 52 : guide.on ? 176 : 118;
  // Kısa ekranda arkadaşın haftası tek satıra sığar ki yılın şekli küçülmesin
  const tight = height - insets.top - insets.bottom < 740;
  const waiting = !group && !!together.groupOf(chain);
  const foot = 164 + (friend ? (tight ? 46 : 102) : group ? 54 : waiting ? 46 : 0);
  const toFriend = () => router.push({ pathname: '/together/[id]', params: { id: chain.id } });
  // Başka bağ yoksa çağırma bağlantısı alttaki satırda durur. Dar ekranda Düzenle'nin içindedir
  const canInvite = !group && !chain.ortak?.kod && cloud.status !== 'none' && freeChains([chain], today).length > 0;
  const room = height - insets.top - Math.max(8, insets.bottom) - top - foot;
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
    <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top, paddingBottom: Math.max(8, insets.bottom) }}>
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
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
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
      <View style={{ height: foot, borderTopWidth: infinity ? 0 : 3, borderColor: color.ink, width: '100%', maxWidth: infinity ? COLUMN : undefined, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: 24, paddingTop: 10, width: '100%', maxWidth: COLUMN, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 6, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Swap value={formatWeek(selected)}>{(t) => <Txt kind="label" style={{ fontSize: 15.5, lineHeight: 22 }}>{t}</Txt>}</Swap>
              <Swap value={note || statusText(chain, selected, today)}>{(t) => <Txt kind="note" numberOfLines={1}>{t}</Txt>}</Swap>
            </View>
            {can && <Button small icon={done ? 'check' : undefined} title={done ? (width < 350 ? 'Tamam' : 'Bugün tamam') : doneToday(chain)} look={done ? 'outline' : 'solid'} onPress={() => mark(chain)} style={width < 360 && { paddingHorizontal: 10 }} />}
          </View>
          {friend && !tight && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: 28, marginBottom: 4 }}>
              <Avatar pic={together.me.resim} size={26} />
              <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.heavy, fontSize: 15 }}>{together.me.ad}</Txt>
            </View>
          )}
          <WeekStrip
            chain={chain}
            week={selected}
            today={today}
            size={36}
            onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
          />
          {friend && (
            <Press to={0.985} accessibilityRole="button" accessibilityLabel={`${friend.ad}: ${friendLine(friend.chain, selected, selected === current ? today : selected + 6 * DAY)}. Birlikte ekranını aç`} onPress={toFriend} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: tight ? 44 : 34, marginTop: tight ? 2 : 6 }}>
              <Avatar pic={friend.resim} size={26} />
              <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.heavy, fontSize: 15 }}>{friend.ad}</Txt>
              {tight ? <View style={{ width: Math.min(160, width * 0.42) }}><WeekStrip plain chain={friend.chain} week={selected} today={today} size={19} /></View> : <Txt kind="note" numberOfLines={1}>{selected >= friend.since && selected <= current ? statusText(friend.chain, selected, today) : ''}</Txt>}
            </Press>
          )}
          {friend && !tight && <WeekStrip plain chain={friend.chain} week={selected} today={today} size={34} />}
          {group && !friend && (() => {
            const parts = partsOf(chain, together.me, group, selected, today);
            const line = selected >= current && startsLine(chain, group, selected) ? startsLine(chain, group, selected) : parts.length > 1 || selected === current ? groupLine(parts, selected < current ? null : today) : 'o hafta birlikte değildiniz';
            return (
              <Press to={0.985} accessibilityRole="button" accessibilityLabel={`${group.mates.length + 1} kişi birlikte: ${line}. Birlikte ekranını aç`} onPress={toFriend} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, marginTop: 4 }}>
                <GroupRing r={18} slices={seatsOf(chain, together.me, group, selected, today)} />
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 15, lineHeight: 21 }}>{group.mates.length + 1} kişi birlikte</Txt>
                  <Txt kind="note" numberOfLines={1}>{line}</Txt>
                </View>
                <View style={{ flexDirection: 'row' }}>{group.mates.slice(0, 5).map((m, i) => <View key={m.uid} style={{ marginLeft: i ? -9 : 0, borderRadius: 20, borderWidth: 2, borderColor: color.white }}><Avatar pic={m.resim} size={28} /></View>)}</View>
              </Press>
            );
          })()}
          {waiting && (
            <Press to={0.985} accessibilityRole="button" onPress={toFriend} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: 44, marginTop: 2 }}>
              <EmptySeat size={34} />
              <Txt style={{ flex: 1, fontFamily: font.heavy, fontSize: 15 }}>Arkadaşın bekleniyor</Txt>
              <Txt style={{ fontFamily: font.heavy, fontSize: 15 }}>{'Çağrı\u00A0›'}</Txt>
            </Press>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4, minHeight: 22 }}>
          {canInvite && !(width < 375 && (link || pages.length > 0)) && (
            <Press accessibilityRole="button" accessibilityLabel="Arkadaşla yap" hitSlop={{ top: 10, bottom: 14, left: 12, right: 12 }} onPress={toFriend}>
              <Tag icon="kisiler" title="Arkadaşla yap" />
            </Press>
          )}
          {pages.length > 0 && (
            <Press accessibilityRole="button" accessibilityLabel={`${chain.name} defterini aç`} hitSlop={{ top: 10, bottom: 14, left: 12, right: 20 }} onPress={() => router.push({ pathname: '/book', params: { id: chain.id, year: String(year) } })}>
              <Tag icon="kitap" title="Defter" />
            </Press>
          )}
          {link && (
            <Press accessibilityRole="link" accessibilityLabel={`${link.sister.name} uygulamasını aç`} hitSlop={{ top: 10, bottom: 14, left: 8, right: 20 }} onPress={() => openSister(link.sister)}>
              <Tag icon="uygulamalar" title={link.week && !pages.length ? `${link.sister.name}, ${link.week.split(',')[0]}` : link.sister.name} />
            </Press>
          )}
          </View>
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

/** Alt satırdaki kısa yol: simge ve adı */
const Tag = ({ icon, title }: { icon: LineName; title: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
    <Line name={icon} size={20} />
    <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 15, lineHeight: 22 }}>{title.replace(/ /g, '\u00A0')}</Txt>
  </View>
);
