import { useStore } from '@/state/store';
import { color } from '@/theme';
import { Screen } from './Screen';
import { Button, IconButton, Txt } from './ui';

/** Arkadaş ekranlarına girilmeden önce: iki tarafın da Google hesabı gerekir */
export function SignInFirst({ body, onBack }: { body: string; onBack: () => void }) {
  const { cloud } = useStore();
  return (
    <Screen footer={cloud.status === 'none' ? undefined : <Button title="Google ile giriş yap" onPress={cloud.signIn} disabled={cloud.status === 'loading'} />}>
      <IconButton icon="close" label="Kapat" onPress={onBack} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Arkadaşla yap</Txt>
      <Txt style={{ marginTop: 8 }}>{body} Birbirinizi görebilmeniz için ikinizin de Google ile girmesi gerekir.</Txt>
      {!!cloud.error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 14 }}>{cloud.error}</Txt>}
    </Screen>
  );
}
