import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Box } from '@/components/Box';
import { Press } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { YearTurner } from '@/components/YearTurner';
import { PageHead } from '@/components/Head';
import { Button, Field, Txt } from '@/components/ui';
import { chainYear, type Day, formatWeek, toDay, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf, nextIn, Page, allPages, pageYear } from '@/lib/chains';
import { markIn, marksOf } from '@/lib/marks';
import { LINE_MAX } from '@/lib/words';
import { useStore } from '@/state/store';
import { iki } from '../../ortak/dil';

/** Bir hafta: halkası ve cümlesi. Cümleye dokununca düzeltilir. */
function Week({ chain, page, mark }: { chain: Chain; page: Page; /** O hafta biten kitap ya da ders */ mark: string }) {
  const { dispatch, today } = useStore();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(page.line);
  const save = () => {
    dispatch({ type: 'line', id: chain.id, week: toISO(page.week), text });
    setOpen(false);
  };
  const date = formatWeek(page.week);
  if (open)
    return (
      <View style={{ paddingVertical: 14 }}>
        <Field label={date} value={text} onChangeText={setText} maxLength={LINE_MAX} autoFocus onSubmitEditing={save} />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginTop: 10 }}>
          <Button small look="text" title={iki('Vazgeç', 'Cancel')} onPress={() => (setText(page.line), setOpen(false))} />
          <Button small title={text.trim() ? iki('Kaydet', 'Save') : iki('Sil', 'Delete')} onPress={save} />
        </View>
      </View>
    );
  return (
    <Press
      disabled={!page.line}
      accessibilityRole={page.line ? 'button' : 'text'}
      accessibilityLabel={`${date}: ${[page.line, ...page.old, mark].filter(Boolean).join(', ')}${page.line ? iki('. Düzeltmek için dokun', '. Tap to edit') : ''}`}
      onPress={() => (setText(page.line), setOpen(true))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 88, paddingVertical: 7, marginLeft: -8 }}
    >
      <Ring bare size={80} n={countIn(chain, page.week)} goal={goalOf(chain, page.week)} days={daysIn(chain, page.week)} next={nextIn(chain, page.week, today)} seed={new Date(page.week).getUTCDate()} />
      <View style={{ flex: 1 }}>
        <Txt kind="label">{date}</Txt>
        {!!page.line && <Txt>{page.line}</Txt>}
        {page.old.map((t) => <Txt key={t} kind="note">{t}</Txt>)}
        {!!mark && <Txt kind="note">{mark}</Txt>}
      </View>
    </Press>
  );
}

/** Haftan'da yazılan cümle: bütün zincirlerin haftasıdır. Dokununca düzeltilir, boş bırakılırsa silinir */
function WeekLine({ week, line }: { week: Day; line: string }) {
  const { dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(line);
  const date = formatWeek(week);
  const save = () => (dispatch({ type: 'weekLine', week: toISO(week), text }), setOpen(false));
  if (open)
    return (
      <View style={{ paddingVertical: 14 }}>
        <Field label={date} value={text} onChangeText={setText} maxLength={LINE_MAX} autoFocus onSubmitEditing={save} />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginTop: 10 }}>
          <Button small look="text" title={iki('Vazgeç', 'Cancel')} onPress={() => (setText(line), setOpen(false))} />
          <Button small title={text.trim() ? iki('Kaydet', 'Save') : iki('Sil', 'Delete')} onPress={save} />
        </View>
      </View>
    );
  return (
    <Press accessibilityRole="button" accessibilityLabel={`${date}: ${line}${iki('. Düzeltmek için dokun', '. Tap to edit')}`} onPress={() => (setText(line), setOpen(true))} style={{ minHeight: 56, paddingVertical: 9 }}>
      <Txt kind="label">{date}</Txt>
      <Txt>{line}</Txt>
    </Press>
  );
}

/** Yılın defteri: haftaların cümleleri. Zincir verilirse yalnızca onun eskiden yazılanları. */
export default function Book() {
  const { id, year: asked } = useLocalSearchParams<{ id?: string; year?: string }>();
  const { state, today, cloud } = useStore();
  const only = id ? state.chains.find((c) => c.id === id) : undefined;
  // Tek zincirin süreli defteri bölünmez; ötekiler cümlenin yılına göre ayrılır
  const all = state.chains.filter((c) => !id || c.id === id).map((c) => ({ c, pages: allPages(c) }));
  const split = !only?.weeks;
  // Haftanın cümlesi bütün zincirlerindir, tek zincirin defterinde durmaz
  const week = id ? [] : Object.entries(state.cumleler).map(([k, line]) => ({ week: toDay(k), line })).sort((a, b) => b.week - a.week);
  const years = [...new Set([...all.flatMap(({ c, pages }) => pages.map((p) => pageYear(c, p.week))), ...week.map((w) => chainYear(w.week))])].sort((a, b) => a - b);
  const [picked, setPicked] = useState<number | null>(null);
  // Kayıt ekrandan sonra gelebilir: elle seçilmediyse yıl her çizimde yeniden bulunur
  const year = [picked, Number(asked)].find((y) => !!y && years.includes(y)) ?? years[years.length - 1] ?? chainYear(today);
  const at = years.indexOf(year);
  const weekly = week.filter((w) => chainYear(w.week) === year);
  const books = all.map(({ c, pages }) => ({ c, pages: split ? pages.filter((p) => pageYear(c, p.week) === year) : pages })).filter((x) => x.pages.length);
  return (
    <Screen>
      <PageHead title={split && years.length === 1 ? iki(`${year} defteri`, `${year} notebook`) : iki('Defter', 'Notebook')} note={only?.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/sun'))} />
      {split && years.length > 1 && <YearTurner years={years} at={at} onTurn={setPicked} />}
      {weekly.length > 0 && (
        <View style={{ marginBottom: 6 }}>
          <Txt kind="title">{iki('Haftaların', 'Your weeks')}</Txt>
          <Box style={{ paddingHorizontal: 14, paddingVertical: 4, marginTop: 8 }}>{weekly.map((w) => <WeekLine key={w.week} {...w} />)}</Box>
        </View>
      )}
      {!books.length && !weekly.length && <Empty title={iki('Henüz cümle yok', 'No sentences yet')} body={iki('Pazar akşamı haftanı kapatırken aklında kalanı yazarsın, burada birikir.', 'On Sunday evening you close your week with a sentence, and it collects here.')} />}
      {books.map(({ c, pages }) => (
        <View key={c.id}>
          {!only && <Txt kind="title" style={{ marginTop: 18 }}>{c.name}</Txt>}
          <Box style={{ paddingHorizontal: 14, paddingVertical: 4, marginTop: 8 }}>{pages.map((p) => <Week key={p.week} chain={c} page={p} mark={markIn(marksOf(cloud.sisters, c), p.week)} />)}</Box>
        </View>
      ))}
    </Screen>
  );
}
