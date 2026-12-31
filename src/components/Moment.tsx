import { View } from 'react-native';

import { DAY, mondayOf } from '@/lib/calendar';
import { countIn, endOf, freeDays, goalOf, type Nudge } from '@/lib/chains';
import { ownWord } from '@/lib/ownWord';
import { worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Enter } from './motion';
import { Button, Card, Txt } from './ui';

/** Uzun aradan sonra ya da yarım kalan haftanın pazarında ana ekranda duran kart. Gün işaretlenince ya da "Tamam" deyince gider */
export function MomentCard({ nudge }: { nudge: Nudge | null }) {
  const { state, today, dispatch } = useStore();
  const chain = nudge && state.chains.find((c) => c.id === nudge.id);
  if (!nudge || !chain) return null;
  const week = mondayOf(today);
  const n = countIn(chain, week);
  const need = goalOf(chain, week) - n;
  const left = freeDays(chain, week, today);
  const away = nudge.kind === 'comeback';
  const body = away
    ? `Şimdiye kadar ${Object.keys(chain.days).length} gün ${chain.quit ? 'direndin' : 'yaptın'}, hepsi duruyor. ${left > need ? `Bu halka hâlâ kapanabilir, ${need} gün yeter.` : left === need ? `Bu halka hâlâ kapanabilir, ${worksIn(chain, week) ? 'bu hafta' : 'pazara kadar'} tam ${left} gün var.` : 'Bu halka yarım kalabilir, olsun. Zincir dönünce sürer.'}`
    : `${n ? `Bu hafta ${n} gün ${chain.quit ? 'direndin' : 'yaptın'}.` : 'Bu hafta boş kaldı, öyle kalsın.'}${endOf(chain) > today + DAY ? ' Yarın yeni halka başlıyor.' : ''}`;
  const word = ownWord(chain, today);
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{away ? `${chain.name} seni bekliyor` : chain.name}</Txt>
          <Txt style={{ marginTop: 2 }}>{body}</Txt>
          {!!word && (
            <>
              <Txt kind="note" style={{ marginTop: 10 }}>{word.from}</Txt>
              <Txt style={{ fontFamily: font.heavy, color: color.own }}>“{word.text}”</Txt>
            </>
          )}
        </View>
        <Button small look="text" title="Tamam" accessibilityLabel={`${chain.name} kartını kapat`} onPress={() => dispatch(away ? { type: 'sawComeback', id: chain.id, today } : { type: 'sawSunday', today })} style={{ alignSelf: 'flex-start', marginLeft: -8, marginTop: 4 }} />
      </Card>
    </Enter>
  );
}
