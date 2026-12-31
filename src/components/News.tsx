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
import { iki, kucult } from '../../ortak/dil';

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
          <Say key={kod} below pic={from.resim} title={iki(`${from.ad} seni çağırıyor`, `${from.ad} is inviting you`)} note={`${iki(`${side.zincir} zinciri`, side.zincir)}, ${kucult(goalText(side.hedef, !!side.is))}${others ? iki(`. ${others + 1} kişi yürütüyor`, `. ${others + 1} people are in it`) : ''}`}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button small title={iki('Katıl', 'Join')} accessibilityLabel={iki(`${from.ad}: ${side.zincir} zincirine katıl`, `${from.ad}: join the chain ${side.zincir}`)} onPress={() => router.push({ pathname: '/join', params: { cagri: kod } })} style={{ flex: 1 }} />
              <Button small look="text" title={iki('Şimdi değil', 'Not now')} accessibilityLabel={iki(`${from.ad}: ${side.zincir} çağrısına hayır de`, `${from.ad}: decline the invitation to ${side.zincir}`)} onPress={() => together.refuse(kod)} style={{ flex: 1 }} />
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
  const ok = (read: () => void) => <Button small look="outline" title={iki('Tamam', 'OK')} onPress={read} style={{ alignSelf: narrow ? 'flex-end' : 'center' }} />;
  return (
    <View style={{ paddingHorizontal: 24 }}>
      <Calls />
      {(together.friends ?? []).filter((f) => f.fresh && !joined.has(f.uid)).map((f) => (
        <Say key={f.uid} pic={f.resim} title={f.ad} note={iki('Arkadaşın oldu', 'You’re friends now')}>{ok(() => together.greet(f))}</Say>
      ))}
      {/* Zincirin ucundakinin günü geldi ya da geçti: yapılana ya da başka gün seçilene kadar durur */}
      {tied.map(({ c, g }) => {
        const s = c.archived ? null : aimState(c, g, today);
        if (s?.kind !== 'today' && s?.kind !== 'past') return null;
        const many = !!g?.mates.length;
        return (
          <Say key={`gun-${c.id}`} mark={<Simge name="uc" size={42} />} below title={s.kind === 'today' ? iki(`Bugün: ${s.aim.ad}`, `Today: ${s.aim.ad}`) : s.aim.ad} note={s.kind === 'today' ? iki(`${c.name} zincirinin ucundaki gün geldi.`, `The day at the end of your “${c.name}” chain is here.`) : iki(`${formatDayLong(s.day!)} günüydü. ${many ? 'Yapabildiniz mi?' : 'Yapabildin mi?'}`, `It was ${formatDayLong(s.day!)}. ${many ? 'Did you all do it?' : 'Did you do it?'}`)}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button small title={many ? iki('Yaptık', 'We did it') : iki('Yaptım', 'I did it')} accessibilityLabel={iki(`${s.aim.ad}: yapıldı`, `${s.aim.ad}: done`)} onPress={() => together.didAim(c, s.aim, s.aim.gun!).catch(() => {})} style={{ flex: 1 }} />
              <Button small look="outline" title={iki('Başka gün', 'Another day')} accessibilityLabel={iki(`${s.aim.ad}: başka gün seç`, `${s.aim.ad}: pick another day`)} onPress={() => router.push({ pathname: '/aim-day/[id]', params: { id: c.id } })} style={{ flex: 1 }} />
            </View>
          </Say>
        );
      })}
      {/* Zincirin ucundakinin gününü başkası seçti ya da değiştirdi */}
      {tied.map(({ c, g }) => {
        const s = g?.mates.length ? aimState(c, g, today) : null;
        if (!s?.day || s.kind !== 'set' || c.ucGordu === seenKey(s.aim)) return null;
        return <Say key={`uc-${c.id}`} title={iki(`Gün belli: ${formatDayLong(s.day)}`, `The day is set: ${formatDayLong(s.day)}`)} note={iki(`${s.aim.ad}. ${c.name} zinciri.`, `${s.aim.ad}. Chain: ${c.name}.`)}>{ok(() => dispatch({ type: 'sawAim', id: c.id, key: seenKey(s.aim) }))}</Say>;
      })}
      {tied.map(({ c, g }) => {
        const tie = c.ortak;
        if (tie?.gitti)
          return <Say key={c.id} title={iki(`${c.name} zincirini artık tek yürütüyorsun`, `You’re now doing ${c.name} on your own`)} note={iki(`${tie.gitti} ile birlikte yapmanız bitti. Zincirin ve günlerin duruyor.`, `You and ${tie.gitti} are no longer doing it together. Your chain and your days are still here.`)}>{ok(() => dispatch({ type: 'together', id: c.id, tie: null }))}</Say>;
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
          <Say key={c.id} pic={came[0].resim} title={iki(`${andList(shortNames(came.map((m) => m.ad)))} katıldı`, `${andList(shortNames(came.map((m) => m.ad)))} joined`)} note={g.mates.length > 1 ? iki(`${c.name} zincirinde ${g.mates.length + 1} kişisiniz.`, `${c.name}: there are ${g.mates.length + 1} of you now.`) : iki(`${c.name} zincirinde artık yan yanasınız.`, `${c.name}: you’re side by side now.`)}>{ok(read)}</Say>
        ) : (
          <Say key={c.id} title={iki(`${andList(shortNames(left.map((id) => seen[id])))} ayrıldı`, `${andList(shortNames(left.map((id) => seen[id])))} left`)} note={iki(`${c.name} zincirini ${g.mates.length + 1} kişi sürdürüyorsunuz.`, `${c.name}: ${g.mates.length + 1} of you are carrying on.`)}>{ok(read)}</Say>
        );
      })}
    </View>
  );
}
