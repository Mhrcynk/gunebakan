import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { OLCU, yerAdi, yerSvg } from '../../ortak/dock';
import { useLook } from '@/lib/look';
import { goTab, TabId, tabOf, TABS } from '@/lib/tabs';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { dockRoom } from './dockSize';
import { Press } from './motion';
import { Txt } from './ui';
import { iki } from '../../ortak/dil';

export { DOCK_SPACE, dockRoom } from './dockSize';
export type DockProps = { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Zemin rengi */ ground?: string; /** Tarayıcıda çubuğun ortası, verilmezse ekranın ortası */ middle?: number; /** Seçili yer, verilmezse adresten bulunur */ tab?: TabId; /** Zaten bu yerdeyken dokunulunca */ onAgain?: () => void };

/** Alttaki dört yer, telefon uygulamasında. Tarayıcıdaki karşılığı Dock.web.tsx */
export function Dock({ bottom, ground = color.white, tab: own, onAgain }: DockProps) {
  const { together } = useStore();
  const path = usePathname();
  const { dark } = useLook();
  const tab = own ?? tabOf(path);
  const calls = together.calls.length;
  return (
    <View accessibilityRole="tablist" accessibilityLabel={iki('Ana bölümler', 'Main sections')} style={[styles.bar, { height: dockRoom(bottom), paddingBottom: Math.max(OLCU.alt, bottom), backgroundColor: ground }]}>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Press key={t.id} to={0.94} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={yerAdi(t, calls)} onPress={() => goTab(t.id, path, onAgain)} style={styles.tab}>
            <View>
              <SvgXml xml={yerSvg(t.id, on, dark)} width={OLCU.simge} height={OLCU.simge} />
              {t.id === 'birlikte' && calls > 0 && <View style={[styles.dot, { borderColor: ground }]} />}
            </View>
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: 12.5, lineHeight: 16, color: on ? color.ink : color.mute, ...(on && { fontFamily: font.heavy }) }}>{t.ad}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 6, borderTopWidth: 1, borderColor: color.line },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dot: { position: 'absolute', top: -2, right: -8, width: 10, height: 10, borderRadius: 5, borderWidth: 2, backgroundColor: color.deep },
});
