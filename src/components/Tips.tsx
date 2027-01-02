import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { homeTip, HomeTip, isSeen, TipId } from '@/lib/tips';
import { canBackup, loss } from '@/lib/backupFile';
import { usePush } from '@/state/usePush';
import { useStore } from '@/state/store';
import { Enter } from './motion';
import { Button, Card, Txt } from './ui';
import { color } from '@/theme';
import { iki } from '../../ortak/dil';

/** Ana ekranda sırası gelen ipucu ve onu kapatma */
export const useHomeTip = (): { tip: HomeTip | null; close: () => void } => {
  const { state, today, dispatch, cloud } = useStore();
  const { mode } = usePush();
  // Bildirim durumu ve hesap belli olmadan karar verilmez
  const ready = (Platform.OS !== 'web' || mode !== null) && cloud.status !== 'loading' && !cloud.fetching;
  const tip = ready ? homeTip({ chains: state.chains, seen: state.seen, today, install: mode === 'install', out: cloud.status === 'out' }) : null;
  return { tip, close: () => tip && dispatch({ type: 'tip', id: tip.id }) };
};

function TipCard({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
        <View accessibilityLiveRegion="polite">
          <Txt kind="strong">{title}</Txt>
          <Txt style={{ marginTop: 4, color: color.soft }}>{body}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{children}</View>
      </Card>
    </Enter>
  );
}

/** Öne çıkan zincirin altında duran tek kart: ana ekrana ekleme, giriş ya da zincirin ucu */
export function HomeTipCard({ tip, onClose }: { tip: HomeTip | null; onClose: () => void }) {
  const { cloud } = useStore();
  const grow = { flexGrow: 1 };
  if (tip?.id === 'kur') {
    const out = cloud.status === 'out';
    return (
      <TipCard title={iki('Ana ekranına ekle', 'Add to your home screen')} body={out ? iki('Önce Google ile giriş yap ki kayıtların oraya da gelsin. Nasıl ekleneceği girişten sonra burada yazar.', 'Sign in with Google first so your record comes along. After that, the steps appear here.') : iki('Safari’de Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun. Uygulama gibi açılır, hatırlatma da gönderebilir.', 'In Safari, tap Share, then Add to Home Screen. It opens like an app and can send reminders.')}>
        {out ? <Button small title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} style={grow} /> : <Button small title={iki('Tamam', 'OK')} onPress={onClose} style={grow} />}
        {out && <Button small look="text" title={iki('Şimdi değil', 'Not now')} onPress={onClose} />}
      </TipCard>
    );
  }
  if (tip?.id === 'giris' || tip?.id === 'guven')
    return (
      <TipCard title={tip.id === 'giris' ? iki('Kayıtların yalnızca bu cihazda', 'Your record is only on this device') : iki('Kapanan halkan yalnızca bu cihazda', 'Your closed ring is only on this device')} body={iki(`${loss()} Giriş yaparsan hesabında durur, her cihazda açılır.`, `${loss()} If you sign in, it stays in your account and opens on every device.`)}>
        <Button small title={iki('Google ile giriş yap', 'Sign in with Google')} onPress={cloud.signIn} style={grow} />
        {canBackup && tip.id === 'guven' && <Button small look="outline" title={iki('Dosyaya kaydet', 'Save to a file')} onPress={() => (onClose(), router.push('/backup'))} />}
        <Button small look="text" title={iki('Şimdi değil', 'Not now')} onPress={onClose} />
      </TipCard>
    );
  if (tip?.id === 'uc')
    return (
      <TipCard title={iki('Zincirin ucunda ne olsun?', 'What should be at the end of the chain?')} body={iki('Halkaların kapandıkça yaklaşacağın bir şey yazabilirsin. Kaç halka sonra olacağını sen seçersin.', 'You can write something you’ll get closer to as your rings close. You choose how many rings it takes.')}>
        <Button small look="outline" title={iki('Ucuna yaz', 'Write it')} onPress={() => (onClose(), router.push({ pathname: '/aim-write/[id]', params: { id: tip.chain } }))} style={grow} />
        <Button small look="text" title={iki('Şimdi değil', 'Not now')} onPress={onClose} />
      </TipCard>
    );
  return null;
}

/** Zincir ekranında bir kez */
export const useChainTip = (): { on: boolean; close: () => void } => {
  const { state, dispatch } = useStore();
  const id: TipId = 'zincir';
  return { on: !isSeen(state.seen, id), close: () => dispatch({ type: 'tip', id }) };
};
/** Zincirin içinde bir kez: halkaların ne olduğu */
export function LineTip({ onClose }: { onClose: () => void }) {
  return (
    <Enter y={6}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12 }}>
        <Txt style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{iki('Her halka bir hafta. İçindeki tarih, o haftanın pazartesisi.', 'Each ring is one week. The date inside is that week’s Monday.')}</Txt>
        <Button small look="outline" title={iki('Tamam', 'OK')} accessibilityLabel={iki('İpucunu kapat', 'Close the tip')} onPress={onClose} />
      </Card>
    </Enter>
  );
}
