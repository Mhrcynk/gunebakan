import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { DAY, Day, DAYS_LONG, DAYS_SHORT, dateOf, formatDay, toDay, toISO } from '@/lib/calendar';
import { Chain } from '@/lib/chains';
import { scribble } from '@/lib/pencil';
import { color, font } from '@/theme';
import { Press } from './motion';

type Props = { chain: Chain; week: Day; today: Day; size?: number; onToggle?: (day: Day, marked: boolean) => void; /** Arkadaşın satırı: gün adları yazmaz, dokunulmaz */ plain?: boolean };

/** Haftanın yedi günü, adı ve tarihiyle */
export function WeekStrip({ chain, week, today, size = 40, onToggle, plain }: Props) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {DAYS_SHORT.map((name, i) => {
        const day = week + i * DAY;
        const marked = !!chain.days[toISO(day)];
        const off = day > today || day < toDay(chain.start);
        const isToday = day === today;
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
            accessibilityLabel={`${formatDay(day)} ${DAYS_LONG[i]}${plain ? (marked ? ', işaretli' : ', boş') : ''}`}
          >
            {!plain && <Text maxFontSizeMultiplier={1.1} style={{ width: size + 16, textAlign: 'center', fontFamily: isToday ? font.heavy : font.regular, fontSize: 13, lineHeight: 18, color: off ? color.mute : color.ink }}>
              {isToday && size >= 36 ? 'Bugün' : name}
            </Text>}
            <Svg width={size} height={size} viewBox="0 0 40 40">
              <Circle cx={20} cy={20} r={isToday ? 18.4 : 19} fill={marked ? color.tint : color.kutu} stroke={isToday || marked ? color.ink : color.faint} strokeWidth={isToday ? 2.8 : marked ? 2 : 1.6} />
              {marked && <Path d={scribble(20, 20, 16.5, i + dateOf(week))} fill="none" stroke={color.hatch} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
            </Svg>
            {size >= 28 && <Text allowFontScaling={false} style={{ position: 'absolute', bottom: 0, height: size, lineHeight: size, fontFamily: font.heavy, fontSize: Math.min(14.5, size * 0.42), color: marked ? color.on : off ? color.mute : color.ink }}>
              {dateOf(day)}
            </Text>}
          </Press>
        );
      })}
    </View>
  );
}
