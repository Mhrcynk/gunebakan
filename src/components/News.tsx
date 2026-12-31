import { router } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import { aimState, seenKey } from '@/lib/aim';
import { formatDayLong } from '@/lib/calendar';
import { goalText } from '@/lib/chains';
import { andList, shortNames } from '@/lib/together';
import { useStage } from '@/lib/stage';
import { useStore } from '@/state/store';
import { Avatar } from './Avatar';
import { Enter } from './motion';
import { Button, Card, Simge, Txt } from './ui';

type News = { pic?: string; title: string; note: string };
/** Kum rengi haber kartı. Dar ekranda düğmeler alta iner ki uzun ad bölünmesin */
function Say({ pic, title, note, children, below, mark }: News & { /** Kişi resmi yerine duran simge */ mark?: ReactNode; children: ReactNode; /** Düğmeler hep altta */ below?: boolean }) {
  const narrow = useStage().width < 375 || below;
  return (
    <Enter y={10}>
      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 12, gap: 10, ...(!narrow && { flexDirection: 'row', alignItems: 'center' }) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, ...(!narrow && { flex: 1 }) }}>
          {pic === undefined ? mark ?? <Simge name="kisiler" size={42} /> : <Avatar pic={pic} size={48} />}
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Txt kind="strong">{title}</Txt>
            <Txt kind="note">{note}</Txt>
          </View>
        </View>
        {children}
      </Card>
    </Enter>
  );
}

/** Arkadaştan gelen çağrılar: katıl ya da şimdi değil */
export function Calls() {
  const { together } = useStore();
  return (
    <>
      {together.calls.map(({ kod, from, doc }) => {
        const side = doc.k[doc.acan];
        const others = doc.kisiler.length - 1;
        return (
          <Say key={kod} below pic={from.resim} title={`${from.ad} seni çağırıyor`} note={`${side.zincir} zinciri, ${goalText(side.hedef, !!side.is).toLocaleLowerCase('tr')}${others ? `. ${others + 1} kişi yürütüyor` : ''}`}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button small title="Katıl" accessibilityLabel={`${from.ad}: ${side.zincir} zincirine katıl`} onPress={() => router.push({ pathname: '/join', params: { cagri: kod } })} style={{ flex: 1 }} />
              <Button small look="text" title="Şimdi değil" accessibilityLabel={`${from.ad}: ${side.zincir} çağrısına hayır de`} onPress={() => together.refuse(kod)} style={{ flex: 1 }} />
            </View>
          </Say>
        );
      })}
    </>
  );
}

/** Arkadaşın geldi ya da ayrıldı: bir kez söylenir, okununca gider */
export function News() {
  const { state, dispatch, together, today } = useStore();
  const narrow = useStage().width < 375;
  const tied = state.chains.map((c) => ({ c, g: together.groupOf(c) }));
  // Aynı kişi hem arkadaş olup hem zincire katıldıysa tek haber yeter
  const joined = new Set(tied.flatMap(({ c, g }) => (g?.mates ?? []).filter((m) => !c.ortak?.kisi?.[m.uid]).map((m) => m.uid)));
  const ok = (read: () => void) => <Button small look="outline" title="Tamam" onPress={read} style={{ alignSelf: narrow ? 'flex-end' : 'center' }} />;
  return (
    <View style={{ paddingHorizontal: 24 }}>
      <Calls />
      {(together.friends ?? []).filter((f) => f.fresh && !joined.has(f.uid)).map((f) => (
        <Say key={f.uid} pic={f.resim} title={`${f.ad} arkadaşın oldu`} note="Onu istediğin zincirine çağırabilirsin.">{ok(() => together.greet(f))}</Say>
      ))}
      {/* Zincirin ucundakinin günü geldi ya da geçti: yapılana ya da başka gün seçilene kadar durur */}
      {tied.map(({ c, g }) => {
        const s = c.archived ? null : aimState(c, g, today);
        if (s?.kind !== 'today' && s?.kind !== 'past') return null;
        const many = !!g?.mates.length;
        return (
          <Say key={`gun-${c.id}`} mark={<Simge name="uc" size={42} />} below title={s.kind === 'today' ? `Bugün: ${s.aim.ad}` : s.aim.ad} note={s.kind === 'today' ? `${c.name} zincirinin ucundaki gün geldi.` : `${formatDayLong(s.day!)} günüydü. ${many ? 'Yapabildiniz mi?' : 'Yapabildin mi?'}`}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button small title={many ? 'Yaptık' : 'Yaptım'} accessibilityLabel={`${s.aim.ad}: yapıldı`} onPress={() => together.didAim(c, s.aim, s.aim.gun!).catch(() => {})} style={{ flex: 1 }} />
              <Button small look="outline" title="Başka gün" accessibilityLabel={`${s.aim.ad}: başka gün seç`} onPress={() => router.push({ pathname: '/aim-day/[id]', params: { id: c.id } })} style={{ flex: 1 }} />
            </View>
          </Say>
        );
      })}
      {/* Zincirin ucundakinin gününü başkası seçti ya da değiştirdi */}
      {tied.map(({ c, g }) => {
        const s = g?.mates.length ? aimState(c, g, today) : null;
        if (!s?.day || s.kind !== 'set' || c.ucGordu === seenKey(s.aim)) return null;
        return <Say key={`uc-${c.id}`} title={`Gün belli: ${formatDayLong(s.day)}`} note={`${s.aim.ad}. ${c.name} zinciri.`}>{ok(() => dispatch({ type: 'sawAim', id: c.id, key: seenKey(s.aim) }))}</Say>;
      })}
      {tied.map(({ c, g }) => {
        const tie = c.ortak;
        if (tie?.gitti)
          return <Say key={c.id} title={`${c.name} zincirini artık tek yürütüyorsun`} note={`${tie.gitti} ile birlikte yapmanız bitti. Zincirin ve günlerin duruyor.`}>{ok(() => dispatch({ type: 'together', id: c.id, tie: null }))}</Say>;
        if (!g || !tie || tie.ad) return null;
        const seen = tie.kisi ?? {};
        const came = g.mates.filter((m) => !seen[m.uid]);
        const left = Object.keys(seen).filter((id) => !g.mates.some((m) => m.uid === id));
        if (!came.length && !left.length) return null;
        const read = () => {
          for (const f of together.friends ?? []) if (f.fresh && joined.has(f.uid)) together.greet(f);
          dispatch({ type: 'together', id: c.id, tie: { ...tie, kisi: Object.fromEntries(g.mates.map((m) => [m.uid, m.ad])) } });
        };
        return came.length ? (
          <Say key={c.id} pic={came[0].resim} title={`${andList(shortNames(came.map((m) => m.ad)))} katıldı`} note={g.mates.length > 1 ? `${c.name} zincirinde ${g.mates.length + 1} kişisiniz.` : `${c.name} zincirinde artık yan yanasınız.`}>{ok(read)}</Say>
        ) : (
          <Say key={c.id} title={`${andList(shortNames(left.map((id) => seen[id])))} ayrıldı`} note={`${c.name} zincirini ${g.mates.length + 1} kişi sürdürüyorsunuz.`}>{ok(read)}</Say>
        );
      })}
    </View>
  );
}
