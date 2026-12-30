import { useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';

import { color } from '@/theme';

/** Dört ana yer. Aralarında gezerken her biri kaldığı yerde durur. Alttaki çubuğu ekranın kendisi koyar (Dock). Burada yazılmayan ekran açılmaz */
export default function TabsLayout() {
  const [kok, ad = 'index'] = useSegments() as string[];
  const [son, setSon] = useState(ad);
  // Üstüne başka ekran açılınca altta son bakılan yer kalır
  const acik = kok === '(tabs)' ? ad : son;
  if (acik !== son) setSon(acik);
  return (
    // Arkadaki yerler gizlenir ki ekran okuyucu ve klavye oraya girmesin
    <Tabs tabBar={() => null} screenOptions={({ route }) => ({ headerShown: false, sceneStyle: { backgroundColor: color.white, display: route.name === acik ? 'flex' : 'none' } })}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="friends" />
      <Tabs.Screen name="apps" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
