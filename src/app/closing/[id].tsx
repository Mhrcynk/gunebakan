import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withChain } from '@/components/Gone';
import { Enter } from '@/components/motion';
import { Avatar } from '@/components/Avatar';
import { GroupRing } from '@/components/GroupRing';
import { SketchRing } from '@/components/SketchRing';
import { YearRays } from '@/components/YearSun';
import { Button, fit, Txt } from '@/components/ui';
import { aimState, isNewlyReady } from '@/lib/aim';
import { formatWeek, mondayOf, toDay, toISO } from '@/lib/calendar';
import { countIn, daysIn, goalOf, isReturn, raysOf, totalOf, totalText, yearAt } from '@/lib/chains';
import { drawingPlan } from '@/lib/drawing';
import { arcsOf } from '@/lib/pencil';
import { celebrate, playDrawing, stopDrawing } from '@/lib/sound';
import { cardFiles, paperWay, sendPapers } from '@/lib/paperFile';
import { ringCard } from '@/lib/ringCard';
import { friendLine, groupSay, partsOf, tieNames, toCelebrate, too } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { COLUMN, useStage } from '@/lib/stage';
import { color, font } from '@/theme';
import { iki, kacinci } from '../../../ortak/dil';
import { eskiSoz, sozListesi, sozYeri } from '../../../ortak/soz';

