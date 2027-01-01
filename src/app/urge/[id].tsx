import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { DALGA, DALGA_BOY, DALGA_EN, dalgaBoyu, dalgaEgrisi, dalgaHaftalari, dalgaNokta, dalgaSozu, dalgaTepe } from '../../../ortak/dalga';
import { withChain } from '@/components/Gone';
import { Back, BAR, Corner, EDGE, Title } from '@/components/Head';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { WeekWaves } from '@/components/WeekWaves';
import { toISO } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { ownWord } from '@/lib/ownWord';
import { endWave, nextWave, startWave, waveCount } from '@/lib/urge';
import { useChain, useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

/** Söz verilmez: sigara dışındaki alışkanlıkta isteğin ne zaman dineceği bilinmez */
const say = (): [string, string][] => [
  [iki('Dur, bir bak.', 'Stop and look.'), iki('Canın çekti, hemen uymak zorunda değilsin.', 'You have a craving, you don’t have to follow it right away.')],
  [iki('Buradasın.', 'You’re here.'), iki('Şu an başka bir şey yapman gerekmiyor.', 'You don’t need to do anything else right now.')],
  [iki('Geçti mi?', 'Did it pass?'), iki('Geçtiyse dokun, sürüyorsa bir tur daha.', 'If it did, tap. If it’s still here, one more round.')],
];
const again = (): [string, string] => [iki('Yeni bir dalga.', 'A new wave.'), iki('Bu kez yerini değiştir: kalk, su iç, biraz yürü.', 'This time change your place: get up, drink water, walk a little.')];
const HATCH = Array.from({ length: Math.ceil((DALGA_EN + DALGA_BOY) / 20) }, (_, i) => `M${i * 20 - DALGA_BOY} ${DALGA_BOY}L${i * 20} 0`).join('');

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bırakma zincirinde canı çektiği an: dalga geçene kadar ekranda durur. Sigara zinciri Sigarayı Bırak'a bağlıysa orası açılır (openUrge) */
function Urge() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, today, dispatch } = useStore();
  const chain = useChain(id)!;
  const [wave, setWave] = useState(() => startWave(id));
  const [now, setNow] = useState(() => Date.now());
  const [took, setTook] = useState<number | null>(null);
  const { width } = useStage();
  useEffect(() => {
    if (took !== null) return;
    const t = setInterval(() => setNow(Date.now()), 400);
    return () => clearInterval(t);
  }, [took]);

  const passed = () => {
    setTook(Math.round((Date.now() - wave.t) / 60000));
    dispatch({ type: 'wave', id, day: toISO(today) });
    endWave();
  };
  if (took !== null) {
    const weeks = dalgaHaftalari(chain.waves ?? {}, Object.keys(chain.waves ?? {}).sort()[0] ?? toISO(today), toISO(today));
    const total = waveCount(chain);
    const less = dalgaSozu(weeks);
    return (
      <Screen ground={color.sand} footer={<Button title={iki('Tamam', 'OK')} onPress={leave} />}>
        <View accessibilityLiveRegion="polite">
          <Title style={{ marginTop: BAR }}>{iki('Geçti.', 'It passed.')}</Title>
          <Txt style={{ fontSize: 18, lineHeight: 26, marginTop: 4 }}>{took < 1 ? iki('Bir dakikadan kısa sürdü.', 'It took less than a minute.') : iki(`${took} dakika sürdü.`, `It took ${cogul(took, 'minute')}.`)}</Txt>
        </View>
        {/* Tek haftanın tepesi bir şey anlatmaz */}
        {weeks.length > 1 && <View style={{ marginTop: 32 }}><WeekWaves width={width - EDGE * 2} weeks={weeks} /></View>}
        <Txt kind="strong" style={{ marginTop: weeks.length > 1 ? 18 : 28 }}>{total === 1 ? iki('İlk dalgan geçti.', 'Your first wave passed.') : iki(`Şimdiye kadar ${total} dalga geçti.`, `${cogul(total, 'wave')} passed so far.`)}</Txt>
        {!!less && <Txt style={{ marginTop: 2 }}>{less}</Txt>}
      </Screen>
    );
  }

  const p = (now - wave.turn) / 1000 / DALGA;
  const step = p < 0.4 ? 0 : p < 1 ? 1 : 2;
  const [title, body] = wave.n > 1 && step === 0 ? again() : say()[step];
  const word = ownWord(chain, today, state.cumleler);
  const h = dalgaBoyu(wave.n);
  const x = dalgaNokta(p);
  const line = dalgaEgrisi(0, DALGA_EN, h);
  const area = `M0 ${DALGA_BOY}L${line}L${DALGA_EN} ${DALGA_BOY}Z`;
  const minutes = Math.floor((now - wave.t) / 60000);
  return (
    <Screen
      ground={color.sand}
      footer={
        <>
          <Button title={iki('Geçti', 'It passed')} onPress={passed} />
          <Button look="text" title={iki('Hâlâ sürüyor', 'Still here')} onPress={() => { setWave(nextWave(wave)); setNow(Date.now()); }} />
        </>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', height: BAR }}>
        <Txt kind="strong" numberOfLines={1} style={{ flex: 1 }}>{chain.name}</Txt>
        <Corner><Back icon="close" onPress={() => { endWave(); leave(); }} style={{ marginLeft: 0 }} /></Corner>
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 84 }}>
        <Txt kind="title" accessibilityRole="header" style={{ marginTop: 10 }}>{title}</Txt>
        <Txt style={{ marginTop: 4 }}>{body}</Txt>
      </View>
      {word && (
        <View accessible style={{ marginTop: 10 }}>
          <Txt numberOfLines={5} style={{ fontFamily: font.heavy, fontSize: 19, lineHeight: 27, color: color.own }}>“{word.text}”</Txt>
          <Txt kind="note" style={{ marginTop: 2 }}>{word.from}</Txt>
        </View>
      )}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginHorizontal: -EDGE, marginTop: 24 }}>
        <Svg width={width} height={(width * DALGA_BOY) / DALGA_EN} viewBox={`0 0 ${DALGA_EN} ${DALGA_BOY}`}>
          <Defs>
            <ClipPath id="dalga"><Path d={area} /></ClipPath>
            <ClipPath id="gelinen"><Rect width={x} height={DALGA_BOY} /></ClipPath>
          </Defs>
          <Path d={area} fill={color.tint} />
          <G clipPath="url(#gelinen)"><G clipPath="url(#dalga)"><Path d={HATCH} stroke={color.hatch} strokeWidth={8} /></G></G>
          <Path d={`M${line}`} fill="none" stroke={color.faint} strokeWidth={5} />
          <G clipPath="url(#gelinen)"><Path d={`M${line}`} fill="none" stroke={color.ink} strokeWidth={7} /></G>
          <Circle cx={x} cy={dalgaTepe(x, h)} r={13} fill={color.sun} stroke={color.ink} strokeWidth={5} />
        </Svg>
      </View>
      <Txt kind="note" style={{ textAlign: 'center', marginTop: 10 }}>{minutes < 1 ? iki('Az önce başladı', 'It just started') : iki(`${minutes} dakikadır buradasın`, `You’ve been here for ${cogul(minutes, 'minute')}`)}</Txt>
    </Screen>
  );
}
export default withChain(Urge);
