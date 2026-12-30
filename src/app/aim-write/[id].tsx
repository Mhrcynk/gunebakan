import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { AimRings, Waiting } from '@/components/Aim';
import { Press, Shake, Swap } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Field, fit, Icon, IconButton, Txt } from '@/components/ui';
import { Aim, aimOf, aimWeek, closedFor, firstCounted, lastDayOfWeek, mostFor, NAME_MAX } from '@/lib/aim';
import { formatDay, toISO } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { newId, useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color, font } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Zincir ve ortak kayıt gelmeden form kurulmaz: yoksa var olan hedefin üstüne boş form yazılırdı */
function AimWriteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { together } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  if (!chain.ortak?.kod || together.groupOf(chain)) return <AimWrite key={id} id={id} />;
  return <Waiting onBack={back} />;
}

/** Ne yapılacağı ve kaç halka sonra yapılacağı */
function AimWrite({ id }: { id: string }) {
  const { today, together } = useStore();
  const { width } = useStage();
  const chain = useChain(id);
  const g = chain ? together.groupOf(chain) : null;
  const old = chain ? aimOf(chain, g) : null;
  const [ad, setAd] = useState(old?.ad ?? '');
  const most = chain ? mostFor(chain, g, today, old) : 1;
  const [n, setN] = useState(old?.n ?? Math.min(4, most));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [miss, setMiss] = useState(0);
  const key = useRef(old?.id ?? newId());
  if (!chain) return null;
  const many = !!g?.mates.length;
  const done = old ? closedFor(old, chain, g, today) : 0;
  const least = Math.max(1, Math.min(done, most));
  // Kazanılmış hedefin sayısı artık değişmez
  const fixed = !!old?.gun;
  const next: Aim = { ...(old ?? { id: key.current, bas: toISO(firstCounted(chain, g, today)) }), ad: ad.trim(), n };
  const left = n - done;
  const write = async (aim: Aim | null) => {
    setBusy(true);
    setError('');
    try {
      await together.setAim(chain, aim);
      back();
    } catch (e) {
      setError(whyNot(e));
      setBusy(false);
    }
  };
  const save = () => (next.ad ? write(next) : setMiss(miss + 1));
  const step = (icon: 'minus' | 'plus', by: number, off: boolean) => (
    <Press accessibilityRole="button" accessibilityLabel={by < 0 ? 'Bir halka az' : 'Bir halka çok'} accessibilityState={{ disabled: off }} disabled={off} to={0.9} onPress={() => setN(n + by)} style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 2.5, borderColor: color.ink, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1 }}>
      <Icon name={icon} />
    </Press>
  );
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={busy ? 'Yazılıyor' : old ? 'Kaydet' : 'Zincirin ucuna koy'} disabled={busy} onPress={save} />
          {old && <Button title="Zincirin ucundan kaldır" look="text" disabled={busy} onPress={() => write(null)} />}
        </>
      }
    >
      <IconButton icon="close" label="Vazgeç" onPress={back} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" numberOfLines={1} style={fit('Zincirin ucunda', width - 48, 37)}>Zincirin ucunda</Txt>
      <Txt kind="note">{many ? `${chain.name}, ${g!.mates.length + 1} kişi birlikte` : chain.name}</Txt>
      <Shake times={miss}>
        <Field label={many ? 'Halkalarınız kapanınca ne yapacaksınız?' : 'Halkaların kapanınca ne yapacaksın?'} value={ad} onChangeText={setAd} maxLength={NAME_MAX} style={{ marginTop: 24 }} />
      </Shake>
      {miss > 0 && !ad.trim() && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 6 }}>Önce ne yapacağını yaz.</Txt>}
      {!fixed && (
        <>
          <Txt kind="label" style={{ marginTop: 30 }}>Kaç halka sonra?</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
            {step('minus', -1, n <= least)}
            <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${n} halka`} style={{ alignItems: 'center' }}>
              <Swap value={String(n)}>{(t) => <Txt style={{ fontFamily: font.heavy, fontSize: 50, lineHeight: 58, minWidth: 70, textAlign: 'center' }}>{t}</Txt>}</Swap>
              <Txt kind="note">halka</Txt>
            </View>
            {step('plus', 1, n >= most)}
          </View>
          <View style={{ marginTop: 16 }}><AimRings width={Math.min(width, 430) - 48} n={n} done={done} chain={chain} g={g} /></View>
          <Txt style={{ textAlign: 'center', marginTop: 10 }}>{left > 0 ? <>Hiç aksamazsa <Txt style={{ fontFamily: font.heavy }}>{formatDay(lastDayOfWeek(aimWeek(next, chain, g, today)))}</Txt> akşamı</> : 'Bu kadar halka kapandı, zamanı geldi.'}</Txt>
          <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>Kaçan hafta sıfırlamaz, bir hafta ileri kayar.</Txt>
          {!!chain.weeks && n >= most && <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>Zincirin bu kadar sürüyor.</Txt>}
          {many && <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>Hepiniz görür ve değiştirebilirsiniz.</Txt>}
        </>
      )}
    </Screen>
  );
}

export default withChain(AimWriteScreen);
