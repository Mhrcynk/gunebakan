import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { AimState, aimLine, doneList, doneNote, firstCounted } from '@/lib/aim';
import { formatDayLong, mondayOf } from '@/lib/calendar';
import { Chain, countIn, goalOf, nextIn } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { Group, seatsOf } from '@/lib/together';
import { whyNot } from '@/state/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Box } from './Box';
import { GroupShape } from './GroupRing';
import { Press } from './motion';
import { RingShape } from './Ring';
import { Row } from './Row';
import { Screen } from './Screen';
import { Chevron, PageHead } from './Head';
import { Button, Card, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Zincirin ucunu gösteren üç ışın. dir: ışınların baktığı yön, derece, 0 yukarı */
export function Tip({ cx, cy, r, dir = 0, width = 3 }: { cx: number; cy: number; r: number; dir?: number; width?: number }) {
  const ray = (a: number) => {
    const t = ((a + dir) * Math.PI) / 180;
    return `M${(cx + r * Math.sin(t)).toFixed(1)} ${(cy - r * Math.cos(t)).toFixed(1)}L${(cx + r * 1.3 * Math.sin(t)).toFixed(1)} ${(cy - r * 1.3 * Math.cos(t)).toFixed(1)}`;
  };
  return <Path d={[-38, 0, 38].map(ray).join('')} fill="none" stroke={color.ink} strokeWidth={width} strokeLinecap="round" />;
}

type RingsProps = { width: number; n: number; done?: number; chain: Chain; g: Group | null; /** Süren haftanın halkası da çizilsin */ live?: boolean };
/** Hedefe giden halkalar: kapananlar boyalı, sıradaki bu haftanın hâliyle, sonuncusu ışınlı. Çoksa alt satıra iner */
export function AimRings({ width, n, done = 0, chain, g, live }: RingsProps) {
  const { today, together } = useStore();
  const cols = Math.min(n, n <= 8 ? 8 : n <= 24 ? 8 : 13);
  const rows = Math.ceil(n / cols);
  const step = Math.min(92, width / cols);
  const r = Math.min(17, step * 0.36);
  const tall = r * 2 + 14;
  const top = r * 0.5 + 6;
  const left = (width - step * cols) / 2;
  const week = mondayOf(today);
  // Bu haftanın halkası kapandıysa zaten sayılmıştır, sıradaki boş durur
  const now = live && firstCounted(chain, g, today) === week;
  const friends = !!g?.mates.length;
  const shape = (i: number, cx: number, cy: number) => {
    const closed = i < done;
    const going = i === done && now;
    if (friends) {
      const seats = seatsOf(chain, together.me, g!, week, today);
      return <GroupShape cx={cx} cy={cy} r={r} seed={i + 3} slices={closed ? seats.map(() => ({ q: 1 })) : going ? seats : seats.map(() => ({ q: 0 }))} />;
    }
    const goal = going ? goalOf(chain, week) : chain.goal;
    return <RingShape cx={cx} cy={cy} r={r} bare seed={i + 3} goal={goal} n={closed ? goal : going ? countIn(chain, week) : 0} next={going && nextIn(chain, week, today)} />;
  };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={iki(`${n} halkadan ${done} tanesi kapandı`, `${done} of ${n} rings closed`)}>
      <Svg width={width} height={top + tall * rows}>
        {Array.from({ length: rows }, (_, k) => {
          const last = Math.min(n, (k + 1) * cols) - k * cols - 1;
          return last > 0 ? <Path key={k} d={`M${left + step * 0.5} ${top + r + 2 + tall * k}H${left + step * (last + 0.5)}`} stroke={color.ink} strokeWidth={3} /> : null;
        })}
        {Array.from({ length: n }, (_, i) => {
          const cx = left + step * ((i % cols) + 0.5);
          const cy = top + r + 2 + tall * Math.floor(i / cols);
          return <G key={i}>{shape(i, cx, cy)}{i === n - 1 && <Tip cx={cx} cy={cy} r={r + 5} width={r < 14 ? 2.2 : 3} />}</G>;
        })}
      </Svg>
    </View>
  );
}

