import { ReactNode } from 'react';
import { View } from 'react-native';

import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Icon, Txt } from './ui';

/** Resim, ad soyad ve altında tek satır bilgi */
export function Person({ pic, name, note, size = 52, right, noteLines }: { pic: string; name: string; note?: string; noteLines?: number; size?: number; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Avatar pic={pic} size={size} />
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={2} style={{ fontFamily: font.heavy, fontSize: 17.5, lineHeight: 23 }}>{name}</Txt>
        {!!note && <Txt kind="note" numberOfLines={noteLines}>{note}</Txt>}
      </View>
      {right}
    </View>
  );
}

const SEES = ['Adın, soyadın ve resmin', 'Zincirin adı ve birlikteyken işaretlediğin günler', 'Boş geçen günlerin'];
const HIDDEN = ['Daha eski günlerin, notların, nedenin, e-posta adresin', 'Yan uygulamalara yazdıkların'];
/** Arkadaşın neyi görüp neyi görmediği. Davet eden, katılan ve sonradan bakan aynı listeyi görür */
export function WhatTheySee() {
  const line = (t: string, on: boolean, last: boolean) => (
    <View key={t} accessible accessibilityLabel={`${on ? 'Görür' : 'Görmez'}: ${t}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderColor: color.line }}>
      <Icon name={on ? 'check' : 'close'} size={22} tint={on ? color.ink : color.mute} />
      <Txt style={{ flex: 1 }}>{t}</Txt>
    </View>
  );
  return <View>{SEES.map((t) => line(t, true, false))}{HIDDEN.map((t, i) => line(t, false, i === HIDDEN.length - 1))}</View>;
}
