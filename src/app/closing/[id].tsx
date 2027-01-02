import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withChain } from '@/components/Gone';
import { topRoom } from '@/components/Head';
import { Enter } from '@/components/motion';
import { Avatar } from '@/components/Avatar';
import { GroupRing } from '@/components/GroupRing';
import { Aura } from '@/components/Aura';
import { LiveRing } from '@/components/LiveRing';
import { Button, fit, Txt } from '@/components/ui';
import { aimState, isNewlyReady } from '@/lib/aim';
import { formatWeek, mondayOf, toDay, toISO } from '@/lib/calendar';
import { countIn, goalOf, isReturn, raysOf, totalOf, totalText, yearAt } from '@/lib/chains';
import { drawingPlan } from '@/lib/drawing';
import { arcsOf } from '@/lib/arcs';
import { celebrate, playDrawing, stopDrawing } from '@/lib/sound';
import { cardFiles, paperWay, sendPapers } from '@/lib/paperFile';
import { ringCard } from '@/lib/ringCard';
import { friendLine, groupSay, partsOf, tieNames, toCelebrate, too } from '@/lib/together';
import { useChain, useStore } from '@/state/store';
import { COLUMN, useStage } from '@/lib/stage';
import { color, font } from '@/theme';
import { iki } from '../../../ortak/dil';
import { eskiSoz, sozListesi, sozYeri } from '../../../ortak/soz';

/** Haftanın en güzel anı: son parça yanar, ışık halkanın ortasına dolar ve ekrana yayılır */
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
  // Son parça yanınca ekran aydınlanır
  const [lit, setLit] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLit(true), 550);
    return () => clearTimeout(t);
  }, []);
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
  // Kısa ekranda halka küçülür, yazılara yer kalır
  const top = topRoom(insets.top);
  const room = height - insets.bottom - top - (tieNames(chain.ortak).length ? 350 : 310) - (old ? 30 + 26 * Math.min(4, Math.ceil(old.m.length / 34)) : 0);
  const size = Math.round(Math.max(150, Math.min(280, room * 0.72, width * 0.72)));
  const title = comeback === '1' || isReturn(chain, week) ? iki('Döndün ve kapattın', 'You came back and closed it') : iki('Halka kapandı', 'Ring closed');
  // Yazılar halka kapandığı anda belirir
  const plan = drawingPlan(index, true, arcsOf(goalOf(chain, week)));
  const at = plan.fillFrom * 1000;
  // Yılın kaçıncı ışığı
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
  const picture = () => cardFiles(ringCard({ name: chain.name, week: formatWeek(week), title: iki('halka kapandı', 'ring closed'), sum: iki(`Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}`, `${totalText(totalOf(chain, yearAt(chain, week)))} so far`), days: countIn(chain, week), goal: goalOf(chain, week), nth: iki(`${sun.n}.`, String(sun.n)), lit: iki('ışık yandı', sun.n === 1 ? 'light' : 'lights') }), `gunebakan-${toISO(week)}`);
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
      <Aura id="kapanis" top={top + Math.max(size, room) / 2 + 10} power={lit ? 1 : 0.4} size={Math.max(820, width)} />
      <View style={{ height: top + Math.max(size + 20, room), paddingTop: top, alignItems: 'center', justifyContent: 'center' }}>
        <LiveRing id="isik" size={size} n={countIn(chain, week)} goal={goalOf(chain, week)} next play={show} onDone={celebrate}>
          <Txt maxFontSizeMultiplier={1} style={{ fontFamily: font.heavy, fontSize: size * 0.2, lineHeight: size * 0.22, color: color.on }}>{iki(`${sun.n}.`, String(sun.n))}</Txt>
          <Txt maxFontSizeMultiplier={1} style={{ fontFamily: font.heavy, fontSize: size * 0.062, lineHeight: size * 0.08, color: color.on }}>{iki('ışık yandı', sun.n === 1 ? 'light' : 'lights')}</Txt>
        </LiveRing>
      </View>
      <View style={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 12, alignItems: 'center' }}>
        <Enter y={12} slow delay={at}><Txt kind="display" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={[{ textAlign: 'center' }, fit(title, Math.min(width, COLUMN) - 48, 42)]}>
          {title}
        </Txt></Enter>
        <Enter y={12} slow delay={at + 80}><Txt style={{ textAlign: 'center', marginTop: 6, color: color.soft }}>{chain.name}, {formatWeek(week)}</Txt></Enter>
        {old && (
          <Enter y={12} slow delay={at + 160} style={{ alignSelf: 'stretch' }}>
            <View accessible style={{ width: '100%', maxWidth: COLUMN - 48, alignSelf: 'center', alignItems: 'center', marginTop: 16 }}>
              <Txt kind="note">{sozYeri(old)}</Txt>
              <Txt style={{ fontFamily: font.heavy, fontSize: 18, lineHeight: 27, color: color.own, marginTop: 2, textAlign: 'center' }}>“{old.m}”</Txt>
            </View>
          </Enter>
        )}
        {!old && <Enter y={12} slow delay={at + 160}><Txt style={{ textAlign: 'center', marginTop: 4, color: color.own }}>{iki(`Şimdiye kadar ${totalText(totalOf(chain, yearAt(chain, week)))}`, `${totalText(totalOf(chain, yearAt(chain, week)))} so far`)}</Txt></Enter>}
        {friend && <Enter y={12} slow delay={plan.end * 1000 + 80} style={{ alignSelf: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}><Avatar pic={friend.resim} size={28} /><Txt numberOfLines={1} style={{ flexShrink: 1 }}><Txt style={{ fontFamily: font.heavy }}>{friend.ad}</Txt> {linked ? iki(`${too(friend.ad)} kapattı`, 'closed it too') : friendLine(friend.chain, week, today)}</Txt></View></Enter>}
        {group && !friend && <Enter y={12} slow delay={plan.end * 1000 + 80} style={{ alignSelf: 'stretch' }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }}><GroupRing r={16} slices={partsOf(chain, together.me, group, week, today)} /><Txt numberOfLines={1} style={{ flexShrink: 1 }}><Txt style={{ fontFamily: font.heavy }}>{iki(`${group.mates.length + 1} kişi${width < 360 ? '' : ' birlikte'}`, `${group.mates.length + 1} people${width < 360 ? '' : ' together'}`)}</Txt>, {groupSay(chain, together.me, group, week, today)}</Txt></View></Enter>}
      </View>
      <View style={{ width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: Math.max(14, insets.bottom) }}>
        <Button title={iki('Tamam', 'OK')} onPress={done} style={{ marginTop: 16 }} />
        {way && <Enter y={12} slow delay={plan.end * 1000}><Button look="text" title={sent || (way === 'share' ? iki('Halkanı paylaş', 'Share your ring') : iki('Görselini indir', 'Download its picture'))} accessibilityLabel={way === 'share' ? iki('Kapanan halkanın görselini paylaş', 'Share the picture of your closed ring') : iki('Kapanan halkanın görselini indir', 'Download the picture of your closed ring')} onPress={share} style={{ alignSelf: 'center', marginTop: 6 }} /></Enter>}
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default withChain(Closing);
