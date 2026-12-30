import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { Button, IconButton, Txt } from '@/components/ui';
import { YearPaper } from '@/components/YearPaper';
import { canPrint, paperFiles, paperWay, printPapers, sendPapers } from '@/lib/paperFile';
import { useStage } from '@/lib/stage';
import { chainsIn, openYear, papersOf, paperYears } from '@/lib/yearPage';
import { useStore } from '@/state/store';

/** Yıl sayfası: bütün zincirlerin yılı kâğıtta. Paylaşılır ya da yazdırılır */
export default function YearPage() {
  const { year: asked } = useLocalSearchParams<{ year?: string }>();
  const { state, today } = useStore();
  const { width } = useStage();
  const years = paperYears(state.chains, today);
  // Kayıt ekrandan sonra gelebilir: elle seçilmediyse açılan yıl her çizimde yeniden bulunur
  const [picked, setPicked] = useState<number | null>(null);
  const year = years.find((y) => y === picked) ?? years.find((y) => String(y) === asked) ?? openYear(state.chains, today);
  const at = years.indexOf(year ?? 0);
  const papers = year === undefined ? [] : papersOf(chainsIn(state.chains, year, today));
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
      if (ok && way === 'save') setNote(files.length > 1 ? `${files.length} görsel indirildi` : 'Görsel indirildi');
    } catch {
      ready.current = null;
      setNote('Görsel hazırlanamadı. İnternet bağlantını kontrol edip yeniden dene.');
    }
  };
  const w = Math.min(width - 48, 440);
  const turn = (d: 1 | -1) => { setNote(''); setPicked(years[at + d]); };
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => router.back()} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header" style={{ marginBottom: 12 }}>Yıl sayfası</Txt>
      {!papers.length && <Empty title="Henüz zincir yok" body="İlk zincirini başlatınca yılı burada tek kâğıtta görünür." />}
      {years.length > 1 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -10, marginBottom: 8 }}>
          <IconButton icon="back" label="Önceki yıl" disabled={at <= 0} onPress={() => turn(-1)} />
          <Txt kind="strong" accessibilityLiveRegion="polite">{year}</Txt>
          <IconButton icon="next" label="Sonraki yıl" disabled={at >= years.length - 1} onPress={() => turn(1)} />
        </View>
      )}
      <View style={{ alignItems: 'center', gap: 18 }}>
        {papers.map((list, i) => <YearPaper key={list[0].id} chains={list} year={year!} today={today} width={w} page={papers.length > 1 ? `${i + 1}/${papers.length}` : undefined} />)}
      </View>
      {papers.length > 0 && way && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Button title={way === 'share' ? 'Paylaş' : 'İndir'} onPress={send} style={{ flex: 1 }} />
          {canPrint() && <Button title="Yazdır" look="outline" onPress={() => { printPapers(); }} style={{ flex: 1 }} />}
        </View>
      )}
      {!!papers.length && way === 'share' && !canPrint() && !note && <Txt kind="note" style={{ textAlign: 'center', marginTop: 10 }}>Yazdırmak için Paylaş’a dokunup listeden Yazdır’ı seç.</Txt>}
      <Txt kind="note" accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 10 }}>{note}</Txt>
    </Screen>
  );
}
