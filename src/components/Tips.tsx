import { router } from 'expo-router';
import { ReactNode, useEffect } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { SISTERS } from '@/lib/sisters';
import { homeTip, HomeTip, isSeen, TipId } from '@/lib/tips';
import { usePush } from '@/state/usePush';
import { useStore } from '@/state/store';
import { color } from '@/theme';
import { dockRoom } from './Capsule';
import { Enter, Press } from './motion';
import { Button, Card, Line, LineName, Txt } from './ui';

/** Ana ekranda sırası gelen ipucu ve onu kapatma */
export const useHomeTip = (): { tip: HomeTip | null; close: () => void } => {
  const { state, today, dispatch, cloud } = useStore();
  const { mode } = usePush();
  // Bildirim durumu ve hesap belli olmadan karar verilmez
  const ready = (Platform.OS !== 'web' || mode !== null) && cloud.status !== 'loading' && !cloud.fetching;
  const tip = ready ? homeTip({ chains: state.chains, seen: state.seen, today, install: mode === 'install', out: cloud.status === 'out', apps: SISTERS.some((s) => state.dock[s.id] !== false) }) : null;
  return { tip, close: () => tip && dispatch({ type: 'tip', id: tip.id }) };
};

function TipCard({ icon, title, body, children }: { icon: LineName; title: string; body: string; children: ReactNode }) {
  return (
    <Enter y={10} style={{ paddingHorizontal: 24 }}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Line name={icon} size={26} />
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Txt kind="strong">{title}</Txt>
            <Txt style={{ marginTop: 2 }}>{body}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{children}</View>
      </Card>
    </Enter>
  );
}

/** Güneşlerin üstünde duran tek kart: ana ekrana ekleme, giriş ya da zincirin ucu */
export function HomeTipCard({ tip, onClose }: { tip: HomeTip | null; onClose: () => void }) {
  const { cloud } = useStore();
  const grow = { flexGrow: 1 };
  if (tip?.id === 'kur') {
    const out = cloud.status === 'out';
    return (
      <TipCard icon="ekran" title="Ana ekranına ekle" body={out ? 'Önce Google ile giriş yap ki kayıtların oraya da gelsin. Sonra nasıl ekleneceğini söyleriz.' : 'Safari’de Paylaş düğmesine, sonra Ana Ekrana Ekle’ye dokun. Uygulama gibi açılır, hatırlatma da gönderebilir.'}>
        {out ? <Button small title="Google ile giriş yap" onPress={cloud.signIn} style={grow} /> : <Button small title="Tamam" onPress={onClose} style={grow} />}
        {out && <Button small look="text" title="Şimdi değil" onPress={onClose} />}
      </TipCard>
    );
  }
  if (tip?.id === 'giris')
    return (
      <TipCard icon="kilit" title="Kayıtların yalnızca bu cihazda" body="Tarayıcının verileri silinirse zincirin de gider. Giriş yaparsan hesabında durur, her cihazda açılır.">
        <Button small title="Google ile giriş yap" onPress={cloud.signIn} style={grow} />
        <Button small look="text" title="Şimdi değil" onPress={onClose} />
      </TipCard>
    );
  if (tip?.id === 'uc')
    return (
      <TipCard icon="bayrak" title="Zincirin ucunda ne olsun?" body="Halkaların kapandıkça yaklaşacağın bir şey yazabilirsin. Kaç halka sonra olacağını sen seçersin.">
        <Button small title="Ucuna yaz" onPress={() => (onClose(), router.push({ pathname: '/aim-write/[id]', params: { id: tip.chain } }))} style={grow} />
        <Button small look="text" title="Şimdi değil" onPress={onClose} />
      </TipCard>
    );
  return null;
}

/** Alttaki güneşin üstünde duran balon. Güneşe dokunulunca da okunmuş sayılır */
export function DockTip({ bottom, onClose }: { bottom: number; onClose: () => void }) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const look = (e: Event) => (e.target as Element | null)?.closest?.('.dkGunes') && onClose();
    document.addEventListener('click', look, true);
    return () => document.removeEventListener('click', look, true);
  });
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: dockRoom(bottom) - 4, alignItems: 'center' }}>
      <Enter y={8}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.ink, borderRadius: 22, paddingLeft: 18, paddingRight: 6, minHeight: 52 }}>
          <Txt style={{ color: color.white, flexShrink: 1, paddingVertical: 8 }}>Diğer uygulamalar bu güneşte</Txt>
          <Button small look="text" title="Tamam" accessibilityLabel="Diğer uygulamalar ipucunu kapat" onPress={onClose} tint={color.white} />
        </View>
      </Enter>
      <Svg width={22} height={10}><Path d="M1 0h20l-10 10z" fill={color.ink} /></Svg>
    </View>
  );
}

/** Zincir ekranında, alt gözde bir kez */
export const useChainTip = (): { on: boolean; close: () => void } => {
  const { state, dispatch } = useStore();
  const id: TipId = 'zincir';
  return { on: !isSeen(state.seen, id), close: () => dispatch({ type: 'tip', id }) };
};
/** Dar ekranda düğmenin çerçevesi kalkar, dokunma alanı aynı kalır */
function Close({ tight, onClose }: { tight?: boolean; onClose: () => void }) {
  if (!tight) return <Button small look="outline" title="Tamam" accessibilityLabel="İpucunu kapat" onPress={onClose} />;
  return (
    <Press to={0.95} accessibilityRole="button" accessibilityLabel="İpucunu kapat" hitSlop={14} onPress={onClose} style={{ paddingHorizontal: 8, paddingTop: 2 }}>
      <Txt kind="strong" style={{ fontSize: 14, lineHeight: 20, textDecorationLine: 'underline' }}>Tamam</Txt>
    </Press>
  );
}

export function EyeTip({ size, tight, onClose }: { size: number; tight?: boolean; onClose: () => void }) {
  return (
    <Enter y={6} style={{ alignItems: 'center' }}>
      <Txt kind="strong" style={{ textAlign: 'center', fontSize: size, lineHeight: size * 1.35 }}>Her halka bir hafta.</Txt>
      <Txt style={{ textAlign: 'center', fontSize: size, lineHeight: size * 1.35 }}>İçindeki sayı, o haftanın pazartesisi.</Txt>
      <Close tight={tight} onClose={onClose} />
    </Enter>
  );
}

/** Süreli zincirin çemberi dar: aynı cümle başlığın altında durur */
export function LineTip({ tight, onClose }: { tight?: boolean; onClose: () => void }) {
  return (
    <Enter y={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Txt style={{ flex: 1, fontSize: tight ? 13.5 : 14.5, lineHeight: tight ? 18.5 : 20 }}>Her halka bir hafta. İçindeki sayı, o haftanın pazartesisi.</Txt>
      <Close tight={tight} onClose={onClose} />
    </Enter>
  );
}
