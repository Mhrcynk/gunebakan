import { iki } from '../../ortak/dil';
import { Chain } from './chains';

/** Ana ekranda güneşin altına sığar */
export const NEXT_MAX = 60;
export const LINE_MAX = 120;
/** İki soru hiçbir zaman aynı anda çıkmaz: halkayı kapatan günde cümle, diğer günlerde yarına satır */
export const ASK = {
  line: () => ({ label: iki('Bu haftadan aklında ne kaldı?', 'What stayed with you this week?'), hint: iki('Yıl sonunda okuyacağın bir cümle', 'You’ll read it at the year’s end') }),
  next: (c: Chain) => ({ label: iki('Yarına bir satır', 'A line for tomorrow'), hint: c.quit ? iki('Yarın sana ne iyi gelir?', 'What will help you tomorrow?') : iki('Yarın neyi bilmen iyi olur?', 'What would help you to know tomorrow?') }),
};
