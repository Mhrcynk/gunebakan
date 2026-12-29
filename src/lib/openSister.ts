import { Linking, Platform } from 'react-native';

import type { Sister } from './sisters';

const BASE = 'https://mhrcynk.github.io/zincir/';
/** Tarayıcıda aynı pencerede açılır: ana ekrana eklenen Günebakan'ın içinde kalır, oturum ortaktır */
export const openSister = (s: Sister) => {
  if (Platform.OS === 'web') window.location.assign(`/zincir/${s.path}`);
  else Linking.openURL(BASE + s.path).catch(() => {});
};
