import { StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';

import { Chain, didLabel, didToday, doneLabel, doneToday } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Button, Icon, Txt } from './ui';
import { iki, kucult } from '../../ortak/dil';

/** Yaptım ve Yaptın aynı yeri tutar: işaretlenince yedi gün yerinden oynamaz, bütün kutularda hizalı kalır */
export const DONE_WIDTH = 88;
const TALL = 40;
/** Büyük yazıda sözcük de büyür */
export const useDoneWidth = () => {
  const { fontScale } = useWindowDimensions();
  return Math.round(DONE_WIDTH * Math.min(1.14, Math.max(1, useLook().scale * fontScale)));
};
/**
 * Bugünü işaretleyen düğme. Bugün ekranında ve zincirin içinde aynıdır. wide: dar telefonda kendi satırında.
 * Yapılınca düğme gibi durmaz, tik ve "Yaptın" yazar. Dokununca günün sayfası açılır: yarına satır ve geri alma oradadır
 */
export const DoneButton = ({ chain, done, onPress, wide, featured, style }: { chain: Chain; done: boolean; onPress: () => void; wide?: boolean; featured?: boolean; style?: StyleProp<ViewStyle> }) => {
  const width = useDoneWidth();
  const place = [{ minHeight: TALL, paddingHorizontal: 4 }, !wide && { width }, style];
  const say = (today: string) => `${chain.name}: ${kucult(today)}`;
  if (featured && !done) return (
    <Press accessibilityRole="button" accessibilityLabel={say(doneToday(chain))} onPress={onPress} style={[...place, { flexDirection: 'row', gap: 8, borderRadius: 16, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' }]}>
      <Icon name="check" size={20} tint={color.white} />
      <Txt style={{ color: color.white, fontFamily: font.heavy }}>{doneLabel(chain)}</Txt>
    </Press>
  );
  if (!done) return <Button small title={doneLabel(chain)} accessibilityLabel={say(doneToday(chain))} onPress={onPress} style={place} />;
  return (
    <Press accessibilityRole="button" accessibilityLabel={iki(`${say(didToday(chain))}, günün sayfasını aç`, `${say(didToday(chain))}, open the day’s page`)} hitSlop={4} onPress={onPress} style={[...place, { paddingHorizontal: 0, alignItems: 'center', justifyContent: 'center' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}>
        <Icon name="check" size={18} />
        <Txt numberOfLines={1} maxFontSizeMultiplier={1.12} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20 }}>{didLabel(chain)}</Txt>
      </View>
    </Press>
  );
};
