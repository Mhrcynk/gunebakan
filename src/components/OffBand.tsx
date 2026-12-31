import { View } from 'react-native';

import { DAY, Day, toDay, toISO } from '@/lib/calendar';
import { type Chain, endOf, offWord } from '@/lib/chains';
import { holidayOf, offOf } from '@/lib/workdays';
import { color, font } from '@/theme';
import { Txt } from './ui';

export type Band = { /** Haftanın kaçıncı günü */ i: number; n: number; kind: 'tatil' | 'izin'; word: string };
/** Haftanın iş günlerindeki tatil ve izinler, arka arkaya olanlar tek şerit. İşaretlenen gün şeride girmez */
export const bandsOf = (chain: Chain, week: Day): Band[] => {
  const out: Band[] = [];
  for (let i = 0; i < 5; i++) {
    const day = week + i * DAY;
    const kind = day < toDay(chain.start) || day >= endOf(chain) || chain.days[toISO(day)] ? null : offOf(chain, day);
    if (kind !== 'tatil' && kind !== 'izin') continue;
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.i + last.n === i) last.n++;
    else out.push({ i, n: 1, kind, word: '' });
  }
  return out.map((b) => {
    const name = holidayOf(week + b.i * DAY) ?? '';
    const feast = /^(Ramazan|Kurban)/.test(name);
    return { ...b, word: b.kind === 'izin' ? (b.n > 2 ? 'yıllık izin' : 'izin') : feast && b.n > 1 ? (b.n > 3 ? name : 'bayram') : 'tatil' };
  });
};
/** Günlerin altında duran yumuşak şerit, sözcüğü ortasında */
export const OffBand = ({ band, left, width, top, height }: { band: Band; left: number; width: number; top: number; height: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left, width, top, height, borderRadius: height / 2, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center' }}>
    <Txt numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: band.n > 1 ? 13 : width < 34 ? 10.5 : 12, lineHeight: 18, color: color.mute, textAlign: 'center' }}>{band.word}</Txt>
  </View>
);
/** Bugün iş günü değilse düğmenin yerinde durur */
export const OffWord = ({ kind, width }: { kind: keyof typeof offWord; width?: number }) => (
  <View style={{ width, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}><Txt maxFontSizeMultiplier={1.1} style={{ fontFamily: font.heavy, fontSize: 14.5, lineHeight: 20, color: color.mute }}>{offWord[kind]}</Txt></View>
);
