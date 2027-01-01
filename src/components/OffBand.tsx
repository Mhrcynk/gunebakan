import { View } from 'react-native';

import type { Band } from '@/lib/bands';
import { offWord, type OffKind } from '@/lib/chains';
import { color, font } from '@/theme';
import { Txt } from './ui';

/** Günlerin altında duran yumuşak şerit, sözcüğü ortasında */
export const OffBand = ({ band, left, width, top, height }: { band: Band; left: number; width: number; top: number; height: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left, width, top, height, borderRadius: height / 2, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center' }}>
    <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: band.n > 1 ? 13 : width < 34 ? 10.5 : 12, lineHeight: 18, color: color.mute, textAlign: 'center' }}>{band.word}</Txt>
  </View>
);
/** Bugün iş günü değilse düğmenin yerinde durur */
export const OffWord = ({ kind, width }: { kind: OffKind; width?: number }) => (
  <View style={{ width, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: color.mute }}>{offWord(kind)}</Txt></View>
);
