import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Field, Txt } from '@/components/ui';
import { YearTurner } from '@/components/YearTurner';
import { YearPaper } from '@/components/YearPaper';
import { canPrint, paperFiles, paperWay, printPapers, sendPapers } from '@/lib/paperFile';
import { yearNameOf } from '@/lib/chains';
import { useStage } from '@/lib/stage';
import { chainsIn, openYear, papersOf, paperYears } from '@/lib/yearPage';
import { useStore } from '@/state/store';
import { cogul, iki } from '../../ortak/dil';

/** Yılın adı bir kez, burada yazılır; bütün yıllık zincirlerde görünür */
function YearName({ year }: { year: number }) {
  const { state, dispatch } = useStore();
  const [title, setTitle] = useState(yearNameOf(state.chains, year));
  return (
    <View style={{ marginTop: 22 }}>
      <Field label={iki(`${year} yılının adı`, `The name of ${year}`)} value={title} maxLength={24} placeholder={iki('Bu yıla bir ad ver', 'Give this year a name')} onChangeText={(t) => { setTitle(t); dispatch({ type: 'yearName', year, title: t }); }} />
      <Txt kind="note" style={{ marginTop: 6 }}>{iki('Bir kez yazarsın, bütün yıllık zincirlerinde görünür.', 'You write it once, and it shows in all your yearly chains.')}</Txt>
    </View>
  );
}

/** Yıl sayfası: bütün zincirlerin yılı kâğıtta. Paylaşılır ya da yazdırılır */
export default function YearPage() {
  const { year: asked } = useLocalSearchParams<{ year?: string }>();
  const { state, today, cloud } = useStore();
  const { width } = useStage();
  const years = paperYears(state.chains, today);
  // Kayıt ekrandan sonra gelebilir: elle seçilmediyse açılan yıl her çizimde yeniden bulunur
  const [picked, setPicked] = useState<number | null>(null);
  const year = years.find((y) => y === picked) ?? years.find((y) => String(y) === asked) ?? openYear(state.chains, today);
  const at = years.indexOf(year ?? 0);
  const every = year === undefined ? [] : chainsIn(state.chains, year, today);
  const papers = papersOf(every);
  const way = paperWay();
  const [note, setNote] = useState('');
  // Paylaşma penceresi dokunuştan hemen sonra açılmak ister, görsel önceden hazırlanır
  const ready = useRef<{ year: number; files: Promise<File[]> } | null>(null);
  const make = (y: number) => {
    const files = paperFiles(`gunebakan-${y}`);
    files.catch(() => {});
    ready.current = { year: y, files };
    return files;
  };
  useEffect(() => {
    ready.current = null;
    if (year === undefined || !way) return;
    const t = setTimeout(() => make(year), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, way, state.chains]);
  const send = async () => {
    setNote('');
    try {
      const files = await (ready.current?.year === year ? ready.current!.files : make(year!));
      const ok = await sendPapers(files);
      if (ok && way === 'save') setNote(files.length > 1 ? iki(`${files.length} görsel indirildi`, `${cogul(files.length, 'picture')} downloaded`) : iki('Görsel indirildi', 'The picture was downloaded'));
    } catch {
      ready.current = null;
      setNote(iki('Görsel hazırlanamadı. İnternet bağlantını kontrol edip yeniden dene.', 'The picture couldn’t be prepared. Check your internet connection and try again.'));
    }
  };
  const w = Math.min(width - 48, 440);
  return (
    <Screen>
      <PageHead title={iki('Yıl sayfası', 'Year page')} onBack={() => router.back()} />
      {!papers.length && <Empty title={iki('Henüz zincir yok', 'No chains yet')} body={iki('İlk zincirini başlatınca yılı burada tek kâğıtta görünür.', 'When you start your first chain, its year appears here on one sheet.')} />}
      {years.length > 1 && <YearTurner years={years} at={at} onTurn={(y) => { setNote(''); setPicked(y); }} />}
      <View style={{ alignItems: 'center', gap: 18 }}>
        {papers.map((list, i) => <YearPaper key={list[0].id} sisters={cloud.sisters} chains={list} every={every} year={year!} today={today} width={w} title={yearNameOf(state.chains, year!)} page={papers.length > 1 ? `${i + 1}/${papers.length}` : undefined} />)}
      </View>
      {papers.some((l) => l.some((c) => !c.weeks)) && <YearName key={year} year={year!} />}
      {papers.length > 0 && way && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Button title={way === 'share' ? iki('Paylaş', 'Share') : iki('İndir', 'Download')} onPress={send} style={{ flex: 1 }} />
          {canPrint() && <Button title={iki('Yazdır', 'Print')} look="outline" onPress={() => { printPapers(); }} style={{ flex: 1 }} />}
        </View>
      )}
      {!!papers.length && way === 'share' && !canPrint() && !note && <Txt kind="note" style={{ textAlign: 'center', marginTop: 10 }}>{iki('Yazdırmak için Paylaş’a dokunup listeden Yazdır’ı seç.', 'To print, tap Share and choose Print from the list.')}</Txt>}
      <Txt kind="note" accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 10 }}>{note}</Txt>
    </Screen>
  );
}
