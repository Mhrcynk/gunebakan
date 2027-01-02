import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { aimLine, aimState } from '@/lib/aim';
import { mondayOf } from '@/lib/calendar';
import { type Chain, countIn, goalOf, restsIn } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { friendLine, type Group, groupSay, raySent, rayWeek, seatsOf, startsLine } from '@/lib/together';
import { whyNot } from '@/state/together';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { FaceRing } from './Duo';
import { GroupRing, SEATS } from './GroupRing';
import { EDGE } from './Head';
import { Press } from './motion';
import { fit, LIT, Txt } from './ui';
import { basHarf, cogul, iki } from '../../ortak/dil';

/** Kişinin bu haftası iki kelimede: dördü yan yana tek satırda kalsın */
const left = (c: Chain, week: number) => {
  const [n, goal] = [countIn(c, week), goalOf(c, week)];
  return restsIn(c, week) ? iki('İzinli', 'Off') : n >= goal ? iki('Kapandı', 'Closed') : iki(`${goal - n} gün kaldı`, `${goal - n} to go`);
};

/** Birlikte'nin başında duran zincir: ortak halkanız büyük, altında herkesin kendi halkası. Halkasını kapatan arkadaşa buradan ışın gider */
export function SharedHero({ chain, g }: { chain: Chain; g: Group }) {
  const { today, together } = useStore();
  const { width } = useStage();
  const [error, setError] = useState('');
  const week = mondayOf(today);
  const s = aimState(chain, g, today);
  const room = Math.min(width, 460) - EDGE * 2;
  const r = Math.min(122, room * 0.36);
  const pad = Math.round(r * 1.9);
  const open = () => router.push({ pathname: '/together/[id]', params: { id: chain.id } });
  const people = [{ uid: '', ad: iki('Sen', 'You'), resim: together.me.resim, chain, mate: null }, ...g.mates.map((m) => ({ uid: m.uid, ad: m.ad.split(' ')[0], resim: m.resim, chain: m.chain, mate: m }))];
  const size = Math.min(78, room / 4 - 8);
  const line = s ? basHarf(s.kind === 'going' ? iki(`${s.left} halka daha kapatın`, `Close ${cogul(s.left, 'more ring')}`) : aimLine(s)) : basHarf(startsLine(chain, g, week) || (g.mates.length === 1 ? friendLine(g.mates[0].chain, week, today) : groupSay(chain, together.me, g, week, today)));
  const title = s ? s.aim.ad : chain.name;
  return (
    <View style={{ marginBottom: 18 }}>
      <Press to={0.99} accessibilityRole="button" accessibilityLabel={`${chain.name}. ${s ? `${iki('Zincirinizin ucunda', 'At the end of your chain')}: ${s.aim.ad}, ${line}` : line}. ${iki('Birlikte zincirinizi aç', 'Open your shared chain')}`} onPress={open}>
        <Txt style={{ color: color.mute }}>{s ? iki('Zincirinizin ucunda', 'At the end of your chain') : iki('Birlikte', 'Together')}</Txt>
        <Txt kind="display" numberOfLines={2} style={fit(title, room, 38, title.length > 18 ? 2 : 1)}>{title}</Txt>
        <Txt style={{ color: color.own, marginTop: 1 }}>{line}</Txt>
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <GroupRing r={r} slices={seatsOf(chain, together.me, g, week, today)}>
            <View style={{ width: pad, alignItems: 'center' }}>
              <Txt numberOfLines={2} style={[{ fontFamily: font.heavy, textAlign: 'center' }, fit(s ? chain.name : iki('Bu hafta', 'This week'), pad * 0.8, 27, 2)]}>{s ? chain.name : iki('Bu hafta', 'This week')}</Txt>
              <Txt kind="note" style={{ textAlign: 'center' }}>{s ? iki('bu haftaki halkanız', 'your ring this week') : iki('halkanız', 'your ring')}</Txt>
            </View>
          </GroupRing>
        </View>
        {s?.kind === 'going' && s.aim.n <= 12 && (
          <View accessible accessibilityLabel={iki(`${s.aim.n} halkadan ${s.done} tanesi kapandı`, `${s.done} of ${s.aim.n} rings closed`)} style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 16 }}>
            {Array.from({ length: s.aim.n }, (_, i) => <View key={i} style={[{ width: 16, height: 16, borderRadius: 8 }, i < s.done ? LIT : { borderWidth: 2, borderColor: i === s.done ? color.own : color.faint }]} />)}
          </View>
        )}
      </Press>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 20 }}>
        {people.map((p, i) => {
          const w = p.mate ? rayWeek(p.mate, g, today) : null;
          const sent = w !== null && !!p.mate && raySent(p.mate, g, w);
          const can = w !== null && !sent;
          const say = can ? iki('Işın gönder', 'Send a ray') : sent && w === week ? iki('Işın gitti', 'Ray sent') : left(p.chain, week);
          const body = (
            <>
              <FaceRing chain={p.chain} week={week} today={today} size={size} pic={p.resim} tint={SEATS[i % SEATS.length]} rays={sent && w === week} />
              <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 16, lineHeight: 21, marginTop: 6 }}>{p.ad}</Txt>
              <Txt kind="note" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 14, lineHeight: 19, ...(can && { fontFamily: font.bold, color: color.own }) }}>{say}</Txt>
            </>
          );
          const cell = { width: size + 14, alignItems: 'center' as const };
          return can ? (
            <Press key={p.uid} to={0.94} accessibilityRole="button" accessibilityLabel={iki(`${p.ad} arkadaşına ışın gönder`, `Send a ray to ${p.ad}`)} onPress={() => { setError(''); together.sendRay(chain, p.mate!, w).catch((e) => setError(whyNot(e))); }} style={cell}>{body}</Press>
          ) : <View key={p.uid} accessible accessibilityLabel={`${p.ad}: ${say}`} style={cell}>{body}</View>;
        })}
      </View>
      {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger, marginTop: 10 }}>{error}</Txt>}
    </View>
  );
}
