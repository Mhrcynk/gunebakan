import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/Screen';
import { TipLine } from '@/components/TipLine';
import { Button, Card, IconButton, Txt } from '@/components/ui';
import { GENERAL, goalText, stepFor, tipsFor, topicOf, UPDATED } from '@/lib/advice';
import { formatDay, toDay, yearOf } from '@/lib/calendar';
import { useChain, useStore } from '@/state/store';
import { color } from '@/theme';

/** Bir zincirin konusuna göre öneriler, kaynaklarıyla */
export default function Tips() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { today, dispatch } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  const topic = topicOf(chain.name);
  const step = stepFor(chain, today);
  const tips = topic ? [...tipsFor(chain), GENERAL[0]] : GENERAL;
  const updated = toDay(UPDATED);
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Öneriler</Txt>
      <Txt style={{ color: color.mute, marginTop: 4, marginBottom: 18 }}>{chain.name}{topic ? `. Konu: ${topic.label}` : ''}</Txt>
      {step && (
        <Card style={{ marginBottom: 20 }}>
          <Txt kind="strong">{step.text}</Txt>
          <Txt kind="note" style={{ marginTop: 6 }}>Bu haftadan geçerli olur, eski halkaların değişmez.</Txt>
          <Button small title={`${goalText(step.goal)} yap`} onPress={() => dispatch({ type: 'goal', id: chain.id, goal: step.goal, today })} style={{ marginTop: 14, alignSelf: 'flex-start' }} />
        </Card>
      )}
      {tips.map((t, i) => (
        <View key={t.text} style={{ paddingVertical: 16, borderTopWidth: i || step ? 2 : 0, borderColor: color.line }}>
          <TipLine tip={t} />
        </View>
      ))}
      <Txt kind="note" style={{ marginTop: 14 }}>Öneriler {formatDay(updated)} {yearOf(updated)} tarihinde güncellendi. Genel bilgidir. Sağlık sorunun varsa önce doktoruna danış.</Txt>
    </Screen>
  );
}
