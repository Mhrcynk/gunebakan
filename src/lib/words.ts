import { Chain } from './chains';

/** Ana ekranda güneşin altına sığar */
export const NEXT_MAX = 60;
export const LINE_MAX = 120;
/** İki soru hiçbir zaman aynı anda çıkmaz: halkayı kapatan günde cümle, diğer günlerde yarına satır */
export const ASK = {
  line: { label: 'Bu haftadan aklında ne kaldı?', hint: 'Yıl sonunda okuyacağın bir cümle' },
  next: { label: 'Yarına bir satır', hint: (c: Chain) => (c.quit ? 'Yarın sana ne iyi gelir?' : 'Yarın neyi bilmen iyi olur?') },
};
