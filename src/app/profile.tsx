import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AD_SINIRI, CIZIMLER, kimlik } from '../../ortak/profil';
import { Avatar } from '@/components/Avatar';
import { Enter, Press } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Field, IconButton, Txt } from '@/components/ui';
import { useStore } from '@/state/store';
import { color } from '@/theme';

/** Ad soyad ve resim. Google'dakiyle aynı bırakılan alan kaydedilmez, orada değişince burada da değişir. */
export default function ProfileScreen() {
  const { cloud } = useStore();
  // Hesap gelmeden kurulan form adı "Adsız" sanır, Kaydet de onu yazardı
  if (cloud.status === 'loading' || cloud.fetching) return <Screen><Txt accessibilityLiveRegion="polite" style={{ marginTop: 40, textAlign: 'center', color: color.mute }}>Profilin geliyor…</Txt></Screen>;
  if (cloud.status !== 'in') return <Redirect href="/settings" />;
  return <Profile />;
}

function Profile() {
  const { state, dispatch, cloud, together } = useStore();
  const google = kimlik({}, { ad: cloud.name, resim: cloud.photo, eposta: cloud.email });
  const [ad, setAd] = useState(state.profile.ad ?? google.ad);
  const [resim, setResim] = useState(together.me.resim);
  const hasPhoto = google.resim.startsWith('https://');
  const pics = [...(hasPhoto ? [{ pic: google.resim, label: 'Google’daki resmin' }] : []), ...CIZIMLER.map((c) => ({ pic: `cizim:${c.id}`, label: c.ad }))];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const save = () => {
    const name = ad.replace(/\s+/g, ' ').trim();
    dispatch({ type: 'profile', profile: { ...(name && name !== google.ad && { ad: name }), ...(resim !== google.resim && { resim }) } });
    back();
  };
  return (
    <Screen footer={<Button title="Kaydet" onPress={save} />}>
      <IconButton icon="back" label="Geri" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Profilin</Txt>
      <View style={{ alignItems: 'center', marginVertical: 18 }}>
        <Enter key={resim} y={6}><Avatar pic={resim} size={112} label="Seçili resmin" /></Enter>
      </View>
      <Field label="Ad soyad" value={ad} onChangeText={setAd} maxLength={AD_SINIRI} placeholder={google.ad} autoComplete="name" />
      <Txt kind="label" style={{ marginTop: 24, marginBottom: 8 }}>Resmin</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel="Resmin" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {pics.map(({ pic, label }) => (
          <View key={pic} style={{ width: '25%', alignItems: 'center' }}>
            <Press to={0.92} accessibilityRole="radio" accessibilityState={{ checked: pic === resim }} accessibilityLabel={label} onPress={() => setResim(pic)} style={{ padding: 3, borderRadius: 40, borderWidth: 3, borderColor: pic === resim ? color.ink : color.white }}>
              <Avatar pic={pic} size={54} />
            </Press>
          </View>
        ))}
      </View>
      <Txt kind="note" style={{ marginTop: 14 }}>{hasPhoto ? 'İlki Google’daki resmin. ' : ''}Adını ve resmini yalnızca birlikte zincir yürüttüğün arkadaşların ve davet ettiğin kişi görür. Dört uygulamada da aynıdır.</Txt>
    </Screen>
  );
}
