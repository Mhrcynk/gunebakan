import { Platform } from 'react-native';

/** Davet sayfası (public/davet) kodu buraya bırakır. Google girişinden dönülünce de durur. */
const KEY = 'zincir/davet';
const YES = 'zincir/davet-kabul';
const FRESH = 15 * 60_000;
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
    localStorage.removeItem(YES);
  } catch {
    // Saklama kapalıysa davet zaten durmaz
  }
};
/** "Google ile gir ve kabul et" dendi. Giriş sayfayı değiştirip geri getirirse dönüşte bir daha sorulmaz */
export const sayYes = (kod: string) => {
  try {
    localStorage.setItem(YES, JSON.stringify({ kod, t: Date.now() }));
  } catch {
    // Dönüşte yeniden sorulur
  }
};
export const saidYes = (kod: string): boolean => {
  try {
    const v = JSON.parse(localStorage.getItem(YES) ?? 'null') as { kod: string; t: number } | null;
    return !!kod && v?.kod === kod && Date.now() - v.t < FRESH;
  } catch {
    return false;
  }
};
