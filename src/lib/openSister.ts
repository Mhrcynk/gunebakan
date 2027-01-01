import { Linking, Platform } from 'react-native';

import type { Sister } from './sisters';

const BASE = 'https://mhrcynk.github.io/gunebakan/';
/** Tarayıcıda aynı pencerede açılır: ana ekrana eklenen Günebakan'ın içinde kalır, oturum ortaktır */
const open = (path: string) => {
  if (Platform.OS === 'web') window.location.assign(`/gunebakan/${path}`);
  else Linking.openURL(BASE + path).catch(() => {});
};
export const openSister = (s: Sister) => open(s.path);
/** Bugün'deki düğme: uygulamanın ana ekranına uğramadan işin kendisini açar (?is=1, ortak/dock.js istek) */
export const openWork = (s: Sister) => open(`${s.path}?is=1`);
/** Sigarayı Bırak'ın dalgası, ana ekranına uğramadan */
export const openWave = (s: Sister) => open(`${s.path}?dalga=1`);
export const openPrivacy = () => open('gizlilik/');
