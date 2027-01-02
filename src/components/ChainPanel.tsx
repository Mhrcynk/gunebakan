import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

import { Aura } from './Aura';
import { ChainLinks } from './ChainLinks';
import { DoneButton, workOf } from './DoneButton';
import { Figure, WIDE } from './Figure';
import { Back, BAR, EDGE, topRoom } from './Head';
import { LastStretch } from './LastStretch';
import { Enter, Swap } from './motion';
import { OffWord } from './OffBand';
import { Ring } from './Ring';
import { gridOf, RingGrid } from './RingGrid';
import { LineTip, useChainTip } from './Tips';
import { Button, fit, IconButton, sized, Txt } from './ui';
import { WeekStrip } from './WeekStrip';
import { aimLine, aimState, aimWeek } from '@/lib/aim';
import { chainYear, Day, formatDayIn, formatWeek, mondayOf, toISO, WEEK } from '@/lib/calendar';
import { aheadOf, askedIn, Chain, closedCount, countIn, durationName, endOf, goalOf, goalText, isLive, isWaiting, lastDayOf, livedIn, nextIn, pagesOf, ringsOf, statusText, totalOf, totalText, warmWeek, yearAt, yearNameOf, yearsOf } from '@/lib/chains';
import { STRETCH, stretchOf } from '@/lib/lastStretch';
import { markIn, marksOf } from '@/lib/marks';
import { sisterOf } from '@/lib/sisters';
import { COLUMN } from '@/lib/stage';
import { isWork, offOf, worksIn } from '@/lib/workdays';
import { rayLine, sharedWeeks, weeksWith } from '@/lib/together';
import { useStore } from '@/state/store';
import { useMark } from '@/state/useMark';
import { color, font } from '@/theme';
import { cogul, iki, kucult } from '../../ortak/dil';

/** Kapalıyken görünen satır: geçen haftalar ve sıradaki birkaç hafta */
const ROWS = 4;

