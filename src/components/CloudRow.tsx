import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Button, Txt } from './ui';

/** Google hesabına kaydetme. Ayar girilmemişse hiç görünmez. */
export function CloudRow() {
  const { cloud } = useStore();
  const [asking, setAsking] = useState(false);
  if (cloud.status === 'none') return null;
  return (
    <View style={{ borderTopWidth: 1, borderColor: color.line, paddingVertical: 12 }}>
      {cloud.status === 'out' ? (
        <>
          <Txt kind="note" style={{ marginBottom: 8 }}>Giriş yaparsan zincirlerin Google hesabında saklanır, telefonda da bilgisayarda da aynısı açılır.</Txt>
          <Button title="Google ile giriş yap" look="outline" onPress={cloud.signIn} />
        </>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: 16 }}>{asking ? 'Bu cihazdan çıkılsın mı?' : 'Google hesabına kaydediliyor'}</Txt>
            <Txt kind="note" numberOfLines={2}>{asking ? 'Zincirlerin Google hesabında durur.' : cloud.email}</Txt>
          </View>
          {asking && <Link title="Vazgeç" onPress={() => setAsking(false)} />}
          <Link title="Çıkış yap" onPress={() => (asking ? (setAsking(false), cloud.signOut()) : setAsking(true))} />
        </View>
      )}
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: '#A3341A', marginTop: 8 }}>{cloud.error}</Txt>}
    </View>
  );
}
const Link = ({ title, onPress }: { title: string; onPress: () => void }) => (
  <Press accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 16 }}>
    <Txt style={{ fontFamily: font.bold, fontSize: 16 }}>{title}</Txt>
  </Press>
);
