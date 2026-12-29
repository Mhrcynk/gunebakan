import { View } from 'react-native';

import { useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { Avatar } from './Avatar';
import { Enter } from './motion';
import { Button, Card, Icon, Txt } from './ui';

/** Arkadaşın geldi ya da ayrıldı: bir kez söylenir, okununca gider */
export function News() {
  const { state, dispatch, together } = useStore();
  // Dar ekranda düğme alta iner ki uzun ad bölünmesin
  const narrow = useStage().width < 375;
  return (
    <>
      {state.chains.map((c) => {
        const f = c.ortak && !c.ortak.ad ? together.friendOf(c) : null;
        const gone = c.ortak?.gitti;
        if (!f && !gone) return null;
        const read = () => dispatch({ type: 'together', id: c.id, tie: f ? { ...c.ortak, ad: f.ad } : null });
        return (
          <Enter key={c.id} y={10}>
            <Card style={{ marginHorizontal: 24, marginTop: 14, paddingHorizontal: 16, paddingVertical: 12, gap: 10, ...(!narrow && { flexDirection: 'row', alignItems: 'center' }) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, ...(!narrow && { flex: 1 }) }}>
              {f ? <Avatar pic={f.resim} size={48} /> : <Icon name="people" size={30} />}
              <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
                <Txt kind="strong">{f ? `${f.ad} katıldı` : `${gone} ayrıldı`}</Txt>
                <Txt kind="note">{f ? `${c.name} zincirinde artık yan yanasınız.` : `${c.name} zincirin ve günlerin duruyor.`}</Txt>
              </View>
              </View>
              <Button small look="outline" title="Tamam" onPress={read} style={narrow && { alignSelf: 'flex-end' }} />
            </Card>
          </Enter>
        );
      })}
    </>
  );
}
