import { View } from 'react-native';

import { DAY, mondayOf } from '@/lib/calendar';
import { type Chain, countIn, endOf, freeDays, type Goal, goalOf, type Nudge } from '@/lib/chains';
import { ownWord } from '@/lib/ownWord';
import { worksIn } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { Enter } from './motion';
import { Button, Card, Txt } from './ui';

/** "3 gün", "2 ya da 3 gün", "1 ile 4 gün arası" */
export const didText = (did: number[]) => {
  const [low, high] = [Math.min(...did), Math.max(...did)];
  return low === high ? `${low} gün` : high - low === 1 ? `${low} ya da ${high} gün` : `${low} ile ${high} gün arası`;
};
/** Üç hafta yarım kalan zincirde: halka yapabildiği kadar günde kapansın mı? */
function Easier({ nudge, chain }: { nudge: Extract<Nudge, { kind: 'easier' }>; chain: Chain }) {
  const { today, dispatch } = useStore();
  const answer = (goal: Goal | null) => dispatch({ type: 'easier', id: chain.id, goal, today });
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{chain.name}</Txt>
          <Txt style={{ marginTop: 2 }}>{`Üç haftadır ${chain.goal}${worksIn(chain, mondayOf(today)) ? ' iş günü' : ' gün'} yerine ${didText(nudge.did)} yapıyorsun. Halkan yarından başlayarak ${nudge.goal} günde kapansın mı?`}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button small title={`${nudge.goal} gün olsun`} accessibilityLabel={`${chain.name}: halkam haftada ${nudge.goal} günde kapansın`} onPress={() => answer(nudge.goal)} />
          <Button small look="text" title="Böyle kalsın" accessibilityLabel={`${chain.name}: haftada ${chain.goal} gün kalsın`} onPress={() => answer(null)} />
        </View>
      </Card>
    </Enter>
  );
}

/** Uzun aradan sonra ya da yarım kalan haftanın pazarında ana ekranda duran kart. Gün işaretlenince ya da "Tamam" deyince gider */
export function MomentCard({ nudge }: { nudge: Nudge | null }) {
  const { state, today, dispatch } = useStore();
  const chain = nudge && state.chains.find((c) => c.id === nudge.id);
  if (!nudge || !chain) return null;
  if (nudge.kind === 'easier') return <Easier nudge={nudge} chain={chain} />;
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
