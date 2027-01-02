import { StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';

import { Chain, didLabel, didToday, doneLabel, doneToday } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { openWork } from '@/lib/openSister';
import type { Sister } from '@/lib/sisters';
import { color, font } from '@/theme';
import { Enter, Press } from './motion';
import { Button, Icon, LIT, Txt } from './ui';
import { iki, kucult } from '../../ortak/dil';

/** Yaptım ve Yaptın aynı yeri tutar: işaretlenince hiçbir şey yerinden oynamaz, bütün satırlarda hizalı kalır */
export const DONE_WIDTH = 104;
const TALL = 46;
const BIG = 62;
export type Work = { title: string; app: string; open: () => void };
/** Zincire bağlı yan uygulamanın işi. Sigarayı Bırak'ta yoktur */
export const workOf = (sister?: Sister | null): Work | undefined => (sister?.work ? { title: sister.work, app: sister.name, open: () => openWork(sister) } : undefined);
/** Büyük yazıda sözcük de büyür */
export const useDoneWidth = () => {
  const { fontScale } = useWindowDimensions();
  return Math.round(DONE_WIDTH * Math.min(1.14, Math.max(1, useLook().scale * fontScale)));
};
/**
 * Bugünü işaretleyen düğme. Bugün ekranında ve zincirin içinde aynıdır. big: tam boy, krem; küçüğü satırdadır, kenarlı. wide: dar telefonda kendi satırında.
 * Yapılınca yanar, tik ve "Yaptın" yazar. Dokununca günün sayfası açılır: yarına satır ve geri alma oradadır
 */
export const DoneButton = ({ chain, done, onPress, wide, big, work, style }: { big?: boolean; /** Zincir yan uygulamada yapılıyorsa düğme oradaki işi açar, gün iş bitince işaretlenir */ work?: Work; chain: Chain; done: boolean; onPress: () => void; wide?: boolean; style?: StyleProp<ViewStyle> }) => {
  const width = useDoneWidth();
  const place = [big ? { minHeight: BIG, borderRadius: BIG / 2 } : { minHeight: TALL, borderRadius: TALL / 2, paddingHorizontal: 4 }, !wide && !big && { width }, style];
  const say = (today: string) => `${chain.name}: ${kucult(today)}`;
  const look = big ? 'solid' : 'outline';
  if (!done && work) return <Button look={look} small={!big} accessibilityRole="link" title={work.title} accessibilityLabel={`${chain.name}: ${kucult(work.title)}, ${work.app}`} onPress={work.open} style={place} />;
  if (!done) return <Button look={look} small={!big} title={doneLabel(chain)} accessibilityLabel={say(doneToday(chain))} onPress={onPress} style={place} />;
  return (
    <Press accessibilityRole="button" accessibilityLabel={iki(`${say(didToday(chain))}, günün sayfasını aç`, `${say(didToday(chain))}, open the day’s page`)} hitSlop={4} onPress={onPress} style={[LIT, ...place, { paddingHorizontal: 0, alignItems: 'center', justifyContent: 'center' }]}>
      <Enter>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: big ? 10 : 5, marginLeft: -4 }}>
          <Icon name="check" size={big ? 22 : 17} tint={color.on} />
          <Txt numberOfLines={1} maxFontSizeMultiplier={1.12} style={{ fontFamily: font.bold, fontSize: big ? 19 : 16, lineHeight: big ? 26 : 21, color: color.on }}>{didLabel(chain)}</Txt>
        </View>
      </Enter>
    </Press>
  );
};
