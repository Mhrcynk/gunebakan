import { StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';

import { Chain, didLabel, didToday, doneLabel, doneToday } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { openWork } from '@/lib/openSister';
import type { Sister } from '@/lib/sisters';
import { font } from '@/theme';
import { Press } from './motion';
import { Button, Icon, Txt } from './ui';
import { iki, kucult } from '../../ortak/dil';

/** Yaptım ve Yaptın aynı yeri tutar: işaretlenince yedi gün yerinden oynamaz, bütün kutularda hizalı kalır */
export const DONE_WIDTH = 88;
const TALL = 40;
export type Work = { title: string; app: string; open: () => void };
/** Zincire bağlı yan uygulamanın işi. Sigarayı Bırak'ta yoktur */
export const workOf = (sister?: Sister | null): Work | undefined => (sister?.work ? { title: sister.work, app: sister.name, open: () => openWork(sister) } : undefined);
/** Büyük yazıda sözcük de büyür */
export const useDoneWidth = () => {
  const { fontScale } = useWindowDimensions();
  return Math.round(DONE_WIDTH * Math.min(1.14, Math.max(1, useLook().scale * fontScale)));
};
/**
 * Bugünü işaretleyen düğme. Bugün ekranında ve zincirin içinde aynıdır. wide: dar telefonda kendi satırında.
 * Yapılınca düğme gibi durmaz, tik ve "Yaptın" yazar. Dokununca günün sayfası açılır: yarına satır ve geri alma oradadır
 */
export const DoneButton = ({ chain, done, onPress, wide, big, work, style }: { /** Öne çıkan kutuda tam boy */ big?: boolean; /** Zincir yan uygulamada yapılıyorsa düğme oradaki işi açar, gün iş bitince işaretlenir */ work?: Work; chain: Chain; done: boolean; onPress: () => void; wide?: boolean; style?: StyleProp<ViewStyle> }) => {
  const width = useDoneWidth();
  const place = [big ? { minHeight: 54 } : { minHeight: TALL, paddingHorizontal: 4 }, !wide && !big && { width }, style];
  const say = (today: string) => `${chain.name}: ${kucult(today)}`;
  if (!done && work) return <Button small={!big} accessibilityRole="link" title={work.title} accessibilityLabel={`${chain.name}: ${kucult(work.title)}, ${work.app}`} onPress={work.open} style={place} />;
  if (!done) return <Button small={!big} title={doneLabel(chain)} accessibilityLabel={say(doneToday(chain))} onPress={onPress} style={place} />;
  return (
    <Press accessibilityRole="button" accessibilityLabel={iki(`${say(didToday(chain))}, günün sayfasını aç`, `${say(didToday(chain))}, open the day’s page`)} hitSlop={4} onPress={onPress} style={[...place, { paddingHorizontal: 0, alignItems: 'center', justifyContent: 'center' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}>
        <Icon name="check" size={18} />
        <Txt numberOfLines={1} maxFontSizeMultiplier={1.12} style={{ fontFamily: font.heavy, fontSize: big ? 17 : 14.5, lineHeight: big ? 24 : 20 }}>{didLabel(chain)}</Txt>
      </View>
    </Press>
  );
};
