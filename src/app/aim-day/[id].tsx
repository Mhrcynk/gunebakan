import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { withChain } from '@/components/Gone';
import { Waiting } from '@/components/Aim';
import { Calendar } from '@/components/Calendar';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Txt } from '@/components/ui';
import { aimOf, seenKey } from '@/lib/aim';
import { DAY, Day, formatDayLong, toDay, toISO, weekday } from '@/lib/calendar';
import { useChain, useStore } from '@/state/store';
import { whyNot } from '@/state/together';
import { color } from '@/theme';
import { iki } from '../../../ortak/dil';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

function AimDayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { together } = useStore();
  const chain = useChain(id);
  if (!chain) return null;
  if (!chain.ortak?.kod || together.groupOf(chain)) return <AimDay key={id} id={id} />;
  return <Waiting onBack={back} />;
}

/** Kazanılan şeyin günü. Birlikte yürüyorsa herkes seçebilir */
function AimDay({ id }: { id: string }) {
  const { today, together, dispatch } = useStore();
  const chain = useChain(id);
  const g = chain ? together.groupOf(chain) : null;
  const aim = chain ? aimOf(chain, g) : null;
  // Seçilmediyse gelecek pazar durur
  const [day, setDay] = useState<Day>(aim?.gun && toDay(aim.gun) >= today ? toDay(aim.gun) : today + ((6 - weekday(today)) || 7) * DAY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Bu sırada başkası kaldırdıysa
  if (!chain || !aim) return <Redirect href="/" />;
  const many = !!g?.mates.length;
  const save = async () => {
    setBusy(true);
    setError('');
    const next = { ...aim, gun: toISO(day) };
    try {
      await together.setAim(chain, next);
      dispatch({ type: 'sawAim', id: chain.id, key: seenKey(next) });
      back();
    } catch (e) {
      setError(whyNot(e));
      setBusy(false);
    }
  };
  return (
    <Screen
      footer={
        <>
          {!!error && <Txt accessibilityLiveRegion="polite" style={{ color: color.danger }}>{error}</Txt>}
          <Button title={busy ? iki('Yazılıyor', 'Saving') : iki(`${formatDayLong(day)} olsun`, `Make it ${formatDayLong(day)}`)} disabled={busy} onPress={save} />
        </>
      }
    >
      <PageHead title={iki('Hangi gün?', 'Which day?')} note={aim.ad} onBack={back} />
      <Calendar value={day} min={today} max={today + 365 * DAY} today={today} onChange={setDay} />
      <Txt kind="note" style={{ marginTop: 14 }}>{many ? iki('Seçtiğin günü hepiniz görürsünüz, bildirimi açık olana haber gider. O sabah bir kez de hatırlatılır. Günü herkes değiştirebilir.', 'You’ll all see the day you pick, and those with notifications on will be told. There’s one more reminder that morning. Anyone can change the day.') : iki('Bildirimin açıksa o sabah bir kez hatırlatılır.', 'If your notifications are on, you’ll get one reminder that morning.')}</Txt>
    </Screen>
  );
}

export default withChain(AimDayScreen);