/** Zincirin ucundaki, kum kartta: ne kaldığı, günü geldiyse iki düğme */
export function AimCard({ chain, g, s }: { chain: Chain; g: Group | null; s: AimState }) {
  const { today, together } = useStore();
  const { width } = useStage();
  const [error, setError] = useState('');
  const { aim, kind } = s;
  const many = !!g?.mates.length;
  const to = (pathname: '/aim-write/[id]' | '/aim-day/[id]') => () => router.push({ pathname, params: { id: chain.id } });
  const did = () => {
    setError('');
    together.didAim(chain, aim, aim.gun!).catch((e) => setError(whyNot(e)));
  };
  const due = kind === 'today' || kind === 'past';
  const head = kind === 'going' ? aimLine(s) : kind === 'ready' ? iki('Zamanı geldi', 'It’s time') : kind === 'today' ? iki(`Bugün, ${formatDayLong(today)}`, `Today, ${formatDayLong(today)}`) : formatDayLong(s.day!);
  return (
    <Card style={{ paddingVertical: 16 }}>
      <Txt kind="note" style={{ color: color.ink }}>{head}</Txt>
      <Txt style={{ fontFamily: font.heavy, fontSize: 22, lineHeight: 28, marginTop: 1 }}>{aim.ad}</Txt>
      {kind === 'going' && <View style={{ marginTop: 10 }}><AimRings live width={Math.min(width, 430) - 88} n={aim.n} done={s.done} chain={chain} g={g} /></View>}
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 8 }}>{error}</Txt>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
        {due && <Button small title={many ? iki('Yaptık', 'We did it') : iki('Yaptım', 'I did it')} onPress={did} style={{ flexGrow: 1 }} />}
        {kind === 'ready' && <Button small title={iki('Gününü seç', 'Pick your day')} onPress={to('/aim-day/[id]')} style={{ flexGrow: 1 }} />}
        {!!s.day && <Button small look="outline" title={due ? iki('Başka gün', 'Another day') : iki('Günü değiştir', 'Change the day')} onPress={to('/aim-day/[id]')} style={{ flexGrow: 1 }} />}
        {kind === 'going' && <Button small look="outline" title={iki('Düzenle', 'Edit')} accessibilityLabel={iki(`${aim.ad}: düzenle`, `${aim.ad}: edit`)} onPress={to('/aim-write/[id]')} />}
        {!due && kind !== 'going' && <Button small look="text" title={iki('Düzenle', 'Edit')} accessibilityLabel={iki(`${aim.ad}: düzenle`, `${aim.ad}: edit`)} onPress={to('/aim-write/[id]')} />}
      </View>
    </Card>
  );
}

/** Birlikte ekranındaki satır: hedefin adı, kalanı ve halkaları */
export function AimRow({ chain, g, s, onPress }: { chain: Chain; g: Group; s: AimState; onPress: () => void }) {
  const { width } = useStage();
  return (
    <Press to={0.985} accessibilityRole="button" accessibilityLabel={iki(`Zincirin ucunda: ${s.aim.ad}, ${aimLine(s)}`, `At the end of the chain: ${s.aim.ad}, ${aimLine(s)}`)} onPress={onPress} style={{ paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, borderColor: color.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt numberOfLines={2} style={{ flex: 1, fontFamily: font.heavy, fontSize: 16 }}>{s.aim.ad}</Txt>
        <Txt kind="note">{aimLine(s)}</Txt>
        <Chevron />
      </View>
      {s.kind === 'going' && <View style={{ marginTop: 2 }}><AimRings live width={Math.min(width, 430) - 82} n={s.aim.n} done={s.done} chain={chain} g={g} /></View>}
    </Press>
  );
}

/** Ucunda olup yapılanlar */
export function DoneList({ chain, many }: { chain: Chain; many?: boolean }) {
  const { today } = useStore();
  const list = doneList(chain);
  if (!list.length) return null;
  return (
    <View style={{ marginTop: 22 }}>
      <Txt kind="label">{many ? iki('Birlikte yaptıklarınız', 'What you did together') : iki('Yaptıkların', 'What you did')}</Txt>
      <Box rows>{list.map((d) => <Row key={d.id} oneLine icon="uc" title={d.ad} note={doneNote(d, today)} />)}</Box>
    </View>
  );
}

/** Ortak kayıt daha gelmedi */
export const Waiting = ({ onBack }: { onBack: () => void }) => (
  <Screen>
    <PageHead title={iki('Zincirin ucunda', 'At the end of the chain')} onBack={onBack} />
    <Txt accessibilityLiveRegion="polite">{iki('Ortak kaydınız geliyor…', 'Your shared record is loading…')}</Txt>
    <Txt kind="note" style={{ marginTop: 6 }}>{iki('Gelmezse internetini kontrol et.', 'If it doesn’t come, check your internet.')}</Txt>
  </Screen>
);
