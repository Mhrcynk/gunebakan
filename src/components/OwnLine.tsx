import { StyleProp, ViewStyle } from 'react-native';

import { Card, Txt } from './ui';

/** Dünden kendine bıraktığın satır */
export const OwnLine = ({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) =>
  text ? (
    <Card style={style}>
      <Txt kind="note">Kendine bıraktığın satır</Txt>
      <Txt kind="strong" style={{ marginTop: 4 }}>{text}</Txt>
    </Card>
  ) : null;
