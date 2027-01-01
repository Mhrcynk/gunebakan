import { useMemo, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../../ortak/dock';
import { Box } from '@/components/Box';
import { Screen } from '@/components/Screen';
import { TabHead } from '@/components/Head';
import { Collapse } from '@/components/motion';
import { Row } from '@/components/Row';
import { Button, Txt } from '@/components/ui';
import { useLook } from '@/lib/look';
import { savings } from '@/lib/savings';
import { openSister } from '@/lib/openSister';
import { mondayOf, toISO } from '@/lib/calendar';
import { freshId, noteOf, Sister, SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { iki, sayi } from '../../../ortak/dil';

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
 * Üç yan uygulama, Bugün'deki zincirler gibi kendi kutusunda: ne işe yaradığı, kendi renginde düğmesi.
 * Üç kutu hep aynı yükseklikte durur: metin uygulamaya ve haftaya göre değişmez, zincirin adı tek satırda kalır (31 Aralık 2026). Haftada yapılan iş zincirin ekranındadır.
 * Zincire kendiliğinden bağlanmaz: başlanmış uygulamanın altındaki anahtarla kişi açar, hangi zincir olduğunu seçer (31 Aralık 2026)
 */
export default function Apps() {
  const { state, today, cloud, dispatch } = useStore();
  const { dark, scale } = useLook();
  // Dar ekranda ya da büyük yazıda düğme adın yanına sığmaz, altına iner
  const saved = useMemo(() => {
    if (cloud.status === 'in') return cloud.savings;
    if (Platform.OS !== 'web' || cloud.status === 'loading') return;
    try {
      return savings(JSON.parse(localStorage.getItem('gecer/v1') ?? 'null'), true);
    } catch {
      return;
    }
  }, [cloud]);
  const week = toISO(mondayOf(today));
  const slim = useWindowDimensions().width < 370 || scale > 1.1;
  /** Hangi uygulama için zincir seçiliyor */
  const [asking, setAsking] = useState<SisterId | null>(null);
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
      <TabHead title={iki('Uygulamalar', 'Apps')} />
      <Txt style={{ marginTop: 6, marginBottom: 6 }}>{iki(`Üç alışkanlık için üç yardımcı.${Platform.OS === 'web' ? ' İstersen orada yaptığın gün zincirine de işlenir.' : ''}`, `Three helpers for three habits.${Platform.OS === 'web' ? ' If you like, a day you do there is marked in your chain too.' : ''}`)}</Txt>
      {SISTERS.map((s) => {
        const own = cloud.sisters[s.id];
        const recent = noteOf(own, 'haftalar', week);
        const month = !recent && noteOf(own, 'aylar', week.slice(0, 7));
        const money = s.id === 'gecer' && saved !== undefined ? `${sayi(saved)} TL` : '';
        const activity = money || recent || month;
        const chain = state.chains.find((c) => c.id === own?.zincir && !c.archived);
        const begun = !!activity || here(s) || !!own?.haftalar;
        // Seçim yan uygulama açılınca işler, o zamana kadar bunu söyler
        const waits = !!own?.istek && own.istek.z > (own.z ?? 0);
        const taken = SISTERS.map((o) => (o.id === s.id ? '' : cloud.sisters[o.id]?.zincir));
        const free = state.chains.filter((c) => !c.archived && !!c.quit === !!s.chain.quit && !taken.includes(c.id));
        return (
          <Box rows key={s.id} style={{ marginTop: 14, backgroundColor: color[s.id] }}>
            <View style={{ flexDirection: 'row', flexWrap: slim ? 'wrap' : 'nowrap', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <SvgXml xml={logoSvg(s.id, dark)} width={44} height={44} />
              <View style={{ flex: 1, minWidth: slim ? 120 : 0 }}>
                <Txt kind="strong" accessibilityRole="header" aria-level={2} style={{ fontSize: 17 }}>{s.name}</Txt>
                <Txt kind="note" style={{ color: color.ink }}>{s.about}</Txt>
              </View>
              <Button small accessibilityRole="link" title={begun ? iki('Devam et', 'Continue') : iki('Başla', 'Start')} accessibilityLabel={`${s.name}: ${begun ? iki('devam et', 'continue') : iki('başla', 'start')}`} hue={{ boya: color[`${s.id}Boya`], tara: color[`${s.id}Tara`] }} onPress={() => openSister(s)} style={slim && { flexGrow: 1 }} />
            </View>
            {!!activity && (
              <View style={{ backgroundColor: color.kutu, padding: 12, borderRadius: 14, marginBottom: 14 }}>
                <Txt kind="note">{money ? iki('Kumbaranda', 'Your savings') : recent ? iki('Bu hafta', 'This week') : iki('Bu ay', 'This month')}</Txt>
                <Txt numberOfLines={3} style={{ fontFamily: font.strong }}>{activity}</Txt>
              </View>
            )}
            {begun && Platform.OS === 'web' && (
              <View style={{ borderTopWidth: 1, borderColor: color.line }}>
                <Row
                  bare
                  on={!!chain || asking === s.id}
                  title={chain ? (waits ? iki('Uygulamayı açınca işlenir', 'Will count once you open the app') : iki('Zincirine işlenir', 'Counts in your chain')) : iki('Zincirine işlensin', 'Count it in your chain')}
                  note={chain ? chain.name : asking === s.id ? iki('Hangi zincire işlensin?', 'Which chain should it count in?') : iki('Hangi zincir olduğunu sorar', 'You’ll choose the chain')}
                  oneLine
                  onPress={() => (chain ? pick(s, '') : setAsking(asking === s.id ? null : s.id))}
                />
                <Collapse open={!chain && asking === s.id}>
                  <View style={{ gap: 8, paddingBottom: 14 }}>
                    {free.map((c) => <Button key={c.id} small look="outline" title={c.name} accessibilityLabel={iki(`${c.name} zincirine işlensin`, `Count it in the chain ${c.name}`)} onPress={() => pick(s, c.id)} />)}
                    <Button small look="text" title={iki(`Yeni ${s.chain.name} zinciri aç`, `Start a new “${s.chain.name}” chain`)} onPress={() => open(s)} />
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
