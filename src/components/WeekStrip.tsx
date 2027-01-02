import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { bandsOf } from '@/lib/bands';
import { DAY, Day, dateOf, daysShort, formatDayLong, toDay, toISO } from '@/lib/calendar';
import { Chain, needsAll } from '@/lib/chains';
import { scribble } from '@/lib/pencil';
import { offOf } from '@/lib/workdays';
import { color, font } from '@/theme';
import { Press } from './motion';
import { OffBand } from './OffBand';
import { iki } from '../../ortak/dil';

type Props = { chain: Chain; week: Day; today: Day; size?: number; onToggle?: (day: Day, marked: boolean) => void; /** Tatil ya da izin gününe dokunuldu */ onOff?: (day: Day) => void; /** Arkadaşın satırı: gün adları yazmaz, dokunulmaz */ plain?: boolean };

/** Haftanın yedi günü, adı ve tarihiyle */
export function WeekStrip({ chain, week, today, size = 40, onToggle, onOff, plain }: Props) {
  // Şeridin eni günlerin aralığından bulunur
  const [wide, setWide] = useState(0);
  const step = (wide - size) / 6;
  // Kalan günlerin hepsi gerekiyorsa yuvarlakları belirginleşir. Arkadaşın satırında gösterilmez
  const all = !plain && needsAll(chain, week, today);
  return (
    <View onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {wide > 0 && bandsOf(chain, week).map((b) => <OffBand key={`s${b.i}`} band={b} left={b.i * step} width={(b.n - 1) * step + size} top={21 + size / 2 - 15} height={30} />)}
      {daysShort().map((name, i) => {
        const day = week + i * DAY;
        const marked = !!chain.days[toISO(day)];
        const off = day > today || day < toDay(chain.start);
        const isToday = day === today;
        const need = all && day > today && !marked;
        const no = marked ? null : offOf(chain, day);
        if (no === 'hafta') return <View key={name} style={{ width: size, minHeight: 58 }} />;
        if (no) return (
          <Press key={name} to={0.94} disabled={!onOff} accessibilityRole={onOff ? 'button' : 'text'} accessibilityLabel={`${formatDayLong(day)}, ${no === 'izin' ? iki('izinlisin', 'day off') : iki('resmi tatil', 'public holiday')}`} onPress={() => onOff?.(day)} style={{ width: size, alignItems: 'center', minHeight: 58 }}>
            <Text maxFontSizeMultiplier={1.1} style={{ width: size + 16, textAlign: 'center', fontFamily: isToday ? font.heavy : font.regular, fontSize: 13, lineHeight: 18, color: isToday ? color.ink : color.mute }}>{isToday && size >= 36 ? iki('Bugün', 'Today') : name}</Text>
          </Press>
        );
        return (
          <Press
            to={0.9}
            key={name}
            hitSlop={{ left: 5, right: 5 }}
            style={{ width: size, alignItems: 'center', gap: 3, minHeight: plain ? size : 58 }}
            disabled={off || !onToggle}
            onPress={() => onToggle?.(day, marked)}
            accessibilityRole={onToggle ? 'checkbox' : 'text'}
            accessibilityState={{ checked: marked, disabled: off }}
            accessibilityLabel={`${formatDayLong(day)}${plain ? (marked ? iki(', işaretli', ', marked') : iki(', boş', ', empty')) : ''}`}
          >
            {!plain && <Text maxFontSizeMultiplier={1.1} style={{ width: size + 16, textAlign: 'center', fontFamily: isToday ? font.heavy : font.regular, fontSize: 13, lineHeight: 18, color: off ? color.mute : color.ink }}>
              {isToday && size >= 36 ? iki('Bugün', 'Today') : name}
            </Text>}
            <Svg width={size} height={size} viewBox="0 0 40 40">
              <Circle cx={20} cy={20} r={isToday ? 18.4 : 19} fill={marked ? color.dolgu : color.kutu} stroke={isToday || marked || need ? color.ink : color.faint} strokeWidth={isToday ? 2.8 : marked || need ? 2 : 1.6} />
              {marked && <Path d={scribble(20, 20, 16.5, i + dateOf(week))} fill="none" stroke={color.hatch} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
            </Svg>
            {size >= 28 && <Text allowFontScaling={false} style={{ position: 'absolute', bottom: 0, height: size, lineHeight: size, fontFamily: font.heavy, fontSize: Math.min(14.5, size * 0.42), color: marked ? color.on : off && !need ? color.mute : color.ink }}>
              {dateOf(day)}
            </Text>}
          </Press>
        );
      })}
    </View>
  );
}
