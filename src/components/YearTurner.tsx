import { View } from 'react-native';

import { IconButton, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Ekranın yılını değiştiren oklar. Yalnızca içinde bir şey olan yıllar gezilir */
export const YearTurner = ({ years, at, onTurn }: { years: number[]; at: number; onTurn: (year: number) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -11, marginBottom: 8 }}>
    <IconButton icon="back" label={iki('Önceki yıl', 'Previous year')} disabled={at <= 0} onPress={() => onTurn(years[at - 1])} />
    <Txt kind="strong" accessibilityLiveRegion="polite">{years[at]}</Txt>
    <IconButton icon="next" label={iki('Sonraki yıl', 'Next year')} disabled={at >= years.length - 1} onPress={() => onTurn(years[at + 1])} />
  </View>
);
