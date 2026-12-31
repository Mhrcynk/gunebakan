import { View } from 'react-native';

import { useStore } from '@/state/store';
import { color } from '@/theme';
import { EmptySeat } from './Duo';
import { Screen } from './Screen';
import { PageHead } from './Head';
import { Button, Txt } from './ui';

/** Arkadaş ekranlarına girilmeden önce: iki tarafın da Google hesabı gerekir */
export function SignInFirst({ body, onBack }: { body: string; onBack: () => void }) {
  const { cloud } = useStore();
  return (
    <Screen footer={cloud.status === 'none' ? undefined : <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} />}>
      <PageHead title="Birlikte" icon="close" onBack={onBack} />
      <View style={{ alignItems: 'center', paddingTop: 8 }}><EmptySeat size={150} /></View>
      <Txt style={{ marginTop: 10, textAlign: 'center' }}>{body} Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.</Txt>
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}
