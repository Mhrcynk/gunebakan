import { StyleProp, useWindowDimensions, ViewStyle } from 'react-native';

import { Chain, doneLabel } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { Button } from './ui';

/** Yaptım, Direndim ve Tamam aynı ende durur: işaretlenince yedi gün yerinden oynamaz, bütün kutularda hizalı kalır */
export const DONE_WIDTH = 88;
/** Büyük yazıda sözcük de büyür */
export const useDoneWidth = () => {
  const { fontScale } = useWindowDimensions();
  return Math.round(DONE_WIDTH * Math.min(1.14, Math.max(1, useLook().scale * fontScale)));
};
/** Bugünü işaretleyen düğme. Bugün ekranında ve zincirin içinde aynıdır. wide: dar telefonda kendi satırında */
export const DoneButton = ({ chain, done, onPress, wide, style }: { chain: Chain; done: boolean; onPress: () => void; wide?: boolean; style?: StyleProp<ViewStyle> }) => {
  const width = useDoneWidth();
  return (
    <Button small look={done ? 'outline' : 'solid'} title={done ? 'Tamam' : doneLabel(chain)} accessibilityLabel={`${chain.name}: ${done ? 'bugün tamam, gün sayfasını aç' : `bugün ${doneLabel(chain).toLocaleLowerCase('tr')}`}`} onPress={onPress} style={[{ minHeight: 40, paddingHorizontal: 4 }, !wide && { width }, style]} />
  );
};
