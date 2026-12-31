import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform, Settings } from 'react-native';

import { dil, dilBul, dilKur, YER } from '../../ortak/dil';

export type Lang = 'tr' | 'en';
/** Telefonun dilleri, ilki geçerli olan. iPhone'da ayarlardaki liste okunur: uygulama yalnızca Türkçe bildirildiği için Intl hep onu söyleyebilir */
const phone = (): string[] => {
  const list: unknown = Platform.OS === 'ios' ? Settings.get('AppleLanguages') : null;
  return Array.isArray(list) && typeof list[0] === 'string' ? list : [Intl.DateTimeFormat().resolvedOptions().locale];
};
/** Kayıt okunana kadar boş: ekran yanlış dilde bir an görünmesin */
let ready: Lang | null = null;
const listeners = new Set<() => void>();
const show = (l: Lang) => {
  dilKur(l);
  ready = l;
  listeners.forEach((f) => f());
};
Promise.all([AsyncStorage.getItem(YER), AsyncStorage.getItem('zincir/v1')])
  .then(([saved, old]) => {
    const l = dilBul(saved, !!old, phone()) as Lang;
    if (saved !== l) AsyncStorage.setItem(YER, l).catch(() => {});
    show(l);
  })
  .catch(() => show(dilBul(null, false, phone()) as Lang));

/** Seçilen dil. Değişince ekranlar baştan kurulur (_layout.tsx) */
export const useLanguage = (): Lang | null => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => ready, () => ready);
export const language = (): Lang => dil();
export const setLanguage = (l: Lang) => {
  if (l === dil()) return;
  AsyncStorage.setItem(YER, l).catch(() => {});
  show(l);
};
