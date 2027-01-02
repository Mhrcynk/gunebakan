import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { OLCU, yerAdi } from '../../ortak/dock';
import { goTab, TabId, tabOf, TABS } from '@/lib/tabs';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';
import { iki } from '../../ortak/dil';

export { DOCK_SPACE, dockRoom } from './dockSize';
export type DockProps = { width: number; /** Ekranın alt boşluğu */ bottom: number; /** Tarayıcıda çubuğun ortası, verilmezse ekranın ortası */ middle?: number; /** Seçili yer, verilmezse adresten bulunur */ tab?: TabId; /** Zaten bu yerdeyken dokunulunca */ onAgain?: () => void };

/** Alttaki dört yer, telefon uygulamasında. Tarayıcıdaki karşılığı Dock.web.tsx */
export function Dock({ bottom, tab: own, onAgain }: DockProps) {
  const { together } = useStore();
  const path = usePathname();
  const tab = own ?? tabOf(path);
  const calls = together.calls.length;
  return (
    <View accessibilityRole="tablist" accessibilityLabel={iki('Ana bölümler', 'Main sections')} style={[styles.bar, { bottom: Math.max(OLCU.alt, bottom) }]}>
      {TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Press key={t.id} to={0.94} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={yerAdi(t, calls)} onPress={() => goTab(t.id, path, onAgain)} style={[styles.tab, on && { backgroundColor: color.bas }]}>
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: 16, lineHeight: 21, color: on ? color.onBas : color.mute, fontFamily: on ? font.bold : font.heavy }}>{t.ad}</Txt>
            {t.id === 'birlikte' && calls > 0 && <View style={styles.dot} />}
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 16, right: 16, height: OLCU.boy, borderRadius: OLCU.boy / 2, padding: 4, flexDirection: 'row', backgroundColor: color.kutu },
  tab: { flex: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 8, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: color.dolgu },
});
