import { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../ortak/dock';
import { keepers, type Sister, type SisterId } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Icon, Txt } from './ui';
import { iki } from '../../ortak/dil';

const how = (s: Sister) => ({ kitap: iki('Sayfanı yazınca gün işaretlenir.', 'The day is marked when you log a page.'), ingilizce: iki('Dersini bitirince gün işaretlenir.', 'The day is marked when you finish a lesson.'), spor: iki('Antrenmanı bitirince gün işaretlenir.', 'The day is marked when you finish a workout.'), gecer: iki('Canın çekince yanında durur.', 'It stays by you through a craving.') })[s.id];
/** Dairelerin altında tek kelime: dördü de tek satırda kalsın */
const short = (s: Sister) => ({ kitap: iki('Kitap', 'Books'), ingilizce: iki('İngilizce', 'English'), spor: iki('Spor', 'Gym'), gecer: iki('Sigara', 'Smoking') })[s.id];

function Choice({ on, word, label, pic, onPress }: { on: boolean; word: string; label: string; pic: ReactNode; onPress: () => void }) {
  return (
    <Press to={0.92} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={styles.cell}>
      <View style={[styles.pic, { borderColor: on ? color.ink : 'transparent' }]}>{pic}</View>
      <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 15, lineHeight: 20, textAlign: 'center', fontFamily: on ? font.bold : font.regular, color: on ? color.ink : color.mute }}>{word}</Txt>
    </Press>
  );
}

/**
 * Uygulamaya bağla: zincir yalnızca işaretlenir ya da bir yardımcı uygulamada yapılan iş günü işaretler. Yeni zincirde ve Düzenle'de aynıdır.
 * Yardımcıların hepsi açıkta durur, altında seçilenin ne yaptığı, başka zincire bağlıysa hangisine bağlı olduğu yazar. Kendiliğinden hiçbiri seçilmez. Bağ yalnızca tarayıcıda kurulur
 */
export function Keeper({ quit, value, onChange, own }: { quit: boolean; value: SisterId | null; onChange: (id: SisterId | null) => void; /** Düzenlenen zincir */ own?: string }) {
  const { state, cloud } = useStore();
  if (Platform.OS !== 'web') return null;
  const list = keepers(cloud.sisters, state.chains, quit, own);
  const title = iki('Bir uygulamaya bağla', 'Link it to an app');
  const at = list.find((x) => x.sister.id === value);
  const mine = quit ? iki('Direndiğin gün Direndim’e sen dokunursun.', 'You tap I resisted on the day yourself.') : iki('Yaptığın gün Yaptım’a sen dokunursun.', 'You tap I did it on the day yourself.');
  const note = !at ? mine : at.busy ? iki(`“${at.busy}” zincirinden buraya geçer.`, `It moves here from “${at.busy}”.`) : how(at.sister);
  return (
    <View style={{ marginTop: 28 }}>
      <Txt kind="label">{title}</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: -6 }}>
        <Choice on={!value} word={iki('Kendim', 'Myself')} label={`${iki('Kendim işaretlerim', 'I’ll mark it myself')}. ${mine}`} pic={<View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.template, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={23} /></View>} onPress={() => onChange(null)} />
        {list.map(({ sister: s, busy }) => <Choice key={s.id} on={value === s.id} word={short(s)} label={`${s.name}. ${how(s)}${busy ? iki(` Şimdi ${busy} zincirine bağlı.`, ` Now linked to ${busy}.`) : ''}`} pic={<SvgXml aria-hidden xml={logoSvg(s.id)} width={48} height={48} />} onPress={() => onChange(s.id)} />)}
      </View>
      <Txt kind="note" accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>{note}</Txt>
    </View>
  );
}
const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center', gap: 4 },
  pic: { borderWidth: 2.5, borderRadius: 32, padding: 4 },
});
