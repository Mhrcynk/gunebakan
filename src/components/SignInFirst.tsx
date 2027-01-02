import { View } from 'react-native';

import { useStore } from '@/state/store';
import { color } from '@/theme';
import { EmptySeat } from './Duo';
import { Spark } from './Spark';
import { Screen } from './Screen';
import { PageHead } from './Head';
import { Button, Txt } from './ui';
import { iki } from '../../ortak/dil';

/** Arkadaş ekranlarına girilmeden önce: iki tarafın da Google hesabı gerekir */
export function SignInFirst({ body, onBack }: { body: string; onBack: () => void }) {
  const { cloud } = useStore();
  return (
    <Screen footer={cloud.status === 'none' ? undefined : <Button title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} disabled={cloud.status === 'loading'} />}>
      <PageHead title={iki('Birlikte', 'Together')} icon="close" onBack={onBack} />
      <View style={{ alignItems: 'center' }}><Spark><EmptySeat size={92} /></Spark></View>
      <Txt style={{ marginTop: 16, textAlign: 'center' }}>{iki(`${body} Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.`, `${body} You both need to sign in with Google to see each other.`)}</Txt>
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}
