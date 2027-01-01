import { ReactNode, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../ortak/dock';
import { useLook } from '@/lib/look';
import { freeSisters, type Sister, type SisterId, sisterFor } from '@/lib/sisters';
import { andList } from '@/lib/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Box } from './Box';
import { Press } from './motion';
import { Ring } from './Ring';
import { Button, Txt } from './ui';
import { iki, kucult } from '../../ortak/dil';

const how = (s: Sister) => ({ kitap: iki('Sayfanı yaz, gün işaretlenir', 'Write your page, the day is marked'), ingilizce: iki('Dersini bitir, gün işaretlenir', 'Finish a lesson, the day is marked'), spor: iki('Antrenmanı bitir, gün işaretlenir', 'Finish a workout, the day is marked'), gecer: iki('Canın çekince yanında durur', 'Stays by you through a craving') })[s.id];

function Choice({ on, title, note, pic, ground, dot, onPress, last }: { on: boolean; title: string; note: string; pic: ReactNode; ground: string; dot: string; onPress: () => void; last: boolean }) {
  return (
    <Press to={0.99} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${note}`} onPress={onPress} style={[styles.row, !last && { borderBottomWidth: 1, borderColor: color.line }, on && { backgroundColor: ground }]}>
      <View style={styles.pic}>{pic}</View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{title}</Txt>
        <Txt kind="note">{note}</Txt>
      </View>
      <View style={[styles.dot, { borderColor: on ? color.ink : color.faint, borderWidth: on ? 3 : 2, backgroundColor: on ? dot : color.kutu }]} />
    </Press>
  );
}

/**
 * Nasıl tutulsun: zincir yalnızca işaretlenir ya da bir yardımcı uygulamada yapılan iş günü işaretler. Yeni zincirde ve Düzenle'de aynıdır.
 * Yazdığı ada uyan yardımcı görünür ama kendiliğinden seçilmez; ötekiler istenirse açılır. Bağ yalnızca tarayıcıda kurulur
 */
export function Keeper({ name, quit, value, onChange, own }: { name: string; quit: boolean; value: SisterId | null; onChange: (id: SisterId | null) => void; /** Düzenlenen zincir */ own?: string }) {
  const { state, cloud } = useStore();
  const { dark } = useLook();
  const [all, setAll] = useState(false);
  if (Platform.OS !== 'web') return null;
  const free = freeSisters(cloud.sisters, state.chains, quit, own);
  const fits = sisterFor(name, quit);
  const shown = free.filter((s) => s.id === fits || s.id === value || (all && !quit));
  const rest = quit ? [] : free.filter((s) => !shown.includes(s));
  if (!shown.length && !rest.length) return null;
  return (
    <View style={{ marginTop: 22 }}>
      <Txt kind="label">{iki('Nasıl tutulsun?', 'How should it be kept?')}</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={iki('Nasıl tutulsun?', 'How should it be kept?')}>
        <Box style={{ marginTop: 10 }}>
          <Choice on={!value} last={!shown.length} title={iki('Yalnızca işaretle', 'Just mark it')} note={quit ? iki('Direndiğin gün Direndim’e dokun', 'Tap I resisted on days you do') : iki('Yaptığın gün Yaptım’a dokun', 'Tap I did it on days you do')} pic={<Ring bare size={44} n={2} goal={4} next />} ground={color.sand} dot={color.tint} onPress={() => onChange(null)} />
          {shown.map((s, i) => <Choice key={s.id} on={value === s.id} last={i === shown.length - 1} title={iki(`${s.name} ile`, `With ${s.name}`)} note={how(s)} pic={<SvgXml xml={logoSvg(s.id, dark)} width={40} height={40} />} ground={color[s.id]} dot={color[`${s.id}Boya`]} onPress={() => onChange(s.id)} />)}
        </Box>
      </View>
      {rest.length > 0 && <Button small look="text" icon="down" iconAfter title={shown.length ? iki('Öteki yardımcılar', 'Other helpers') : iki('Yardımcı uygulama kullan', 'Use a helper app')} accessibilityLabel={iki(`Yardımcı uygulamaları göster: ${andList(rest.map((s) => kucult(s.chain.name)))}`, `Show the helper apps: ${andList(rest.map((s) => s.chain.name))}`)} onPress={() => setAll(true)} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4 }} />}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 9, paddingHorizontal: 12 },
  pic: { width: 46, alignItems: 'center' },
  dot: { width: 26, height: 26, borderRadius: 13 },
});
