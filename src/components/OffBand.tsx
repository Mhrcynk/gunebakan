import { View } from 'react-native';

import type { Band } from '@/lib/bands';
import { offWord, type OffKind } from '@/lib/chains';
import { color, font } from '@/theme';
import { Txt } from './ui';

/** Günlerin altında duran yumuşak şerit, sözcüğü ortasında */
export const OffBand = ({ band, left, width, top, height }: { band: Band; left: number; width: number; top: number; height: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left, width, top, height, borderRadius: height / 2, backgroundColor: color.kutu, alignItems: 'center', justifyContent: 'center' }}>
    <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: band.n > 1 ? 13 : width < 34 ? 11 : 12, lineHeight: 18, color: color.mute, textAlign: 'center' }}>{band.word}</Txt>
  </View>
);
/** Bugün iş günü değilse düğmenin yerinde durur. big: öne çıkan zincirde, tam boy */
export const OffWord = ({ kind, width, big }: { kind: OffKind; width?: number; big?: boolean }) => (
  <View style={{ width, minHeight: big ? 64 : 48, borderRadius: 32, alignItems: 'center', justifyContent: 'center', ...(big && { backgroundColor: color.kutu }) }}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: big ? 18 : 16, lineHeight: 22, color: color.mute }}>{offWord(kind)}</Txt></View>
);
