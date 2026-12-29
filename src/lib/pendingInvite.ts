import { Platform } from 'react-native';

/** Davet sayfası (public/davet) kodu buraya bırakır. Google girişinden dönülünce de durur. */
const KEY = 'zincir/davet';
const ok = (kod: string | null) => (kod && /^[a-z0-9]{16,40}$/.test(kod) ? kod : '');
export const pendingInvite = (): string => {
  if (Platform.OS !== 'web') return '';
  try {
    return ok(localStorage.getItem(KEY));
  } catch {
    return '';
  }
};
export const dropInvite = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Saklama kapalıysa davet zaten durmaz
  }
};
