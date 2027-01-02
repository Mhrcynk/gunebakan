import { useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { bandsOf } from '@/lib/bands';
import { DAY, Day, daysShort, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, endOf, needsAll } from '@/lib/chains';
import { offOf } from '@/lib/workdays';
import { color, font } from '@/theme';
import { Burst } from './Burst';
import { Press } from './motion';
import { OffBand } from './OffBand';
import { LIT, Txt } from './ui';
import { iki } from '../../ortak/dil';

const NAME = 22;
const SPOT = 34;
/** Gün satırının boyu */
export const STRIP = NAME + SPOT;
/** Yapılan yanar, bugün açık bir halkadır, geçmiş ve gelecek ince halka, zincirin dışı küçük bir noktadır */
function Dot({ marked, now, off, need, out }: { marked: boolean; now: boolean; off: boolean; /** Halka için bu gün de gerek */ need: boolean; out: boolean }) {
  if (out) return <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: color.template }} />;
  const size = now ? 18 : 15;
  if (marked) return <View style={[LIT, { width: size, height: size, borderRadius: size / 2 }]} />;
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: now ? 3 : 2, borderColor: now ? color.ink : need ? color.own : off ? color.template : color.faint }} />;
}

type Props = { chain: Chain; week: Day; today: Day; /** Dokunulabilen zincir. Yoksa yalnızca bakılır */ onToggle?: (day: Day, marked: boolean) => void; /** Tatil ya da izin gününe dokunuldu */ onOff?: (day: Day) => void; /** Arkadaşın satırı: gün adları yazmaz, dokunulmaz */ plain?: boolean };

/** Haftanın yedi günü. Geçmiş ve bugünkü güne dokununca işaretlenir */
export function WeekStrip({ chain, week, today, onToggle, onOff, plain }: Props) {
  const still = useReducedMotion();
  const [wide, setWide] = useState(0);
  const cell = wide / 7;
  // Ekrandayken işaretlenen günden ışık sıçrar
  const marks = Array.from({ length: 7 }, (_, i) => !!chain.days[toISO(week + i * DAY)]);
  const key = marks.map(Number).join('');
  const [was, setWas] = useState({ week, key });
  const [spark, setSpark] = useState<{ i: number; n: number } | null>(null);
  if (was.key !== key || was.week !== week) {
    const i = was.week === week ? marks.findIndex((m, k) => m && was.key[k] === '0') : -1;
    setWas({ week, key });
    setSpark(i < 0 || still ? null : { i, n: (spark?.n ?? 0) + 1 });
  }
  // Kalan günlerin hepsi gerekiyorsa halkaları belirginleşir. Arkadaşın satırında gösterilmez
  const all = !plain && needsAll(chain, week, today);
  const top = plain ? 0 : NAME;
  return (
    <View accessibilityRole="none" onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', height: top + SPOT }}>
      {wide > 0 && bandsOf(chain, week).map((b) => <OffBand key={`s${b.i}`} band={b} left={b.i * cell + 2} width={b.n * cell - 4} top={top + SPOT / 2 - 13} height={26} />)}
      {spark && wide > 0 && <Burst key={spark.n} cx={cell * (spark.i + 0.5)} cy={top + SPOT / 2} r={11} />}
      {daysShort().map((name, i) => {
        const day = week + i * DAY;
        const marked = marks[i];
        const now = day === today;
        const out = !marked && (day < toDay(chain.start) || day >= endOf(chain));
        const off = day > today || out;
        const no = marked || day >= endOf(chain) ? null : offOf(chain, day);
        const word = !plain && (
          <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ textAlign: 'center', fontFamily: now ? font.bold : font.regular, fontSize: cell < 44 ? 13.5 : 14.5, lineHeight: NAME, color: now ? color.ink : color.mute }}>{name}</Txt>
        );
        const flex = { flex: 1, minWidth: 0 } as const;
        // Hafta sonunun yeri boş durur ki günler öteki zincirlerle alt alta gelsin
        if (no === 'hafta') return <View key={name} style={flex} />;
        if (no) return <Press key={name} to={0.94} disabled={!onOff} accessibilityRole={onOff ? 'button' : 'text'} accessibilityLabel={`${chain.name}, ${formatDayLong(day)}, ${no === 'izin' ? iki('izinlisin', 'day off') : iki('resmi tatil', 'public holiday')}`} onPress={() => onOff?.(day)} style={[flex, { height: top + SPOT }]}>{word}</Press>;
        return (
          <Press
            key={name}
            to={0.88}
            disabled={off || !onToggle}
            onPress={() => onToggle?.(day, marked)}
            accessibilityRole={onToggle ? 'checkbox' : 'text'}
            accessibilityState={{ checked: marked, disabled: off }}
            accessibilityLabel={`${chain.name}, ${formatDayLong(day)}${now ? iki(', bugün', ', today') : out ? iki(', zincirde değil', ', not in the chain') : day > today ? iki(', henüz gelmedi', ', not here yet') : ''}${plain ? (marked ? iki(', işaretli', ', marked') : iki(', boş', ', empty')) : ''}`}
            style={flex}
          >
            {word}
            <View style={{ height: SPOT, alignItems: 'center', justifyContent: 'center' }}><Dot marked={marked} now={now} off={off} need={all && day > today && !marked} out={out} /></View>
          </Press>
        );
      })}
    </View>
  );
}
