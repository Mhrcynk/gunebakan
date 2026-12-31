import { StyleProp, ViewStyle } from 'react-native';

import { Card, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Dünden kendine bıraktığın satır */
export const OwnLine = ({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) =>
  text ? (
    <Card style={style}>
      <Txt kind="note">{iki('Kendine bıraktığın satır', 'A line you left for yourself')}</Txt>
      <Txt kind="strong" style={{ marginTop: 4 }}>{text}</Txt>
    </Card>
  ) : null;
