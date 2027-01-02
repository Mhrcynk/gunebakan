import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withChain } from '@/components/Gone';
import { Tip, Waiting } from '@/components/Aim';
import { Aura } from '@/components/Aura';
import { Avatar } from '@/components/Avatar';
import { GroupShape } from '@/components/GroupRing';
import { Enter } from '@/components/motion';
import { RingShape } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { aimState, seenKey } from '@/lib/aim';
import { layoutFor, linksOf } from '@/lib/layout';
import { celebrate } from '@/lib/sound';
import { useStage } from '@/lib/stage';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

const BOX = { circle: 412, eight: 640, one: 430 } as const;

/** Son halka da kapandı: ucundakinin zamanı geldi. Herkese bir kez çıkar */
function AimReadyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { together } = useStore();
  const chain = useChain(id);
  return !chain ? null : !chain.ortak?.kod || together.groupOf(chain) ? <AimReady key={id} id={id} /> : <Waiting onBack={() => router.replace('/')} />;
}

function AimReady({ id }: { id: string }) {
  const { today, dispatch, together } = useStore();
  const chain = useChain(id);
  const insets = useSafeAreaInsets();
  const { width, height } = useStage();
  const g = chain ? together.groupOf(chain) : null;
  const [s] = useState(chain ? aimState(chain, g, today) : null);
  useEffect(() => {
    if (!s) return;
    dispatch({ type: 'sawAim', id, key: seenKey(s.aim) });
    const t = setTimeout(celebrate, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!chain || !s) return <Redirect href="/" />;
  const people = g?.mates.length ? [together.me, ...g.mates] : [];
  const { n } = s.aim;
  const l = layoutFor(n);
  const box = BOX[l.kind];
  const sky = Math.min(width, Math.max(220, height - insets.top - insets.bottom - 330), 420);
  const c = box / 2;
  // Işınlar en üstteki halkanın dışında durur
  const tip = l.spots.reduce((a, b) => (b.y < a.y ? b : a));
  const inside = l.kind === 'circle' && n > 2;
  const faces = (size: number, wrap: number) => (
    <View style={{ width: wrap, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>{people.map((p, i) => <Avatar key={i} pic={p.resim} size={size} />)}</View>
  );
  return (
    <Screen
      top={
        <View style={{ paddingTop: insets.top, alignItems: 'center' }}>
          <Aura id="uc" top={insets.top + sky / 2} power={0.85} />
          <Enter y={8} slow>
            <View style={{ width: sky, height: sky, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="image" accessibilityLabel={iki(`${n} halka da kapandı`, `All ${cogul(n, 'ring')} closed`)}>
              <Svg aria-hidden width={sky} height={sky} viewBox={`0 0 ${box} ${box}`} style={{ position: 'absolute' }}>
                <Path d={linksOf(l, c, c + 14)} stroke={color.kor} strokeWidth={l.kind === 'eight' ? 3 : 5} strokeLinecap="round" />
                {l.spots.map((p, i) => (
                  <G key={i}>
                    {people.length > 1 ? <GroupShape cx={c + p.x} cy={c + 14 + p.y} r={l.radius} slices={people.map(() => ({ q: 1 }))} /> : <RingShape cx={c + p.x} cy={c + 14 + p.y} r={l.radius} n={chain.goal} goal={chain.goal} bare />}
                  </G>
                ))}
                <Tip cx={c + tip.x} cy={c + 14 + tip.y} r={l.radius * 1.32} width={Math.max(3, l.radius * 0.17)} />
              </Svg>
              {inside && people.length > 1 && faces(sky * 0.115, sky * 0.27)}
            </View>
          </Enter>
        </View>
      }
      footer={
        <>
          <Button title={iki('Gününü seç', 'Pick your day')} onPress={() => router.replace({ pathname: '/aim-day/[id]', params: { id } })} />
          <Button title={people.length ? iki('Sonra seçeriz', 'We’ll pick later') : iki('Sonra seçerim', 'I’ll pick later')} look="text" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </>
      }
    >
      <Enter y={12} slow delay={250}><Txt kind="display" accessibilityRole="header" style={{ textAlign: 'center' }}>{iki('Zamanı geldi', 'It’s time')}</Txt></Enter>
      <Enter y={12} slow delay={330}><Txt style={{ fontFamily: font.heavy, fontSize: 20, lineHeight: 27, textAlign: 'center', marginTop: 4 }}>{s.aim.ad}</Txt></Enter>
      <Enter y={12} slow delay={410}>
        <Txt kind="note" style={{ textAlign: 'center', marginTop: 6 }}>{people.length ? iki(`${n} haftayı birlikte kapattınız.`, `You closed ${cogul(n, 'week')} together.`) : iki(`${chain.name} zincirinde ${n} halka kapattın.`, `${chain.name}: you closed ${cogul(n, 'ring')}.`)}</Txt>
        {!inside && people.length > 1 && <View style={{ alignItems: 'center', marginTop: 12 }}>{faces(40, 240)}</View>}
      </Enter>
    </Screen>
  );
}

export default withChain(AimReadyScreen);
