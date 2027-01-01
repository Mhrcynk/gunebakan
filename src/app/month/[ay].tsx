import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../../ortak/dock';
import { Box } from '@/components/Box';
import { Empty } from '@/components/Gone';
import { PageHead } from '@/components/Head';
import { RingShape } from '@/components/Ring';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { dateOf } from '@/lib/calendar';
import { countIn, daysIn, goalOf, nextIn, isClosed } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { dueMonth, inMonth, monthPage, MonthRow, monthSum, monthTitle, toNext } from '@/lib/month';
import { SISTERS } from '@/lib/sisters';
import { useStore } from '@/state/store';
import { color, font } from '@/theme';
import { cogul, iki, kucult } from '../../../ortak/dil';

const STEP = 34;
/** Bir zincirin ayı: haftalarının halkaları ve o ay yapılan iş */
function Line({ row }: { row: MonthRow }) {
  const { dark } = useLook();
  const { today } = useStore();
  const { chain, weeks, note, sister } = row;
  const closed = weeks.filter((w) => isClosed(chain, w)).length;
  return (
    <View accessible accessibilityLabel={iki(`${chain.name}: ${weeks.length} halka, ${closed ? `${closed} tanesi kapandı` : 'kapanan yok'}. ${sister ? `${SISTERS.find((s) => s.id === sister)!.name}: ` : ''}${note}`, `${chain.name}: ${cogul(weeks.length, 'ring')}, ${closed ? `${closed} closed` : 'none closed'}. ${sister ? `${SISTERS.find((s) => s.id === sister)!.name}: ` : ''}${note}`)}>
      <Box style={{ paddingHorizontal: 14, paddingTop: 9, paddingBottom: 9, marginTop: 9, borderRadius: 24 }}>
        {/* Ad, halkalar ve iş alt alta: kısa ve uzun adlı kutular aynı boyda durur, halkalar aynı yerde başlar */}
        <Txt numberOfLines={1} style={{ fontFamily: font.heavy, fontSize: 17.5, lineHeight: 23 }}>{chain.name}</Txt>
        <View style={{ marginLeft: -(STEP / 2 - 14) }}>
          {/* Hedeften fazla yapılan günün ışını halkanın üstüne taşar, yeri ayrılır */}
          <Svg width={weeks.length * STEP} height={46} style={{ marginVertical: -4 }}>
            {weeks.map((w, i) => <RingShape key={w} bare cx={STEP / 2 + i * STEP} cy={25} r={12.5} n={countIn(chain, w)} goal={goalOf(chain, w)} days={daysIn(chain, w)} next={nextIn(chain, w, today)} seed={dateOf(w)} />)}
          </Svg>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24, marginTop: 2 }}>
          {sister && <SvgXml xml={logoSvg(sister, dark)} width={24} height={24} />}
          <Txt numberOfLines={1} style={{ flex: 1 }}>{note}</Txt>
        </View>
      </Box>
    </View>
  );
}

/** Ayın sayfası: ayın son halkasından sonra bir kez kendiliğinden açılır, sonra Yıl'dan bakılır. Bir şey sormaz */
export default function MonthScreen() {
  const { ay = '', yeni } = useLocalSearchParams<{ ay: string; yeni?: string }>();
  const { state, today, cloud, dispatch } = useStore();
  const good = /^\d{4}-(0[1-9]|1[0-2])$/.test(ay);
  const due = good && dueMonth(state.chains, state.seen, today) === ay;
  useEffect(() => {
    if (due) dispatch({ type: 'sawMonth', month: ay });
  }, [due, ay, dispatch]);
  const back = () => (router.canGoBack() ? router.back() : router.replace(yeni ? '/' : '/sun'));
  const page = good ? monthPage(state.chains, cloud.sisters, ay, state.cumleler) : null;
  if (!page?.rows.length)
    return (
      <Screen>
        <PageHead title={good ? monthTitle(ay, today) : iki('Ayın sayfası', 'Month page')} onBack={back} />
        <Empty title={iki('Bu ay boş', 'This month is empty')} body={iki('Zincirin yürüdüğü ayların sayfası burada durur.', 'The pages of the months your chain ran stay here.')} />
      </Screen>
    );
  return (
    <Screen footer={yeni ? <Button title={toNext(ay)} onPress={back} /> : undefined}>
      <PageHead icon={yeni ? 'close' : 'back'} title={monthTitle(ay, today)} note={monthSum(page)} onBack={back} />
      {page.rows.map((r) => <Line key={r.chain.id} row={r} />)}
      {!!page.line && (
        <View accessible style={{ backgroundColor: color.sand, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 14, marginTop: 14 }}>
          <Txt kind="note">{iki(`${inMonth(ay)} yazmıştın`, `You wrote this ${kucult(inMonth(ay).charAt(0))}${inMonth(ay).slice(1)}`)}</Txt>
          <Txt style={{ fontFamily: font.heavy, color: color.own, marginTop: 2 }}>“{page.line}”</Txt>
        </View>
      )}
    </Screen>
  );
}
