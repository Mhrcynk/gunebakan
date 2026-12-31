import { useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../../ortak/dock';
import { Box } from '@/components/Box';
import { Screen } from '@/components/Screen';
import { TabHead } from '@/components/Head';
import { Collapse } from '@/components/motion';
import { Row } from '@/components/Row';
import { Button, Txt } from '@/components/ui';
import { mondayOf, toISO } from '@/lib/calendar';
import { goalText } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { openSister } from '@/lib/openSister';
import { freshId, Sister, SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color } from '@/theme';

/** Girişsiz kullanılıyorsa kaydı yalnızca bu cihazdadır */
const here = (s: Sister) => {
  if (Platform.OS !== 'web') return false;
  try {
    return !!localStorage.getItem(`${s.id}/v1`);
  } catch {
    return false;
  }
};

/**
 * Üç yan uygulama, Bugün'deki zincirler gibi kendi kutusunda: bu hafta orada ne yapıldı, kendi renginde düğmesi.
 * Zincire kendiliğinden bağlanmaz: başlanmış uygulamanın altındaki anahtarla kişi açar, hangi zincir olduğunu seçer (31 Aralık 2026)
 */
export default function Apps() {
  const { state, today, cloud, dispatch } = useStore();
  const { dark, scale } = useLook();
  // Dar ekranda ya da büyük yazıda düğme adın yanına sığmaz, altına iner
  const slim = useWindowDimensions().width < 350 || scale > 1.1;
  /** Hangi uygulama için zincir seçiliyor */
  const [asking, setAsking] = useState<SisterId | null>(null);
  const week = toISO(mondayOf(today));
  const pick = (s: Sister, id: string) => {
    cloud.linkSister(s.id, id);
    setAsking(null);
  };
  const open = (s: Sister) => {
    const id = freshId(s, state.chains);
    dispatch({ type: 'add', id, draft: { ...s.chain, why: '', title: '', weeks: null, start: today }, today });
    pick(s, id);
  };
  return (
    <Screen>
      <TabHead title="Uygulamalar" />
      <Txt style={{ marginTop: 6, marginBottom: 6 }}>Üç alışkanlık için üç yardımcı.{Platform.OS === 'web' ? ' İstersen orada yaptığın gün zincirine de işlenir.' : ''}</Txt>
      {SISTERS.map((s) => {
        const own = cloud.sisters[s.id];
        const chain = state.chains.find((c) => c.id === own?.zincir && !c.archived);
        const done = own?.haftalar?.[week];
        const begun = here(s) || !!own?.haftalar;
        // Seçim yan uygulama açılınca işler, o zamana kadar bunu söyler
        const waits = !!own?.istek && own.istek.z > (own.z ?? 0);
        const taken = SISTERS.map((o) => (o.id === s.id ? '' : cloud.sisters[o.id]?.zincir));
        const free = state.chains.filter((c) => !c.archived && !!c.quit === !!s.chain.quit && !taken.includes(c.id));
        return (
          <Box rows key={s.id} style={{ marginTop: 12 }}>
            <View style={{ flexDirection: 'row', flexWrap: slim ? 'wrap' : 'nowrap', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <SvgXml xml={logoSvg(s.id, dark)} width={50} height={50} />
              <View style={{ flex: 1, minWidth: slim ? 120 : 0 }}>
                <Txt kind="strong" accessibilityRole="header" aria-level={2} style={{ fontSize: 18 }}>{s.name}</Txt>
                <Txt kind="note">{done ? `Bu hafta: ${done}` : s.about}</Txt>
              </View>
              <Button small accessibilityRole="link" title={begun ? 'Devam et' : 'Başla'} accessibilityLabel={`${s.name}: ${begun ? 'devam et' : 'başla'}`} hue={{ boya: color[`${s.id}Boya`], tara: color[`${s.id}Tara`] }} onPress={() => openSister(s)} style={slim && { flexGrow: 1 }} />
            </View>
            {begun && Platform.OS === 'web' && (
              <View style={{ borderTopWidth: 1, borderColor: color.line }}>
                <Row
                  bare
                  on={!!chain || asking === s.id}
                  title={chain ? `${chain.name} zincirine işlenir` : 'Zincirine işlensin'}
                  note={chain ? (waits ? 'Uygulamayı açınca yaptığın günler de gelir' : `${goalText(chain.goal)}, ${chain.time}`) : asking === s.id ? 'Hangi zincire işlensin?' : 'Açınca hangi zincir olduğunu sorar'}
                  onPress={() => (chain ? pick(s, '') : setAsking(asking === s.id ? null : s.id))}
                />
                <Collapse open={!chain && asking === s.id}>
                  <View style={{ gap: 8, paddingBottom: 14 }}>
                    {free.map((c) => <Button key={c.id} small look="outline" title={c.name} accessibilityLabel={`${c.name} zincirine işlensin`} onPress={() => pick(s, c.id)} />)}
                    <Button small look="text" title={`Yeni ${s.chain.name} zinciri aç`} onPress={() => open(s)} />
                  </View>
                </Collapse>
              </View>
            )}
          </Box>
        );
      })}
    </Screen>
  );
}