/** Zincirin içi: haftaları halka halka dizili zincir, altında seçilen haftanın günleri ve bugünün düğmesi. Yan çevrilen telefonda yalnızca yılın sekizi */
type Props = { chain: Chain; width: number; height: number; insets: EdgeInsets; /** Yan çevrilmiş telefon: yalnızca şekil */ bare?: boolean; onClose?: () => void };
export function ChainPanel({ chain, width, height, insets, bare, onClose }: Props) {
  const { state, today, dispatch, markDay, cloud, together } = useStore();
  const mark = useMark();
  /** Bağlı yan uygulama: düğme oradaki işi açar */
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
  // Gün sayısı sonradan değiştiyse eski yılın sayfasında o yılınki yazar
  const asked = year === now ? chain.goal : askedIn(chain, own[own.length - 1] ?? weeks[0]);
  const rule = goalText(asked, year === now ? isWork(chain, today) : worksIn(chain, own[own.length - 1] ?? weeks[0]));
  const off = offOf(chain, today);
  const days = iki(`${total.days} gün${total.amount ? `, ${totalText(total)}` : ''}`, `${cogul(total.days, 'day')}${total.amount ? `, ${totalText(total)}` : ''}`);
  const closed = closedCount(chain, year, current + WEEK);
  const name = chain.weeks ? '' : yearNameOf(state.chains, year);
  // Yıl sonu hesabı yalnızca süren yılda anlamlı
  const ahead = !chain.archived && endOf(chain) > current ? aheadOf(chain, today) : null;
  const goal = ahead && (chain.weeks || ahead.year === year) ? totalText(ahead.total) : null;
  // Süren yılda bu hafta da sayılır
  const left = !chain.archived && weeks.includes(current) ? weeks.length - weeks.indexOf(current) : 0;

  // Arkadaşlar, birlikte yürünen ilk haftanın yılından başlayarak yazar
  const group = weeksWith(chain, together.withOthers(chain), weeks);
  const friend = group?.mates.length === 1 ? group.mates[0] : null;
  const shared = group ? sharedWeeks(chain, group, today) : undefined;
  const withWhom = friend ? iki(`${friend.ad} ile`, `With ${friend.ad}`) : group ? iki(`${group.mates.length + 1} kişi birlikte`, `${group.mates.length + 1} people together`) : '';

  // Zincirin ucu süren yılda ve ucun düştüğü yılda gösterilir
  const tip = chain.weeks || (!chain.archived && year === now) || year === aimYear ? aim : null;
  const tipWeek = tip ? aimAt : null;
  const guide = useChainTip();
  // Uca az kalınca zincirin yerine son halkalar. "Bütün yıl" zinciri geri açar
  const near = still && !guide.on && year === now ? stretchOf(tip, tipWeek, current) : null;
  const [whole, setWhole] = useState(false);
  const toTip = () => router.push({ pathname: '/aim/[id]', params: { id: chain.id } });
  const did = chain.quit ? iki('direndin', 'resisted') : iki('yaptın', 'done');

  if (bare) {
    const k = Math.min((width - insets.left - insets.right) / WIDE.width, height / WIDE.height);
    const eye = (left: number, big: string, small: string) => (
      <View pointerEvents="none" style={{ position: 'absolute', left: left * k, width: 220 * k, top: 150 * k }}>
        <Txt kind="title" numberOfLines={2} style={[{ textAlign: 'center' }, fit(big, 220 * k, 29, 2)]}>{big}</Txt>
        <Txt kind="note" style={{ textAlign: 'center' }}>{small}</Txt>
      </View>
    );
    return (
      <View style={{ flex: 1, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' }}>
        <View>
          <Figure chain={chain} weeks={weeks} today={today} scale={k} wide shared={shared} tip={tipWeek} marks={marks} />
          <Txt kind="title" style={{ position: 'absolute', top: 18 * k, left: 0, right: 0, textAlign: 'center' }}>{chain.weeks ? durationName(chain.weeks) : year}</Txt>
          {eye(95, chain.name, total.days ? `${days} ${did}` : rule)}
          {eye(529, tip ? tip.aim.ad : name || iki(`${closed} halka`, cogul(closed, 'ring')), tip ? aimLine(tip) : name ? iki(`${closed} halka kapandı`, `${cogul(closed, 'ring')} closed`) : iki('kapandı', 'closed'))}
        </View>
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
  const lane = Math.min(width, onClose ? 560 : 760);
  const room = lane - EDGE * 2;
  // Arkadaştan gelen ışın, haftanın durumunun yerine geçer
  const ray = rayLine(chain, g, selected, today);
  const say = iz && !note && selected !== current ? iz : note || ray || sized((short) => statusText(chain, selected, today, short), room - 110);

  // Zincirin görünen yeri: bu haftanın satırı en altta, üstünde üç satır geçmiş. Gerisi "Bütün yıl" ile açılır
  const { cols } = gridOf(room, weeks.length);
  const rows = Math.ceil(weeks.length / cols);
  const row = Math.max(0, Math.floor(weeks.indexOf(selected) / cols));
  const base = Math.max(0, Math.floor(weeks.indexOf(home) / cols));
  const from = whole || rows <= ROWS ? 0 : Math.max(0, Math.min(rows - ROWS, base - (ROWS - 1)));
  const shownRows = whole || rows <= ROWS ? rows : ROWS;
  const part = weeks.slice(from * cols, (from + shownRows) * cols);
  // Seçilen hafta kapalı kısımda kaldıysa bu haftaya dönülür
  const inside = row >= from && row < from + shownRows;
  const week = inside ? selected : home;
  const at = years.indexOf(year);
  const head = iki(`${closed} halka kapandı${total.days ? `, ${days} ${did}` : ''}`, `${cogul(closed, 'ring')} closed${total.days ? `, ${days} ${did}` : ''}`);
  const end = chain.weeks ? (endOf(chain) <= current ? iki(`${formatDayIn(lastDayOf(chain))} bitti`, `ended ${formatDayIn(lastDayOf(chain))}`) : iki(`${formatDayIn(lastDayOf(chain))} biter`, `ends ${formatDayIn(lastDayOf(chain))}`)) : '';
  const facts = [withWhom, `${withWhom ? kucult(rule[0]) + rule.slice(1) : rule}${end && `, ${end}`}`, name && iki(`${year}, ${name}`, `${year}, ${name}`)].filter(Boolean);
  const under = weeks[0] > current ? iki(`İlk halkan ${formatDayIn(weeks[0])}`, `Your first ring starts ${formatDayIn(weeks[0])}`) : goal ? iki(`Her halkayı kapatırsan ${goal}`, `${goal} if you close every ring`) : left ? iki(`${left} hafta daha var`, `${cogul(left, 'week')} to go`) : '';
  const stretch = near && !whole;
  return (
    <View style={{ paddingTop: topRoom(insets.top), paddingBottom: 24 }}>
      <Aura id={`zincir-${chain.id}`} top={topRoom(insets.top) + 330} power={0.22 + 0.25 * (closed / Math.max(1, weeks.length))} />
      <View style={{ width: lane, alignSelf: 'center', paddingHorizontal: EDGE }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: BAR }}>
          {onClose ? <Back label={iki('Bugüne dön', 'Back to today')} onPress={onClose} /> : <View />}
          <Button small title={iki('Düzenle', 'Edit')} look="text" accessibilityLabel={iki('Zinciri düzenle', 'Edit the chain')} onPress={() => router.push({ pathname: '/edit/[id]', params: { id: chain.id } })} style={{ backgroundColor: color.template, paddingHorizontal: 17 }} tint={color.ink} />
        </View>
        <Txt kind="display" accessibilityRole="header" numberOfLines={2} style={[{ marginTop: 2 }, fit(chain.name, room, 38, chain.name.length > 20 ? 2 : 1)]}>{chain.name}</Txt>
        <Txt style={{ color: color.mute }}>{head}</Txt>
        <Txt kind="note">{facts.join(', ')}</Txt>
        {years.length > 1 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -14, marginTop: 4 }}>
            <IconButton icon="back" label={iki('Önceki yıl', 'Previous year')} disabled={at <= 0} onPress={() => turn(year - 1)} style={{ width: 44 }} />
            <Swap value={String(year)}>{(t) => <Txt kind="strong" style={{ width: 54, textAlign: 'center' }}>{t}</Txt>}</Swap>
            <IconButton icon="next" label={iki('Sonraki yıl', 'Next year')} disabled={at >= years.length - 1} onPress={() => turn(year + 1)} style={{ width: 44 }} />
          </View>
        )}
        {guide.on && <View style={{ marginTop: 12 }}><LineTip onClose={guide.close} /></View>}
        <Enter key={`${chain.id}-${year}${stretch ? '-son' : ''}`} y={8} style={{ marginTop: 18 }}>
          {stretch ? (
            <View style={{ alignItems: 'center', marginHorizontal: -EDGE }}>
              <LastStretch chain={chain} stops={near} tip={tip!} scale={Math.min(lane / STRETCH.width, (height - 250) / STRETCH.height, 1.25)} today={today} selected={selected} weeks={weeks} onSelect={pick} onTip={toTip} note={total.days ? `${days} ${did}` : rule} shared={shared} marks={marks} />
            </View>
          ) : weeks.length === 1 ? (
            <View style={{ alignItems: 'center', paddingVertical: 14 }}><Ring rays size={250} n={countIn(chain, weeks[0])} goal={goalOf(chain, weeks[0])} next={nextIn(chain, weeks[0], today)} /></View>
          ) : (
            <RingGrid chain={chain} weeks={part} today={today} width={room} edge={EDGE} selected={week} onSelect={pick} shared={shared} tip={tipWeek} marks={marks} before={from > 0} after={from + shownRows < rows} />
          )}
        </Enter>
        {(rows > ROWS || near || !!under) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, marginTop: 4, gap: 12 }}>
            <Txt kind="note" numberOfLines={2} style={{ flex: 1 }}>{under}</Txt>
            {(rows > ROWS || !!near) && <Button small look="text" title={near ? (whole ? iki('Son halkalar', 'Last rings') : iki('Bütün yıl', 'Whole year')) : whole ? iki('Son haftalar', 'Recent weeks') : iki('Bütün yıl', 'Whole year')} onPress={() => { setPicked(null); setWhole(!whole); }} style={{ marginRight: -8 }} tint={color.own} />}
          </View>
        )}
        <View style={{ width: '100%', maxWidth: COLUMN, alignSelf: 'center', marginTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Swap value={week === current ? iki('Bu hafta', 'This week') : formatWeek(week)}>{(t) => <Txt kind="strong">{t}</Txt>}</Swap>
              <Swap value={say}>{(t) => <Txt kind="note" numberOfLines={2} style={t === ray || t === note ? { fontFamily: font.heavy, color: color.own } : undefined}>{t}</Txt>}</Swap>
              {!!iz && say !== iz && <Txt kind="note" numberOfLines={2}>{iz}</Txt>}
            </View>
            {can && week !== current && <Button small look="outline" title={iki('Bu hafta', 'This week')} accessibilityLabel={iki('Bu haftaya dön', 'Back to this week')} onPress={() => turn(null)} />}
          </View>
          <View style={{ marginHorizontal: -10, marginTop: 8, marginBottom: 12 }}>
            <WeekStrip
              chain={chain}
              week={week}
              today={today}
              onToggle={chain.archived ? undefined : (day, marked) => (marked ? dispatch({ type: 'mark', id: chain.id, day: toISO(day), mark: null }) : markDay(chain.id, 1, day))}
              onOff={chain.archived ? undefined : (day) => router.push({ pathname: '/off/[day]', params: { day: toISO(day) } })}
            />
          </View>
          {(can || (!chain.archived && isWaiting(chain, today))) && off && !done ? <OffWord big kind={off} /> : can && <DoneButton big chain={chain} done={done} work={workOf(sister)} onPress={() => mark(chain)} />}
          <View style={{ marginTop: 20 }}><ChainLinks chain={chain} year={year} past={year !== now} week={week} /></View>
        </View>
      </View>
    </View>
  );
}
