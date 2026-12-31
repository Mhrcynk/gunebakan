import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { GroupRing, groupSize, playTime } from '@/components/GroupRing';
import { Enter } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { aimState, isNewlyReady } from '@/lib/aim';
import { formatWeek, mondayOf, toDay, toISO } from '@/lib/calendar';
import { countIn } from '@/lib/chains';
import { celebrate } from '@/lib/sound';
import { useStage } from '@/lib/stage';
import { andList, partsOf, sharedWeeks, shortNames } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';
import { cogul, iki, kacinci } from '../../../ortak/dil';

/** Herkes haftayı kapatınca: paylar sırayla çizilir, grup halkası boyanır. Her hafta için bir kez */
function Linked() {
  const { id, week: asked } = useLocalSearchParams<{ id: string; week?: string }>();
  const { today, dispatch, together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [g] = useState(chain ? together.withOthers(chain) : null);
  const week = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? toDay(asked) : mondayOf(today);
  const [parts] = useState(chain && g ? partsOf(chain, together.me, g, week) : []);
  const after = playTime(parts.length) - 500;
  useEffect(() => {
    if (!chain?.ortak || !g) return router.replace('/');
    if ((chain.ortak.hafta ?? '') < toISO(week)) dispatch({ type: 'together', id: chain.id, tie: { ...chain.ortak, hafta: toISO(week) } });
    const t = setTimeout(celebrate, after);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!chain || !g) return null;
  // Ucundakinin de zamanı geldiyse sıradaki ekran odur
  const next = () => (isNewlyReady(chain, aimState(chain, together.groupOf(chain), today)) ? router.replace({ pathname: '/aim-ready/[id]', params: { id } }) : router.canGoBack() ? router.back() : router.replace('/'));
  const nth = sharedWeeks(chain, g, today).filter((w) => w <= week).length;
  const face = width < 360 ? 46 : 58;
  const r = Math.min(94, (width - 40 - groupSize(0, face)) / 2);
  const names = shortNames(parts.slice(1).map((p) => p.ad));
  return (
    <Screen ground={color.sand} style={{ flexGrow: 1, justifyContent: 'center' }} footer={<Button title={iki('Tamam', 'OK')} onPress={next} />}>
      <View style={{ alignItems: 'center' }}>
        <GroupRing r={r} face={face} slices={parts} edged play label={iki(`${parts.length} kişilik halka kapandı`, `The ring for ${parts.length} people closed`)} />
        <Enter y={12} slow delay={after}><Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 14 }}>{iki('Halkanız kapandı', 'Your shared ring closed')}</Txt></Enter>
        <Enter y={12} slow delay={after + 80}>
          <Txt style={{ textAlign: 'center', marginTop: 8 }}>{parts.length > 2 ? iki(`${andList(['Sen', ...names])}\nbu haftayı kapattınız`, `${andList(['You', ...names])}\nclosed this week`) : iki(`Sen ${countIn(chain, week)}\u00A0gün\n${parts[1]?.ad} ${parts[1] ? countIn(parts[1].chain, week) : 0}\u00A0gün`, `You: ${cogul(countIn(chain, week), 'day')}\n${parts[1]?.ad}: ${cogul(parts[1] ? countIn(parts[1].chain, week) : 0, 'day')}`)}</Txt>
        </Enter>
        <Enter y={12} slow delay={after + 160}><Txt kind="note" style={{ textAlign: 'center', marginTop: 8 }}>{iki(`${formatWeek(week)}, birlikte kapanan ${nth}. hafta`, `${formatWeek(week)}, the ${kacinci(nth)} week you closed together`)}</Txt></Enter>
      </View>
    </Screen>
  );
}

export default withChain(Linked);
