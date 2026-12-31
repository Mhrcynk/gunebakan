import { ReactNode } from 'react';
import { View } from 'react-native';

import { KAPALI } from '../../ortak/renk';
import { color, font } from '@/theme';
import { Avatar } from './Avatar';
import { Press } from './motion';
import { Chevron } from './Head';
import { Icon, Txt } from './ui';

/** Resim, ad soyad ve altında tek satır bilgi */
export function Person({ pic, name, note, size = 52, right, noteLines, big, lines = big ? 2 : 1 }: { pic: string; name: string; note?: string; noteLines?: number; /** Adın satırı: listede bir, kendi sayfasında iki */ lines?: number; size?: number; right?: ReactNode; /** Kişinin kendi sayfasında başlık gibi */ big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Avatar pic={pic} size={size} />
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={lines} style={{ fontFamily: font.heavy, fontSize: big ? 26 : 17.5, lineHeight: big ? 32 : 23 }}>{name}</Txt>
        {!!note && <Txt kind="note" numberOfLines={noteLines}>{note}</Txt>}
      </View>
      {right}
    </View>
  );
}

const SEES = ['Adın, soyadın ve resmin', 'Bu zincirin adı ve katıldığın haftadan sonra işaretlediğin günler', 'Boş geçen günlerin', 'İş günü zincirinde izinli olduğun hafta, tarihi yazmadan', 'Zincirin ucuna yazdığın ve seçtiğin gün', 'Gönderdiğin ışınlar'];
const HIDDEN = ['Öteki zincirlerin ve daha eski günlerin', 'Notların, nedenin, e-posta adresin', 'Yan uygulamalara yazdıkların'];
/** Yalnızca arkadaş olunca: ortak zincir yokken */
const FRIEND_SEES = ['Adın, soyadın ve resmin'];
const FRIEND_HIDDEN = ['Günlerin. Yalnızca birlikte yürüttüğünüz zincirde görür', 'Notların, e-posta adresin ve yan uygulamalara yazdıkların'];
/** Arkadaşın neyi görüp neyi görmediği. Davet eden, katılan ve sonradan bakan aynı listeyi görür */
export function WhatTheySee({ friend }: { friend?: boolean }) {
  const [sees, hidden] = friend ? [FRIEND_SEES, FRIEND_HIDDEN] : [SEES, HIDDEN];
  const line = (t: string, on: boolean, last: boolean) => (
    <View key={t} accessible accessibilityLabel={`${on ? 'Görür' : 'Görmez'}: ${t}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderColor: color.line }}>
      <Icon name={on ? 'check' : 'close'} size={22} tint={on ? color.ink : color.mute} />
      <Txt style={{ flex: 1 }}>{t}</Txt>
    </View>
  );
  return <View>{sees.map((t) => line(t, true, false))}{hidden.map((t, i) => line(t, false, i === hidden.length - 1))}</View>;
}

/** Dokununca açılan kişi satırı. on verilirse seçim kutusudur */
export function PersonRow({ pic, name, note, onPress, on, disabled, right, label, tight, action, noteLines }: { /** Satırın yanında ayrı dokunulan düğme, halkanın yerinde durur */ action?: ReactNode; /** Kalabalık ekranda biraz daha alçak */ tight?: boolean; /** Altında zincir adları yazıyorsa bir */ noteLines?: number; pic: string; name: string; note?: string; onPress?: () => void; on?: boolean; disabled?: boolean; right?: ReactNode; label?: string }) {
  const body = (
    <>
      <Avatar pic={pic} size={42} />
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17, lineHeight: 23 }}>{name}</Txt>
        {!!note && <Txt kind="note" numberOfLines={noteLines}>{note}</Txt>}
      </View>
      {action ? null : right ?? (on === undefined ? onPress && <Chevron /> : (
        <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: on ? color.ink : color.template, backgroundColor: on ? color.tint : color.kutu }}>
          {on && <Icon name="check" size={20} tint={color.on} />}
        </View>
      ))}
    </>
  );
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, minHeight: tight ? 60 : 68, paddingVertical: tight ? 4 : 8, borderBottomWidth: 1, borderColor: color.line };
  // Dar ekranda ve büyük yazıda düğme alta iner
  if (action)
    return (
      <View style={[row, { flexWrap: 'wrap', rowGap: 6 }]}>
        <Press to={0.985} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={label} onPress={onPress} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 150, minWidth: 150, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}>{body}</Press>
        <View style={{ marginLeft: 'auto' }}>{action}</View>
      </View>
    );
  if (!onPress) return <View style={row}>{body}</View>;
  return (
    <Press to={0.985} disabled={disabled} accessibilityRole={on === undefined ? 'button' : 'checkbox'} accessibilityState={on === undefined ? undefined : { checked: on, disabled }} accessibilityLabel={label} onPress={onPress} style={[row, disabled && { opacity: KAPALI }]}>
      {body}
    </Press>
  );
}