/** Haftanın en güzel anı: son çizgi, doğan güneş ve tarama */
function Closing() {
  const { id, play, comeback, gun } = useLocalSearchParams<{ id: string; play?: string; comeback?: string; /** Bugün değil, geçmiş bir gün kapattıysa */ gun?: string }>();
  const { state, today: now, together, cloud } = useStore();
  // Ekran açıkken gece yarısı geçerse kapanan halka yine o haftanındır
  const [today] = useState(gun ? toDay(gun) : now);
  const chain = useChain(id);
  // Arada bir kendi eski sözü çıkar, o gün sayıların yerine durur. Açıkken değişmez
  const [old] = useState(() => eskiSoz({ zincir: id, hafta: toISO(mondayOf(today)), liste: sozListesi(state.chains, cloud.sisters, id, state.cumleler) }));
  const insets = useSafeAreaInsets();
  const { full: width, height } = useStage();
  const index = Number(play ?? 3);
  const [show] = useState({ key: 1, index, closes: true });
  const way = paperWay();
  const [sent, setSent] = useState('');
  // Paylaşma penceresi dokunuştan hemen sonra açılmak ister, görsel önceden hazırlanır
  const ready = useRef<Promise<File[]> | null>(null);
  const make = useRef(() => {});
  useEffect(() => {
    const t = setTimeout(() => make.current(), 1500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    playDrawing(index, true, state.sound, chain ? arcsOf(goalOf(chain, mondayOf(today))) : 4);
    return stopDrawing;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!chain) return null;
  const week = mondayOf(today);
  // Kısa ekranda çizim küçülür, yazılara yer kalır
  const sky = Math.round(Math.max(180, Math.min(height * 0.6, height - insets.bottom - (tieNames(chain.ortak).length ? 358 : 320) - (old ? 6 + 24 * Math.min(4, Math.ceil(old.m.length / 34)) : 0))));
  const r = Math.min(96, sky * 0.2);
  const cy = Math.round(sky * 0.62);
  const title = comeback === '1' || isReturn(chain, week) ? iki('Döndün ve kapattın', 'You came back and closed it') : iki('Halka kapandı', 'Ring closed');
  // Yazılar halka kapandığı anda belirir
  const plan = drawingPlan(index, true, arcsOf(goalOf(chain, week)));
  const at = plan.arc * 1000;
  // Güneş dolunca yılın güneşine bir ışın daha
  const sun = raysOf(chain, yearAt(chain, week));
  // Herkes kapattıysa sıradaki ekran grubun kapanan halkası
  const group = together.withOthers(chain);
  const friend = group?.mates.length === 1 ? group.mates[0] : null;
  const linked = group ? toCelebrate(chain, group, today) : null;
  const done = () => {
    if (linked) router.replace({ pathname: '/linked/[id]', params: { id: chain.id, week: toISO(linked) } });
    else if (isNewlyReady(chain, aimState(chain, together.groupOf(chain), today))) router.replace({ pathname: '/aim-ready/[id]', params: { id: chain.id } });
    else router.back();
  };
  /** Görselde zincirin adı, hafta ve toplam yer alır. Arkadaşlar ve yazdıkların yer almaz */
  const picture = () => cardFiles(ringCard({ name: chain.name, week: formatWeek(week), title: iki('halka kapandı', 'ring closed'), sum: iki(`Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}`, `${totalText(totalOf(chain, yearAt(chain, week)))} so far`), days: countIn(chain, week), goal: goalOf(chain, week), of: daysIn(chain, week), rays: sun.n, total: sun.total, seed: 5 }), `gunebakan-${toISO(week)}`);
  make.current = () => {
    if (!way || ready.current) return;
    ready.current = picture();
    ready.current.catch(() => (ready.current = null));
  };
  const share = async () => {
    setSent('');
    try {
      const ok = await sendPapers(await (ready.current ??= picture()));
      if (ok && way === 'save') setSent(iki('Görsel indirildi', 'Picture downloaded'));
    } catch {
      ready.current = null;
      setSent(iki('Görsel hazırlanamadı, yeniden dene', 'Couldn’t prepare it, try again'));
    }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'position' : undefined} contentContainerStyle={{ flex: 1 }} style={{ flex: 1, backgroundColor: color.white }}>
      {/* Büyük yazıda ve kısa ekranda sığmazsa sayfa kayar */}
      <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ height: sky, backgroundColor: color.sand, overflow: 'hidden', borderBottomWidth: 3, borderColor: color.ink }}>
        <YearRays width={width} height={sky} cx={width / 2} cy={cy} r={r} n={sun.n} total={sun.total} delay={plan.end * 1000} />
        <SketchRing bare width={width} height={sky} cx={width / 2} cy={cy} r={r} n={countIn(chain, week)} goal={goalOf(chain, week)} days={daysIn(chain, week)} next play={show} rise={sky - cy + r + 10} onDone={celebrate} />
      </View>
      <View style={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 14, alignItems: 'center' }}>
        <Enter y={12} slow delay={at}><Txt kind="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={[{ textAlign: 'center' }, fit(title, Math.min(width, COLUMN) - 48, 37)]}>
          {title}
        </Txt></Enter>
        <Enter y={12} slow delay={at + 80}><Txt style={{ textAlign: 'center', marginTop: 6 }}>{chain.name}, {formatWeek(week)}</Txt></Enter>
        {old && (
          <Enter y={12} slow delay={at + 160} style={{ alignSelf: 'stretch' }}>
            <View accessible style={{ width: '100%', maxWidth: COLUMN - 48, alignSelf: 'center', backgroundColor: color.sand, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 12, marginTop: 12 }}>
              <Txt kind="note">{sozYeri(old)}</Txt>
              <Txt style={{ fontFamily: font.heavy, color: color.own, marginTop: 1 }}>“{old.m}”</Txt>
            </View>
          </Enter>
        )}
        {!old && <Enter y={12} slow delay={at + 160}><Txt style={{ textAlign: 'center', marginTop: 2, color: color.mute }}>{iki(`Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}`, `${totalText(totalOf(chain, yearAt(chain, week)))} so far`)}</Txt></Enter>}
        {!old && sun.n > 0 && <Enter y={12} slow delay={plan.end * 1000}><Txt kind="strong" style={{ textAlign: 'center', marginTop: 10 }}>{iki(`${chain.weeks ? 'Güneşine' : 'Yılın güneşine'} ${sun.n}. ışın`, `${chain.weeks ? 'Your sun’s' : 'This year’s sun:'} ${kacinci(sun.n)} ray`)}</Txt></Enter>}
        {friend && <Enter y={12} slow delay={plan.end * 1000 + 80} style={{ alignSelf: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 }}><Avatar pic={friend.resim} size={28} /><Txt numberOfLines={1} style={{ flexShrink: 1 }}><Txt style={{ fontFamily: font.heavy }}>{friend.ad}</Txt> {linked ? iki(`${too(friend.ad)} kapattı`, 'closed it too') : friendLine(friend.chain, week, today)}</Txt></View></Enter>}
        {group && !friend && <Enter y={12} slow delay={plan.end * 1000 + 80} style={{ alignSelf: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }}><GroupRing r={16} slices={partsOf(chain, together.me, group, week, today)} /><Txt numberOfLines={1} style={{ flexShrink: 1 }}><Txt style={{ fontFamily: font.heavy }}>{iki(`${group.mates.length + 1} kişi${width < 360 ? '' : ' birlikte'}`, `${group.mates.length + 1} people${width < 360 ? '' : ' together'}`)}</Txt>, {groupSay(chain, together.me, group, week, today)}</Txt></View></Enter>}
      </View>
      <View style={{ width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: Math.max(14, insets.bottom) }}>
        <Button title={iki('Tamam', 'OK')} onPress={done} style={{ marginTop: 16 }} />
        {way && <Enter y={12} slow delay={plan.end * 1000}><Button look="text" icon="paylas" title={sent || (way === 'share' ? iki('Halkanı paylaş', 'Share your ring') : iki('Görselini indir', 'Download its picture'))} accessibilityLabel={way === 'share' ? iki('Kapanan halkanın görselini paylaş', 'Share the picture of your closed ring') : iki('Kapanan halkanın görselini indir', 'Download the picture of your closed ring')} onPress={share} style={{ alignSelf: 'center', marginTop: 6 }} /></Enter>}
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default withChain(Closing);
