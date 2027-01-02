import { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../ortak/dock';
import { useLook } from '@/lib/look';
import { keepers, type Sister, type SisterId } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Box } from './Box';
import { Press } from './motion';
import { Ring } from './Ring';
import { Icon, Txt } from './ui';
import { iki } from '../../ortak/dil';

const how = (s: Sister) => ({ kitap: iki('Sayfanı yaz, gün işaretlenir', 'Write your page, the day is marked'), ingilizce: iki('Dersini bitir, gün işaretlenir', 'Finish a lesson, the day is marked'), spor: iki('Antrenmanı bitir, gün işaretlenir', 'Finish a workout, the day is marked'), gecer: iki('Canın çekince yanında durur', 'Stays by you through a craving') })[s.id];

function Choice({ on, title, note, pic, ground, dot, onPress, last }: { on: boolean; title: string; note: string; pic: ReactNode; ground: string; dot: string; onPress: () => void; last: boolean }) {
  return (
    <Press to={0.99} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${note}`} onPress={onPress} style={[styles.row, !last && { borderBottomWidth: 1, borderColor: color.line }, on && { backgroundColor: ground }]}>
      <View style={styles.pic}>{pic}</View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.heavy, fontSize: 16 }}>{title}</Txt>
        <Txt kind="note" numberOfLines={1}>{note}</Txt>
      </View>
      <View style={[styles.dot, { borderColor: on ? color.ink : color.faint, borderWidth: on ? 2.5 : 2, backgroundColor: on ? dot : color.kutu }]}>{on && <Icon name="check" size={17} tint={color.on} />}</View>
    </Press>
  );
}

/**
 * Uygulamaya bağla: zincir yalnızca işaretlenir ya da bir yardımcı uygulamada yapılan iş günü işaretler. Yeni zincirde ve Düzenle'de aynıdır.
 * Yardımcıların hepsi açıkta durur, başka zincire bağlı olan da görünür ve hangisine bağlı olduğu yazar. Kendiliğinden hiçbiri seçilmez. Bağ yalnızca tarayıcıda kurulur
 */
export function Keeper({ quit, value, onChange, own }: { quit: boolean; value: SisterId | null; onChange: (id: SisterId | null) => void; /** Düzenlenen zincir */ own?: string }) {
  const { state, cloud } = useStore();
  const { dark } = useLook();
  if (Platform.OS !== 'web') return null;
  const list = keepers(cloud.sisters, state.chains, quit, own);
  const title = iki('Bir uygulamaya bağla', 'Link it to an app');
  return (
    <View style={{ marginTop: 22 }}>
      <Txt kind="label">{title}</Txt>
      <Txt kind="note" style={{ marginTop: 2 }}>{iki('İşi orada yaparsın, ayrıntısı orada durur.', 'You do it there, and the details stay there.')}</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={title}>
        <Box style={{ marginTop: 10 }}>
          <Choice on={!value} last={false} title={iki('Kendim işaretlerim', 'I’ll mark it myself')} note={quit ? iki('Direndiğin gün Direndim’e dokun', 'Tap I resisted on the day') : iki('Yaptığın gün Yaptım’a dokun', 'Tap I did it on the day')} pic={<Ring bare size={44} n={2} goal={4} next />} ground={color.sand} dot={color.dolgu} onPress={() => onChange(null)} />
          {list.map(({ sister: s, busy }, i) => <Choice key={s.id} on={value === s.id} last={i === list.length - 1} title={s.name} note={!busy ? how(s) : value === s.id ? iki(`“${busy}” zincirinden buraya geçer`, `Moves here from “${busy}”`) : iki(`Şimdi “${busy}” zincirine bağlı`, `Now linked to “${busy}”`)} pic={<SvgXml xml={logoSvg(s.id, dark)} width={40} height={40} />} ground={color[s.id]} dot={color[`${s.id}Boya`]} onPress={() => onChange(s.id)} />)}
        </Box>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 9, paddingHorizontal: 12 },
  pic: { width: 46, alignItems: 'center' },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
