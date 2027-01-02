import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { withChain } from '@/components/Gone';
import { AimRings, Waiting } from '@/components/Aim';
import { Shake, Swap } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Field, IconButton, Txt } from '@/components/ui';
import { Aim, aimOf, aimWeek, closedFor, firstCounted, lastDayOfWeek, mostFor, NAME_MAX } from '@/lib/aim';
import { formatDay, toISO } from '@/lib/calendar';
import { useStage } from '@/lib/stage';
import { newId, useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color, font } from '@/theme';
import { cogul, iki } from '../../../ortak/dil';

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
  const [n, setN] = useState(old?.n ?? Math.max(1, Math.min(4, most)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [miss, setMiss] = useState(0);
  const key = useRef(old?.id ?? newId());
  if (!chain) return null;
  // Süreli zincirin son haftası: konacak hedefin halkası yok, önce zincir uzar
  if (!most && !old)
    return (
      <Screen footer={<Button title={iki('Zinciri uzat', 'Extend the chain')} onPress={() => router.replace({ pathname: '/finish/[id]', params: { id } })} />}>
        <PageHead title={iki('Zincirin ucunda', 'At the end of the chain')} note={chain.name} icon="close" label={iki('Vazgeç', 'Cancel')} onBack={back} />
        <Txt style={{ marginTop: 12 }}>{iki('Bu zincir bu hafta bitiyor, kapanacak halkası kalmadı. Uzatırsan ucuna bir şey yazabilirsin.', 'This chain ends this week and has no ring left to close. Extend it and you can write something at its end.')}</Txt>
      </Screen>
    );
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
    <IconButton ring size={56} icon={icon} label={by < 0 ? iki('Bir halka az', 'One ring less') : iki('Bir halka çok', 'One ring more')} disabled={off} onPress={() => setN(n + by)} />
  );
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={busy ? iki('Yazılıyor', 'Saving') : old ? iki('Kaydet', 'Save') : iki('Zincirin ucuna koy', 'Put it at the end of the chain')} disabled={busy} onPress={save} />
          {old && <Button title={iki('Zincirin ucundan kaldır', 'Remove it from the end of the chain')} look="text" disabled={busy} onPress={() => write(null)} />}
        </>
      }
    >
      <PageHead title={iki('Zincirin ucunda', 'At the end of the chain')} note={many ? iki(`${chain.name}, ${g!.mates.length + 1} kişi birlikte`, `${chain.name}, ${g!.mates.length + 1} people together`) : chain.name} icon="close" label={iki('Vazgeç', 'Cancel')} onBack={back} />
      <Shake times={miss}>
        <Field label={many ? iki('Halkalarınız kapanınca ne yapacaksınız?', 'What will you do together when your rings close?') : iki('Halkaların kapanınca ne yapacaksın?', 'What will you do when your rings close?')} value={ad} onChangeText={setAd} maxLength={NAME_MAX} style={{ marginTop: 12 }} />
      </Shake>
      {miss > 0 && !ad.trim() && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 6 }}>{iki('Önce ne yapacağını yaz.', 'First write what you’ll do.')}</Txt>}
      {!fixed && (
        <>
          <Txt kind="label" style={{ marginTop: 32 }}>{iki('Kaç halka sonra?', 'After how many rings?')}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
            {step('minus', -1, n <= least)}
            <View accessible accessibilityLiveRegion="polite" accessibilityLabel={iki(`${n} halka`, cogul(n, 'ring'))} style={{ alignItems: 'center' }}>
              <Swap value={String(n)}>{(t) => <Txt style={{ fontFamily: font.heavy, fontSize: 44, lineHeight: 56, minWidth: 72, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{t}</Txt>}</Swap>
              <Txt kind="note">{iki('halka', n === 1 ? 'ring' : 'rings')}</Txt>
            </View>
            {step('plus', 1, n >= most)}
          </View>
          <View style={{ marginTop: 16 }}><AimRings width={Math.min(width, 430) - 48} n={n} done={done} chain={chain} g={g} /></View>
          <Txt style={{ textAlign: 'center', marginTop: 12 }}>{left > 0 ? <>{iki('Hiç aksamazsa', 'If nothing slips, the evening of')} <Txt style={{ fontFamily: font.heavy }}>{formatDay(lastDayOfWeek(aimWeek(next, chain, g, today)))}</Txt>{iki(' akşamı', '')}</> : iki('Bu kadar halka kapandı, zamanı geldi.', 'That many rings are closed, it’s time.')}</Txt>
          <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>{iki('Kaçan hafta sayımı sıfırlamaz, bir hafta ileri kaydırır.', 'A missed week doesn’t reset the count, it moves it one week ahead.')}</Txt>
          {!!chain.weeks && n >= most && <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>{iki('Zincirin bu kadar sürüyor.', 'Your chain runs this long.')}</Txt>}
          {many && <Txt kind="note" style={{ textAlign: 'center', marginTop: 4 }}>{iki('Hepiniz görür ve değiştirebilirsiniz.', 'You can all see it and change it.')}</Txt>}
        </>
      )}
    </Screen>
  );
}

export default withChain(AimWriteScreen);
