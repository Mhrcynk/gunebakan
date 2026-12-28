import { View } from 'react-native';

import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Dokununca seçilen kısa örnekler */
export function Picks({ options, value, onPick, label }: { options: string[]; value: string; onPick: (v: string) => void; label: string }) {
  if (!options.length) return null;
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Press
          key={o}
          to={0.95}
          accessibilityRole="button"
          accessibilityState={{ selected: o === value }}
          onPress={() => onPick(o)}
          style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 2, borderColor: o === value ? color.ink : color.line, backgroundColor: o === value ? color.sand : color.white }}
          hoverStyle={{ borderColor: color.template }}
        >
          <Txt style={{ fontFamily: font.semibold, fontSize: 16, lineHeight: 21 }}>{o}</Txt>
        </Press>
      ))}
    </View>
  );
}
