import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Day, formatDay } from '@/lib/calendar';
import { aheadOf, Chain, totalText } from '@/lib/chains';
import { color, font } from '@/theme';
import { Card, fit, Txt } from './ui';

/** Her halka kapanırsa zincirlerin sonunda ne birikir? Yalnızca kullanıcının kendi hedefinden hesaplanır. */
export function Ahead({ chains, today }: { chains: Chain[]; today: Day }) {
  const [width, setWidth] = useState(0);
  return (
    <Card style={{ marginTop: 20, marginHorizontal: 8 }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Txt kind="label" accessibilityRole="header">Her halkayı kapatırsan</Txt>
        {chains.map((c) => {
          const a = aheadOf(c, today);
          const big = totalText(a.total);
          const part = a.total.days ? a.done.days / a.total.days : 0;
          const at = 7 + part * (width - 14);
          return (
            <View key={c.id} accessible accessibilityLabel={`${c.name}: ${a.year ? `${a.year} sonunda` : `${formatDay(a.end)} bitince`} ${big}. ${a.done.days ? `Şimdiye kadar ${totalText(a.done)}.` : ''}`} style={{ marginTop: 16 }}>
              <Txt kind="note" numberOfLines={1}>{c.name}, {a.year ? `${a.year} sonunda` : `${formatDay(a.end)} bitince`}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <Txt kind="title" numberOfLines={1} style={width > 0 && [fit(big, width * 0.62, 38), { lineHeight: 46 }]}>{big}</Txt>
                {a.done.days > 0 && <Txt kind="note" numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.semibold }}>{totalText(a.done)} oldu</Txt>}
              </View>
              {width > 0 && (
                <Svg width={width} height={16}>
                  <Path d={`M${at + 9} 8H${width - 1}`} stroke={color.template} strokeWidth={2} strokeLinecap="round" strokeDasharray={[1, 7]} />
                  {part > 0 && <Path d={`M1.5 8H${at}`} stroke={color.ink} strokeWidth={3} strokeLinecap="round" />}
                  <Circle cx={at} cy={8} r={5.5} fill={part ? color.sun : color.white} stroke={color.ink} strokeWidth={2.4} />
                </Svg>
              )}
            </View>
          );
        })}
      </View>
    </Card>
  );
}
