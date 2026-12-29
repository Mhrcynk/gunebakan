import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ADLAR, kapsulEni, logoSvg, OLCU } from '../../ortak/dock';
import type { SisterId } from '@/lib/sisters';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Ekranın altında dockun kapladığı yer. dockRoom ekranın kendi alt boşluğunu da ekler */
export const DOCK_SPACE = 92;
export const dockRoom = (bottom: number) => DOCK_SPACE + Math.max(10, bottom);

/** İçinde yan uygulamaların durduğu ince kapsül: her biri kendi logosu ve kendi adının yazısıyla. Telefon uygulamasının docku ve tanıtım sayfası bunu çizer */
export function Capsule({ ids, k = 1, spoken, onPick }: { ids: SisterId[]; /** Ölçek */ k?: number; spoken?: (id: SisterId) => string; onPick?: (id: SisterId) => void }) {
  return (
    <View style={[styles.capsule, { width: kapsulEni(ids.length) * k, height: OLCU.boy * k, borderRadius: (OLCU.boy * k) / 2, paddingHorizontal: OLCU.yan * k }]}>
      {ids.map((id) => {
        const inside = (
          <>
            <SvgXml xml={logoSvg(id)} width={OLCU.simge * k} height={OLCU.simge * k} />
            <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 4 * k, fontFamily: font.heavy, fontSize: 13 * k, lineHeight: 17 * k, letterSpacing: -0.13 * k, textAlign: 'center' }}>{ADLAR[id]}</Txt>
          </>
        );
        if (!onPick) return <View key={id} style={styles.cell}>{inside}</View>;
        return <Press key={id} to={0.93} accessibilityRole="link" accessibilityLabel={spoken?.(id)} onPress={() => onPick(id)} style={[styles.cell, { height: '100%' }]}>{inside}</Press>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.white, borderWidth: 1.5, borderColor: color.line, boxShadow: '0 8px 28px rgba(42,36,24,0.08)' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
