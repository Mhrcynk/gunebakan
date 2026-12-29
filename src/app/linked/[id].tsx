import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { LinkedRings } from '@/components/Duo';
import { Enter } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { formatWeek, mondayOf, toDay, toISO } from '@/lib/calendar';
import { countIn, goalOf } from '@/lib/chains';
import { celebrate } from '@/lib/sound';
import { useStage } from '@/lib/stage';
import { sharedWeeks } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

/** İkisi de haftayı kapatınca: halkalar birbirine geçer. Her hafta için bir kez */
export default function Linked() {
  const { id, week: asked } = useLocalSearchParams<{ id: string; week?: string }>();
  const { today, dispatch, together } = useStore();
  const chain = useChain(id);
  const { width } = useStage();
  const [f] = useState(chain ? together.friendOf(chain) : null);
  const week = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? toDay(asked) : mondayOf(today);
  useEffect(() => {
    if (!chain?.ortak || !f) return router.replace('/');
    if ((chain.ortak.hafta ?? '') < toISO(week)) dispatch({ type: 'together', id: chain.id, tie: { ...chain.ortak, hafta: toISO(week) } });
    const t = setTimeout(celebrate, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!chain || !f) return null;
  const nth = sharedWeeks(chain, f, today).filter((w) => w <= week).length;
  const r = Math.min(86, (width - 60) / 3.8);
  const days = (name: string, n: number) => `${name} ${n}\u00A0gün`;
  return (
    <Screen ground={color.sand} style={{ flexGrow: 1, justifyContent: 'center' }} footer={<Button title="Tamam" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ alignItems: 'center' }}>
        <LinkedRings r={r} a={{ goal: goalOf(chain, week), pic: together.me.resim }} b={{ goal: goalOf(f.chain, week), pic: f.resim }} />
        <Enter y={12} slow delay={1000}><Txt kind="title" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 26 }}>Halkalarınız{'\n'}birbirine geçti</Txt></Enter>
        <Enter y={12} slow delay={1080}><Txt style={{ textAlign: 'center', marginTop: 12 }}>{days(together.me.ad, countIn(chain, week))}{'\n'}{days(f.ad, countIn(f.chain, week))}</Txt></Enter>
        <Enter y={12} slow delay={1160}><Txt kind="note" style={{ textAlign: 'center', marginTop: 8 }}>{formatWeek(week)}, birlikte kapanan {nth}. hafta</Txt></Enter>
      </View>
    </Screen>
  );
}
