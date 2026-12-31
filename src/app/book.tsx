import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Press } from '@/components/motion';
import { Ring } from '@/components/Ring';
import { Empty } from '@/components/Gone';
import { Screen } from '@/components/Screen';
import { YearTurner } from '@/components/YearTurner';
import { PageHead } from '@/components/Head';
import { Button, Field, Txt } from '@/components/ui';
import { chainYear, formatWeek, toISO } from '@/lib/calendar';
import { Chain, countIn, daysIn, goalOf, Page, allPages, pageYear } from '@/lib/chains';
import { markIn, marksOf } from '@/lib/marks';
import { monthName, monthsOf } from '@/lib/month';
import { LINE_MAX } from '@/lib/words';
import { useStore } from '@/state/store';

/** Bir hafta: halkası ve cümlesi. Cümleye dokununca düzeltilir. */
function Week({ chain, page, mark }: { chain: Chain; page: Page; /** O hafta biten kitap ya da ders */ mark: string }) {
  const { dispatch } = useStore();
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
          <Button small look="text" title="Vazgeç" onPress={() => (setText(page.line), setOpen(false))} />
          <Button small title={text.trim() ? 'Kaydet' : 'Sil'} onPress={save} />
        </View>
      </View>
    );
  return (
    <Press
      disabled={!page.line}
      accessibilityRole={page.line ? 'button' : 'text'}
      accessibilityLabel={`${date}: ${[page.line, ...page.old, mark].filter(Boolean).join(', ')}${page.line ? '. Düzeltmek için dokun' : ''}`}
      onPress={() => (setText(page.line), setOpen(true))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 88, paddingVertical: 7, marginLeft: -8 }}
    >
      <Ring bare size={80} n={countIn(chain, page.week)} goal={goalOf(chain, page.week)} days={daysIn(chain, page.week)} seed={new Date(page.week).getUTCDate()} />
      <View style={{ flex: 1 }}>
        <Txt kind="label">{date}</Txt>
        {!!page.line && <Txt>{page.line}</Txt>}
        {page.old.map((t) => <Txt key={t} kind="note">{t}</Txt>)}
        {!!mark && <Txt kind="note">{mark}</Txt>}
      </View>
    </Press>
  );
}

/** Yılın defteri: kapanan halkaların cümleleri. Zincir verilmezse o yılın bütün zincirleri. */
export default function Book() {
  const { id, year: asked } = useLocalSearchParams<{ id?: string; year?: string }>();
  const { state, today, cloud } = useStore();
  const only = id ? state.chains.find((c) => c.id === id) : undefined;
  // Tek zincirin süreli defteri bölünmez; ötekiler cümlenin yılına göre ayrılır
  const all = state.chains.filter((c) => !id || c.id === id).map((c) => ({ c, pages: allPages(c) }));
  const split = !only?.weeks;
  // Ay sayfaları bütün zincirlerindir, tek zincirin defterinde durmaz
  const lived = id ? [] : monthsOf(state.chains, today);
  const years = [...new Set([...all.flatMap(({ c, pages }) => pages.map((p) => pageYear(c, p.week))), ...lived.map((m) => Number(m.slice(0, 4)))])].sort((a, b) => a - b);
  const [picked, setPicked] = useState<number | null>(null);
  // Kayıt ekrandan sonra gelebilir: elle seçilmediyse yıl her çizimde yeniden bulunur
  const year = [picked, Number(asked)].find((y) => !!y && years.includes(y)) ?? years[years.length - 1] ?? chainYear(today);
  const at = years.indexOf(year);
  const months = lived.filter((m) => Number(m.slice(0, 4)) === year);
  const books = all.map(({ c, pages }) => ({ c, pages: split ? pages.filter((p) => pageYear(c, p.week) === year) : pages })).filter((x) => x.pages.length);
  return (
    <Screen>
      <PageHead title={split && years.length === 1 ? `${year} defteri` : 'Defter'} note={only?.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {split && years.length > 1 && <YearTurner years={years} at={at} onTurn={setPicked} />}
      {months.length > 0 && (
        <View style={{ marginBottom: 6 }}>
          <Txt kind="label" accessibilityRole="header">Ayların</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {months.map((m) => <Button key={m} small look="outline" title={monthName(m)} accessibilityLabel={`${monthName(m)} ${year} sayfası`} onPress={() => router.push({ pathname: '/month/[ay]', params: { ay: m } })} />)}
          </View>
        </View>
      )}
      {!books.length && <Empty title="Henüz cümle yok" body="Halkan kapanınca o haftadan aklında kalanı yazarsın, burada birikir." />}
      {books.map(({ c, pages }) => (
        <View key={c.id}>
          {!only && <Txt kind="title" style={{ marginTop: 18 }}>{c.name}</Txt>}
          {pages.map((p) => <Week key={p.week} chain={c} page={p} mark={markIn(marksOf(cloud.sisters, c), p.week)} />)}
        </View>
      ))}
    </Screen>
  );
}
