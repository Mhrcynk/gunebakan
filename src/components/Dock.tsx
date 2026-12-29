import { useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ADLAR, dockHazirla, dockSakla, dockVerisi, gorunen, gunesSvg, halkalar, kucukSvg, SAG, SOL, sozle } from '../../ortak/dock';
import { toISO } from '@/lib/calendar';
import { openSister } from '@/lib/openSister';
import { SisterId, SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Ana ekranın altında kapladığı yer, güneşin taşan kısmı dahil. Ekranın kendi alt boşluğu ayrıca eklenir */
export const DOCK_SPACE = 106;

/** Ana ekranın altındaki dock: güneş ortada, yan uygulamalar iki yanında. Çizim ve hesap ortak/dock.js içinde, yan uygulamalar da onu kullanır */
export function Dock({ width, bottom, onHome }: { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Güneşe dokunulunca: zaten buradasın, başa dön */ onHome: () => void }) {
  const { state, today, cloud } = useStore();
  const day = toISO(today);
  const data = useMemo(() => dockVerisi(state.chains, cloud.sisters, day), [state.chains, cloud.sisters, day]);
  const waiting = cloud.status === 'loading' || cloud.fetching;
  // Yan uygulamalar aynı kaydı okur, açılır açılmaz doğru halkayla çizilirler
  useEffect(() => {
    if (Platform.OS === 'web' && !waiting) dockSakla({ veri: data, ayar: state.dock });
  }, [data, state.dock, waiting]);
  useEffect(() => {
    if (Platform.OS === 'web') dockHazirla('gunebakan', state.dock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rings = halkalar(data, day);
  const tight = width <= 350;
  const small = tight ? 46 : 50;
  const big = tight ? 76 : 84;
  const label = { fontSize: tight ? 10.4 : 12, lineHeight: tight ? 14 : 16, color: color.mute, textAlign: 'center' } as const;
  const side = (ids: string[]) => (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {(gorunen(ids, state.dock) as SisterId[]).map((id) => (
        <Press key={id} to={0.93} accessibilityRole="link" accessibilityLabel={sozle(id, rings[id])} onPress={() => openSister(SISTERS.find((s) => s.id === id)!)} style={{ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'flex-end' }}>
          <SvgXml xml={kucukSvg(id, rings[id])} width={small} height={small} />
          <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={label}>{ADLAR[id]}</Txt>
        </Press>
      ))}
    </View>
  );
  return (
    <View accessibilityRole={Platform.OS === 'web' ? ('navigation' as never) : undefined} accessibilityLabel="Uygulamalar" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 4, paddingBottom: Math.max(10, bottom), backgroundColor: color.white, borderTopWidth: 2, borderColor: color.line }}>
      {side(SOL)}
      <Press to={0.95} accessibilityRole="link" accessibilityState={{ selected: true }} accessibilityLabel={sozle('gunebakan', rings.gunebakan)} onPress={onHome} style={{ width: tight ? 78 : 92, minHeight: 72, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ marginTop: tight ? -30 : -34, marginBottom: 1 }}><SvgXml xml={gunesSvg()} width={big} height={big} /></View>
        <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[label, { fontFamily: font.heavy, fontSize: tight ? 12.5 : 13.5, lineHeight: 18, color: color.ink }]}>{ADLAR.gunebakan}</Txt>
      </Press>
      {side(SAG)}
    </View>
  );
}
