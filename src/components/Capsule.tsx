import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ADLAR, logoSvg, SIRA } from '../../ortak/dock';
import { useLook } from '@/lib/look';
import type { SisterId } from '@/lib/sisters';
import { color, font } from '@/theme';
import { Txt } from './ui';

export const CAPSULE = { w: 300, h: 88 };
/** Tanıtımda üç yan uygulama yan yana: her biri kendi logosu ve kendi adının yazısıyla */
export function Capsule({ k = 1 }: { /** Ölçek */ k?: number }) {
  const { dark } = useLook();
  return (
    <View style={[styles.capsule, { width: CAPSULE.w * k, height: CAPSULE.h * k, borderRadius: (CAPSULE.h * k) / 2, paddingHorizontal: 12 * k }]}>
      {(SIRA as SisterId[]).map((id) => (
        <View key={id} style={styles.cell}>
          <SvgXml xml={logoSvg(id, dark)} width={44 * k} height={44 * k} />
          <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 4 * k, fontFamily: font.heavy, fontSize: 13 * k, lineHeight: 17 * k, letterSpacing: -0.13 * k, textAlign: 'center' }}>{ADLAR[id]}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.white, borderWidth: 1.5, borderColor: color.line, boxShadow: '0 8px 28px rgba(42,36,24,0.08)' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
